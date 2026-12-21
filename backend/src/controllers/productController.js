const Product = require('../models/product');
const Category = require('../models/category');
const Review = require('../models/review');
const asyncHandler = require('../utils/asyncHandler');
const { invalidateSearchCache } = require('../services/searchEngineService');

// Ultra-fast in-memory cache for catalog queries (<1ms response time)
const productsCache = new Map();
const PRODUCTS_CACHE_TTL_MS = 60 * 1000; // 60 seconds TTL

// In-memory cache for ultra-fast featured products response (<1ms)
let featuredCache = { data: null, timestamp: 0 };
const CACHE_TTL_MS = 60 * 1000; // 60 seconds

const invalidateProductsCache = () => {
  productsCache.clear();
  featuredCache = { data: null, timestamp: 0 };
  invalidateSearchCache();
};

const invalidateFeaturedCache = () => {
  invalidateProductsCache();
};

// @desc    Get all products with filtering, sorting, pagination
// @route   GET /api/products
// @access  Public
const getAll = asyncHandler(async (req, res) => {
  const { category, minPrice, maxPrice, rating, sort = 'newest', page = 1, limit = 50, filter, brand } = req.query;

  // Ultra-fast Cache Check (0ms response)
  const cacheKey = req.originalUrl || JSON.stringify(req.query);
  const cached = productsCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < PRODUCTS_CACHE_TTL_MS) {
    res.setHeader('X-Cache', 'HIT');
    res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    return res.json(cached.data);
  }

  const andConditions = [
    { isArchived: { $ne: true } },
    { isActive: { $ne: false } },
    { $or: [{ vendor: null }, { vendorStatus: 'approved' }] },
  ];

  // Filter by category (either category slug, alias, or ObjectId)
  if (category) {
    const slugLower = category.toLowerCase();
    const slugCandidates =
      slugLower === 'home-living' || slugLower === 'home'
        ? ['home', 'home-living']
        : [slugLower];

    const foundCategory = await Category.findOne({
      $or: [
        { slug: { $in: slugCandidates } },
        { _id: category.match(/^[0-9a-fA-F]{24}$/) ? category : null },
      ],
    });
    if (foundCategory) {
      andConditions.push({ category: foundCategory._id });
    }
  }

  // Filter by brand
  if (brand && brand.trim() && brand.toLowerCase() !== 'all') {
    andConditions.push({ brand: new RegExp(`^${brand.trim()}$`, 'i') });
  }

  // Filter special views: deals, new, inspiration
  if (filter === 'deals') {
    andConditions.push({
      $or: [
        { $expr: { $gt: ['$originalPrice', '$price'] } },
        { isFeatured: true },
        { tags: { $in: ['deal', 'deals', 'sale', 'discount', 'offer', 'hot'] } },
      ],
    });
  } else if (filter === 'inspiration') {
    andConditions.push({
      $or: [
        { tags: { $in: ['inspiration', 'trending', 'aesthetic', 'lifestyle', 'curated', 'lookbook', 'featured'] } },
        { isFeatured: true },
        { rating: { $gte: 4 } },
      ],
    });
  }

  // Filter by price
  if (minPrice !== undefined || maxPrice !== undefined) {
    const priceCondition = {};
    if (minPrice !== undefined && minPrice !== '') priceCondition.$gte = Number(minPrice);
    if (maxPrice !== undefined && maxPrice !== '') priceCondition.$lte = Number(maxPrice);
    if (Object.keys(priceCondition).length > 0) {
      andConditions.push({ price: priceCondition });
    }
  }

  // Filter by rating
  if (rating) {
    andConditions.push({ rating: { $gte: Number(rating) } });
  }

  const query = { $and: andConditions };

  // Sorting
  let sortOption = { createdAt: -1 };
  if (sort === 'price_low') sortOption = { price: 1 };
  else if (sort === 'price_high') sortOption = { price: -1 };
  else if (sort === 'rating' || sort === 'popular') sortOption = { rating: -1, reviewCount: -1 };
  else if (sort === 'newest' || filter === 'new') sortOption = { createdAt: -1 };

  const pageNum = parseInt(page, 10) || 1;
  const limitNum = parseInt(limit, 10) || 50;
  const skip = (pageNum - 1) * limitNum;

  const total = await Product.countDocuments(query);
  const products = await Product.find(query)
    .populate('category', 'name slug')
    .populate('vendor', 'name storeName storeLogo vendorStatus')
    .sort(sortOption)
    .skip(skip)
    .limit(limitNum)
    .lean();

  const payload = {
    success: true,
    count: products.length,
    total,
    page: pageNum,
    pages: Math.ceil(total / limitNum) || 1,
    products,
  };

  // Cache in memory for ultra-fast subsequent requests (<1ms)
  productsCache.set(cacheKey, { data: payload, timestamp: Date.now() });

  res.setHeader('X-Cache', 'MISS');
  res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
  res.json(payload);
});

// @desc    Get single product by ID
// @route   GET /api/products/:id
// @access  Public
const getById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  let product;
  if (id.match(/^[0-9a-fA-F]{24}$/)) {
    product = await Product.findById(id)
      .populate('category', 'name slug')
      .populate('vendor', 'name storeName storeLogo storeDescription vendorStatus');
  } else {
    product = await Product.findOne({ slug: id })
      .populate('category', 'name slug')
      .populate('vendor', 'name storeName storeLogo storeDescription vendorStatus');
  }

  if (!product || product.isArchived) {
    return res.status(404).json({ success: false, message: 'Product not found or has been discontinued' });
  }

  const reviews = await Review.find({ product: product._id }).sort({ createdAt: -1 });

  res.json({
    success: true,
    product: {
      ...product.toObject(),
      isDeactivated: product.isActive === false,
      reviews,
    },
  });
});

// @desc    Get products by category slug
// @route   GET /api/products/category/:slug
// @access  Public
const getByCategory = asyncHandler(async (req, res) => {
  const { slug } = req.params;
  const { sort = 'newest' } = req.query;

  const slugLower = slug.toLowerCase();
  const slugCandidates =
    slugLower === 'home-living' || slugLower === 'home'
      ? ['home', 'home-living']
      : [slugLower];

  const category = await Category.findOne({ slug: { $in: slugCandidates } });
  if (!category) {
    return res.json({ success: true, count: 0, products: [] });
  }

  let sortOption = { createdAt: -1 };
  if (sort === 'price_low') sortOption = { price: 1 };
  else if (sort === 'price_high') sortOption = { price: -1 };
  else if (sort === 'rating' || sort === 'popular') sortOption = { rating: -1 };

  const products = await Product.find({
    category: category._id,
    isArchived: { $ne: true },
    isActive: { $ne: false },
    $or: [{ vendor: null }, { vendorStatus: 'approved' }],
  })
    .populate('category', 'name slug')
    .populate('vendor', 'name storeName storeLogo vendorStatus')
    .sort(sortOption)
    .lean();

  res.json({
    success: true,
    category,
    count: products.length,
    products,
  });
});

// @desc    Search products (matches name, description, brand, tags, and category)
// @route   GET /api/products/search
// @access  Public
const search = asyncHandler(async (req, res) => {
  const { q = '', sort = 'newest', category } = req.query;
  const term = q.trim();

  const andConditions = [
    { isArchived: { $ne: true } },
    { isActive: { $ne: false } },
    { $or: [{ vendor: null }, { vendorStatus: 'approved' }] },
  ];

  if (category) {
    const slugLower = category.toLowerCase();
    const slugCandidates =
      slugLower === 'home-living' || slugLower === 'home'
        ? ['home', 'home-living']
        : [slugLower];
    const foundCategory = await Category.findOne({ slug: { $in: slugCandidates } });
    if (foundCategory) {
      andConditions.push({ category: foundCategory._id });
    }
  }

  if (term) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    const matchingCategories = await Category.find({
      $or: [{ name: regex }, { slug: regex }],
    }).select('_id');
    const matchingCatIds = matchingCategories.map((c) => c._id);

    const searchOr = [
      { name: regex },
      { description: regex },
      { brand: regex },
      { tags: regex },
    ];
    if (matchingCatIds.length > 0) {
      searchOr.push({ category: { $in: matchingCatIds } });
    }

    andConditions.push({ $or: searchOr });
  }

  const query = { $and: andConditions };

  let sortOption = { createdAt: -1 };
  if (sort === 'price_low') sortOption = { price: 1 };
  else if (sort === 'price_high') sortOption = { price: -1 };
  else if (sort === 'rating' || sort === 'popular') sortOption = { rating: -1 };

  const products = await Product.find(query)
    .populate('category', 'name slug')
    .populate('vendor', 'name storeName storeLogo vendorStatus')
    .sort(sortOption)
    .lean();

  res.json({
    success: true,
    count: products.length,
    products,
  });
});

// @desc    Get featured products
// @route   GET /api/products/featured
// @access  Public
const getFeatured = asyncHandler(async (req, res) => {
  // If fresh cache exists, return immediately without network latency
  if (featuredCache.data && Date.now() - featuredCache.timestamp < CACHE_TTL_MS) {
    return res.json(featuredCache.data);
  }

  let products = await Product.find({
    isFeatured: true,
    isArchived: { $ne: true },
    isActive: { $ne: false },
    $or: [{ vendor: null }, { vendorStatus: 'approved' }],
  })
    .populate('category', 'name slug')
    .populate('vendor', 'name storeName storeLogo vendorStatus')
    .limit(12)
    .lean();

  // If no featured flag set, return top rated products
  if (products.length === 0) {
    products = await Product.find({
      isArchived: { $ne: true },
      isActive: { $ne: false },
      $or: [{ vendor: null }, { vendorStatus: 'approved' }],
    })
      .populate('category', 'name slug')
      .populate('vendor', 'name storeName storeLogo vendorStatus')
      .sort({ rating: -1, reviewCount: -1 })
      .limit(12)
      .lean();
  }

  const payload = {
    success: true,
    count: products.length,
    products,
  };

  featuredCache = { data: payload, timestamp: Date.now() };

  res.json(payload);
});

// @desc    Get reviews for a product
// @route   GET /api/products/:id/reviews
// @access  Public
const getReviews = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const reviews = await Review.find({ product: id }).sort({ createdAt: -1 });

  res.json({
    success: true,
    count: reviews.length,
    reviews,
  });
});

// @desc    Add review for a product
// @route   POST /api/products/:id/reviews
// @access  Private
const addReview = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { rating, title, comment } = req.body;

  const product = await Product.findById(id);
  if (!product) {
    return res.status(404).json({ success: false, message: 'Product not found' });
  }

  const review = await Review.create({
    product: product._id,
    user: req.user._id,
    userName: req.user.name,
    rating: Number(rating) || 5,
    title: title || '',
    comment: comment || 'Great product!',
  });

  // Re-calculate average rating and count
  const allReviews = await Review.find({ product: product._id });
  const totalRating = allReviews.reduce((sum, item) => sum + item.rating, 0);
  const avgRating = allReviews.length > 0 ? (totalRating / allReviews.length).toFixed(1) : product.rating;

  product.rating = Number(avgRating);
  product.reviewCount = allReviews.length;
  await product.save();

  res.status(201).json({
    success: true,
    message: 'Review submitted successfully',
    review,
    averageRating: product.rating,
    totalReviews: product.reviewCount,
  });
});

// @desc    Create product (Admin)
// @route   POST /api/admin/products
// @access  Private/Admin
const create = asyncHandler(async (req, res) => {
  const { name, description, price, originalPrice, category, images, stock, isFeatured, brand } = req.body;

  if (!name || !price || !category) {
    return res.status(400).json({ success: false, message: 'Name, price and category are required' });
  }

  const product = await Product.create({
    name,
    slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''),
    description: description || '',
    price: Number(price),
    originalPrice: originalPrice ? Number(originalPrice) : Number(price),
    category,
    images: Array.isArray(images) ? images : images ? [images] : [],
    stock: stock !== undefined ? Number(stock) : 20,
    isFeatured: !!isFeatured,
    brand: brand || 'Appsica Select',
  });

  invalidateFeaturedCache();
  const populated = await Product.findById(product._id).populate('category', 'name slug');
  res.status(201).json({ success: true, product: populated });
});

// @desc    Update product (Admin)
// @route   PUT /api/admin/products/:id
// @access  Private/Admin
const update = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const product = await Product.findById(id);

  if (!product) {
    return res.status(404).json({ success: false, message: 'Product not found' });
  }

  Object.assign(product, req.body);
  if (req.body.name) {
    product.slug = req.body.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  }

  const updated = await product.save();
  invalidateFeaturedCache();
  const populated = await Product.findById(updated._id).populate('category', 'name slug');

  res.json({ success: true, product: populated });
});

// @desc    Delete product (Admin)
// @route   DELETE /api/admin/products/:id
// @access  Private/Admin
const deleteProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const product = await Product.findByIdAndDelete(id);

  if (!product) {
    return res.status(404).json({ success: false, message: 'Product not found' });
  }

  invalidateFeaturedCache();
  await Review.deleteMany({ product: id });
  res.json({ success: true, message: 'Product deleted successfully' });
});

// @desc    Get all products for Admin (including pending and rejected vendor items)
// @route   GET /api/admin/products
// @access  Private/Admin
const getAllForAdmin = asyncHandler(async (req, res) => {
  const { category, search, vendorStatus, limit = 100 } = req.query;
  const query = {};

  if (category) {
    query.category = category;
  }
  if (vendorStatus && vendorStatus !== 'all') {
    query.vendorStatus = vendorStatus;
  }
  if (search) {
    const regex = new RegExp(search, 'i');
    query.$or = [{ name: regex }, { brand: regex }];
  }

  const products = await Product.find(query)
    .populate('category', 'name slug')
    .populate('vendor', 'name storeName storeLogo email vendorStatus')
    .sort({ createdAt: -1 })
    .limit(Number(limit));

  res.json({
    success: true,
    count: products.length,
    products,
  });
});

module.exports = {
  getAll,
  getAllForAdmin,
  getById,
  getByCategory,
  search,
  getFeatured,
  getReviews,
  addReview,
  create,
  update,
  delete: deleteProduct,
};
