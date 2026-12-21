const Product = require('../models/product');
const Category = require('../models/category');
const SearchAnalytics = require('../models/searchAnalytics');

// Controlled in-memory caches with TTL
const searchCache = new Map();
const suggestionCache = new Map();
const CACHE_TTL_MS = 60 * 1000;
const MAX_CACHE_ENTRIES = 300;

// Common marketplace synonyms, abbreviations & singular/plural mappings
const SYNONYM_MAP = {
  iph: ['iphone', 'apple'],
  iphone: ['iphone', 'apple', 'smartphone', 'mobile'],
  mob: ['mobile', 'smartphone', 'phone'],
  mobile: ['mobile', 'smartphone', 'phone'],
  phone: ['phone', 'smartphone', 'mobile'],
  smartphone: ['smartphone', 'mobile', 'phone'],
  buds: ['earbuds', 'earphones', 'headphones', 'audio'],
  earbuds: ['earbuds', 'earphones', 'headphones', 'tws'],
  earphone: ['earphones', 'earbuds', 'headphones'],
  headphone: ['headphones', 'headset', 'audio'],
  headphones: ['headphones', 'headset', 'earbuds'],
  lap: ['laptop', 'notebook'],
  laptop: ['laptop', 'notebook', 'macbook'],
  watch: ['watch', 'smartwatch', 'wearable'],
  smartwatch: ['smartwatch', 'watch'],
  shoe: ['shoes', 'sneakers', 'footwear', 'running'],
  shoes: ['shoes', 'sneakers', 'footwear', 'running'],
  shooes: ['shoes', 'sneakers', 'footwear'],
  sneaker: ['sneakers', 'shoes'],
  sneakers: ['sneakers', 'shoes'],
  kicks: ['sneakers', 'shoes'],
  tshirt: ['t-shirt', 'tee', 'shirt', 'top'],
  tee: ['t-shirt', 'shirt'],
  tv: ['television', 'smart tv', 'display'],
  bag: ['bag', 'backpack', 'tote', 'handbag'],
  backpack: ['backpack', 'bag', 'rucksack'],
  serum: ['serum', 'skincare', 'niacinamide', 'vitamin c'],
  perfume: ['perfume', 'fragrance', 'scent'],
  speaker: ['speaker', 'bluetooth speaker', 'audio'],
  keyboard: ['keyboard', 'mechanical keyboard'],
  espresso: ['espresso', 'coffee maker', 'coffee'],
  coffee: ['coffee', 'espresso'],
  samsng: ['samsung'],
  samung: ['samsung'],
  aple: ['apple'],
  onepls: ['oneplus'],
  nik: ['nike'],
  adidass: ['adidas'],
};

const KNOWN_VOCAB = [
  'samsung', 'apple', 'iphone', 'sony', 'oneplus', 'nike', 'adidas', 'puma', 'zara', 'levis',
  'minimalist', 'boat', 'jbl', 'dell', 'hp', 'logitech', 'philips', 'dyson', 'ikea',
  'mobile', 'smartphone', 'headphones', 'earbuds', 'smartwatch', 'watch', 'laptop', 'keyboard',
  'speaker', 'charger', 'shoes', 'sneakers', 'running', 'shirt', 't-shirt', 'jacket', 'hoodie',
  'backpack', 'tote', 'leather', 'serum', 'skincare', 'perfume', 'sunscreen', 'moisturizer',
  'espresso', 'coffee', 'ceramic', 'lamp', 'decor', 'electronics', 'fashion', 'beauty', 'home',
];

function escapeRegex(str = '') {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeQuery(raw = '') {
  return String(raw)
    .slice(0, 100)
    .replace(/[^\w\s\-&.+]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function singularize(word = '') {
  if (word.length <= 3) return word;
  if (word.endsWith('ies')) return `${word.slice(0, -3)}y`;
  if (word.endsWith('es') && !word.endsWith('ses')) return word.slice(0, -2);
  if (word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1);
  return word;
}

// Fast bounded Levenshtein distance for typo tolerance
function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  if (Math.abs(a.length - b.length) > 2) return 3;

  const matrix = Array.from({ length: b.length + 1 }, (_, i) => [i]);
  for (let j = 0; j <= a.length; j++) matrix[0][j] = j;

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      const cost = b[i - 1] === a[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost
      );
    }
  }
  return matrix[b.length][a.length];
}

function correctToken(token) {
  if (token.length < 3) return { corrected: token, wasCorrected: false };
  if (SYNONYM_MAP[token]) {
    return { corrected: SYNONYM_MAP[token][0], wasCorrected: true };
  }
  if (KNOWN_VOCAB.includes(token)) {
    return { corrected: token, wasCorrected: false };
  }

  let bestWord = token;
  let bestDist = 3;
  for (const vocabWord of KNOWN_VOCAB) {
    if (Math.abs(vocabWord.length - token.length) > 2) continue;
    const dist = levenshtein(token, vocabWord);
    const maxAllowed = token.length <= 4 ? 1 : 2;
    if (dist <= maxAllowed && dist < bestDist) {
      bestDist = dist;
      bestWord = vocabWord;
    }
  }
  return { corrected: bestWord, wasCorrected: bestWord !== token };
}

function expandTokens(normalized) {
  const rawTokens = normalized.split(' ').filter(Boolean);
  const correctedTokens = [];
  let hasCorrection = false;

  const expandedSet = new Set();
  for (const token of rawTokens) {
    expandedSet.add(token);
    const sing = singularize(token);
    if (sing !== token) expandedSet.add(sing);

    const { corrected, wasCorrected } = correctToken(token);
    correctedTokens.push(corrected);
    if (wasCorrected) {
      hasCorrection = true;
      expandedSet.add(corrected);
    }

    const syns = SYNONYM_MAP[token] || SYNONYM_MAP[corrected] || SYNONYM_MAP[sing];
    if (syns) {
      syns.forEach((s) => expandedSet.add(s));
    }
  }

  return {
    rawTokens,
    correctedQuery: hasCorrection ? correctedTokens.join(' ') : null,
    searchTerms: Array.from(expandedSet),
  };
}

/**
 * Builds the strict marketplace visibility filter matching existing catalog rules.
 */
function buildVisibilityFilter({ pincode } = {}) {
  const conditions = [
    { isArchived: { $ne: true } },
    { isActive: { $ne: false } },
    { $or: [{ vendor: null }, { vendorStatus: 'approved' }] },
  ];

  if (pincode && String(pincode).trim()) {
    const cleanPin = String(pincode).trim();
    conditions.push({
      $or: [
        { 'deliveryRestrictions.isRestricted': { $ne: true } },
        { 'deliveryRestrictions.allowedPincodes': cleanPin },
      ],
    });
  }

  return conditions;
}

/**
 * Resolves category slug / alias (e.g. home-living <-> home) to matching Category IDs.
 */
async function resolveCategoryIds(categoryParam) {
  if (!categoryParam) return [];
  const slugLower = String(categoryParam).toLowerCase().trim();
  const slugCandidates =
    slugLower === 'home-living' || slugLower === 'home'
      ? ['home', 'home-living']
      : [slugLower];

  const isObjId = /^[0-9a-fA-F]{24}$/.test(categoryParam);
  const found = await Category.find({
    isActive: { $ne: false },
    $or: [
      { slug: { $in: slugCandidates } },
      { name: new RegExp(`^${escapeRegex(slugLower)}$`, 'i') },
      ...(isObjId ? [{ _id: categoryParam }] : []),
    ],
  }).select('_id');

  return found.map((c) => c._id);
}

/**
 * Relevance scoring function implementing WayneMart's 7-tier ranking hierarchy
 * plus secondary inventory, rating, and popularity signals.
 */
function scoreProduct(product, normalizedQuery, rawTokens, searchTerms) {
  if (!normalizedQuery) {
    // Default browse score
    return (
      (product.stock > 0 ? 20 : -20) +
      (product.rating || 0) * 3 +
      Math.min(10, Math.log10((product.reviewCount || 0) + 1) * 3)
    );
  }

  const name = (product.name || '').toLowerCase();
  const brand = (product.brand || '').toLowerCase();
  const catName = (product.category?.name || '').toLowerCase();
  const catSlug = (product.category?.slug || '').toLowerCase();
  const subcat = (product.subcategory || '').toLowerCase();
  const desc = (product.description || '').toLowerCase();
  const sku = (product.sku || '').toLowerCase();
  const tags = (product.tags || []).join(' ').toLowerCase();
  const keywords = (product.searchKeywords || []).join(' ').toLowerCase();

  let score = 0;

  // 1. Exact product title match
  if (name === normalizedQuery) score += 120;
  // 2. Exact brand match
  if (brand === normalizedQuery) score += 90;
  // 3. Product title prefix match
  if (name.startsWith(normalizedQuery)) score += 70;
  else if (name.includes(normalizedQuery)) score += 50;

  // 4. Multi-word title keyword match
  let titleTokenHits = 0;
  let allRawMatched = true;

  for (const token of rawTokens) {
    const sing = singularize(token);
    const hitInTitle = name.includes(token) || name.includes(sing);
    const hitInBrand = brand.includes(token) || brand.includes(sing);
    const hitInCat = catName.includes(token) || catSlug.includes(token) || subcat.includes(token);
    const hitInMeta = tags.includes(token) || keywords.includes(token) || sku.includes(token);
    const hitInDesc = desc.includes(token) || desc.includes(sing);

    if (hitInTitle) {
      titleTokenHits++;
      score += 35;
    }
    if (hitInBrand) score += 30;
    if (hitInCat) score += 25;
    if (hitInMeta) score += 15;
    if (hitInDesc) score += 8;

    if (!hitInTitle && !hitInBrand && !hitInCat && !hitInMeta && !hitInDesc) {
      allRawMatched = false;
    }
  }

  if (rawTokens.length > 1 && allRawMatched) score += 35;
  if (rawTokens.length > 1 && titleTokenHits === rawTokens.length) score += 25;

  // 5-7. Synonym / typo-corrected term matches
  for (const term of searchTerms) {
    if (rawTokens.includes(term)) continue;
    if (name.includes(term)) score += 22;
    else if (brand.includes(term)) score += 18;
    else if (catName.includes(term) || subcat.includes(term)) score += 14;
    else if (tags.includes(term) || keywords.includes(term)) score += 10;
    else if (desc.includes(term)) score += 4;
  }

  // Secondary signals: stock availability, genuine ratings, review volume
  if ((product.stock || 0) > 0) score += 14;
  else score -= 18;

  score += (product.rating || 0) * 2.2;
  score += Math.min(12, Math.log10((product.reviewCount || 0) + 1) * 3.5);

  return score;
}

function setBoundedCache(cache, key, value) {
  if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = cache.keys().next().value;
    cache.delete(oldestKey);
  }
  cache.set(key, { value, timestamp: Date.now() });
}

function invalidateSearchCache() {
  searchCache.clear();
  suggestionCache.clear();
}

/**
 * Main Search Execution
 */
async function executeSearch(params = {}) {
  const cacheKey = JSON.stringify(params);
  const cached = searchCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return { ...cached.value, cacheHit: true };
  }

  const normalized = normalizeQuery(params.q || '');
  const { rawTokens, correctedQuery, searchTerms } = expandTokens(normalized);

  const pageNum = Math.max(1, parseInt(params.page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(params.limit, 10) || 20));

  const andConditions = buildVisibilityFilter({ pincode: params.pincode });

  // Category filter
  if (params.category) {
    const catIds = await resolveCategoryIds(params.category);
    if (catIds.length > 0) {
      andConditions.push({ category: { $in: catIds } });
    } else {
      // Unknown category -> empty result
      return {
        products: [],
        total: 0,
        page: pageNum,
        limit: limitNum,
        totalPages: 0,
        query: params.q || '',
        correctedQuery,
      };
    }
  }

  // Subcategory filter
  if (params.subcategory && String(params.subcategory).trim()) {
    andConditions.push({
      subcategory: new RegExp(escapeRegex(String(params.subcategory).trim()), 'i'),
    });
  }

  // Brand filter
  if (params.brand && String(params.brand).trim() && String(params.brand).toLowerCase() !== 'all') {
    const brands = String(params.brand)
      .split(',')
      .map((b) => b.trim())
      .filter(Boolean);
    if (brands.length > 0) {
      andConditions.push({
        brand: { $in: brands.map((b) => new RegExp(`^${escapeRegex(b)}$`, 'i')) },
      });
    }
  }

  // Price range
  if (params.minPrice !== undefined && params.minPrice !== '') {
    andConditions.push({ price: { $gte: Number(params.minPrice) } });
  }
  if (params.maxPrice !== undefined && params.maxPrice !== '') {
    andConditions.push({ price: { $lte: Number(params.maxPrice) } });
  }

  // Rating filter
  if (params.rating !== undefined && params.rating !== '') {
    andConditions.push({ rating: { $gte: Number(params.rating) } });
  }

  // Availability filter
  if (params.inStock === 'true' || params.inStock === true) {
    andConditions.push({ stock: { $gt: 0 } });
  }

  // Query text / prefix / category / fuzzy matching
  if (normalized) {
    const termRegexes = searchTerms.map((t) => new RegExp(escapeRegex(t), 'i'));
    const matchingCategories = await Category.find({
      isActive: { $ne: false },
      $or: [{ name: { $in: termRegexes } }, { slug: { $in: termRegexes } }],
    }).select('_id');
    const matchedCatIds = matchingCategories.map((c) => c._id);

    const orClauses = [
      { name: { $in: termRegexes } },
      { brand: { $in: termRegexes } },
      { subcategory: { $in: termRegexes } },
      { tags: { $in: termRegexes } },
      { searchKeywords: { $in: termRegexes } },
      { sku: { $in: termRegexes } },
      { description: { $in: termRegexes } },
    ];
    if (matchedCatIds.length > 0) {
      orClauses.push({ category: { $in: matchedCatIds } });
    }

    andConditions.push({ $or: orClauses });
  }

  const finalQuery = { $and: andConditions };
  const sortMode = params.sort || 'relevance';

  const projection = {
    name: 1,
    slug: 1,
    description: 1,
    price: 1,
    originalPrice: 1,
    category: 1,
    subcategory: 1,
    images: 1,
    stock: 1,
    rating: 1,
    reviewCount: 1,
    brand: 1,
    sku: 1,
    tags: 1,
    searchKeywords: 1,
    isFeatured: 1,
    vendor: 1,
    vendorStatus: 1,
    deliveryRestrictions: 1,
    createdAt: 1,
  };

  let products = [];
  let total = 0;

  if (sortMode === 'relevance' && normalized) {
    // Bounded candidate fetch (max 250) -> rank in-memory -> paginate accurately
    const candidates = await Product.find(finalQuery, projection)
      .populate('category', 'name slug')
      .populate('vendor', 'storeName storeLogo vendorStatus')
      .limit(250)
      .lean();

    const scored = candidates
      .map((p) => ({
        product: p,
        _score: scoreProduct(p, normalized, rawTokens, searchTerms),
      }))
      .sort((a, b) => b._score - a._score || (b.product.rating || 0) - (a.product.rating || 0));

    total = scored.length;
    const skip = (pageNum - 1) * limitNum;
    products = scored.slice(skip, skip + limitNum).map((item) => item.product);
  } else {
    let sortOption = { createdAt: -1 };
    if (sortMode === 'price_low') sortOption = { price: 1, _id: 1 };
    else if (sortMode === 'price_high') sortOption = { price: -1, _id: 1 };
    else if (sortMode === 'rating') sortOption = { rating: -1, reviewCount: -1, _id: 1 };
    else if (sortMode === 'popular') sortOption = { reviewCount: -1, rating: -1, _id: 1 };
    else if (sortMode === 'newest') sortOption = { createdAt: -1, _id: 1 };

    const skip = (pageNum - 1) * limitNum;
    [total, products] = await Promise.all([
      Product.countDocuments(finalQuery),
      Product.find(finalQuery, projection)
        .populate('category', 'name slug')
        .populate('vendor', 'storeName storeLogo vendorStatus')
        .sort(sortOption)
        .skip(skip)
        .limit(limitNum)
        .lean(),
    ]);
  }

  // Record lightweight search analytics asynchronously (non-blocking)
  if (normalized && pageNum === 1) {
    SearchAnalytics.findOneAndUpdate(
      { normalizedQuery: normalized },
      {
        $set: {
          displayQuery: String(params.q || normalized).trim().slice(0, 100),
          lastResultCount: total,
          lastSearchedAt: new Date(),
        },
        $inc: {
          searchCount: 1,
          zeroResultCount: total === 0 ? 1 : 0,
        },
      },
      { upsert: true, new: true }
    ).catch(() => {});
  }

  const result = {
    products,
    total,
    page: pageNum,
    limit: limitNum,
    totalPages: Math.ceil(total / limitNum),
    query: params.q || '',
    correctedQuery,
  };

  setBoundedCache(searchCache, cacheKey, result);
  return { ...result, cacheHit: false };
}

/**
 * Fast Live Autocomplete Suggestions (<50ms)
 */
async function getSuggestions(rawQuery = '', pincode = '') {
  const normalized = normalizeQuery(rawQuery);
  if (!normalized || normalized.length < 2) {
    return { suggestions: [], categories: [], brands: [], correctedQuery: null };
  }

  const cacheKey = `${normalized}|${pincode}`;
  const cached = suggestionCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
    return cached.value;
  }

  const { rawTokens, correctedQuery, searchTerms } = expandTokens(normalized);
  const termRegexes = searchTerms.map((t) => new RegExp(escapeRegex(t), 'i'));

  const matchingCategories = await Category.find({
    isActive: { $ne: false },
    $or: [{ name: { $in: termRegexes } }, { slug: { $in: termRegexes } }],
  })
    .select('name slug')
    .limit(4)
    .lean();

  const andConditions = buildVisibilityFilter({ pincode });
  const orClauses = [
    { name: { $in: termRegexes } },
    { brand: { $in: termRegexes } },
    { subcategory: { $in: termRegexes } },
    { tags: { $in: termRegexes } },
    { searchKeywords: { $in: termRegexes } },
  ];
  if (matchingCategories.length > 0) {
    orClauses.push({ category: { $in: matchingCategories.map((c) => c._id) } });
  }
  andConditions.push({ $or: orClauses });

  const candidates = await Product.find(
    { $and: andConditions },
    {
      name: 1,
      slug: 1,
      brand: 1,
      price: 1,
      originalPrice: 1,
      images: 1,
      category: 1,
      subcategory: 1,
      stock: 1,
      rating: 1,
      reviewCount: 1,
      tags: 1,
      searchKeywords: 1,
    }
  )
    .populate('category', 'name slug')
    .limit(40)
    .lean();

  const ranked = candidates
    .map((p) => ({
      product: p,
      _score: scoreProduct(p, normalized, rawTokens, searchTerms),
    }))
    .sort((a, b) => b._score - a._score)
    .slice(0, 8)
    .map(({ product }) => {
      const orig = product.originalPrice || product.price;
      const discountPercent =
        orig > product.price ? Math.round(((orig - product.price) / orig) * 100) : 0;
      return {
        _id: product._id,
        name: product.name,
        slug: product.slug,
        brand: product.brand,
        price: product.price,
        originalPrice: orig,
        discountPercent,
        image: product.images?.[0] || '',
        category: product.category,
        stock: product.stock,
      };
    });

  const brandMatches = Array.from(
    new Set(ranked.map((r) => r.brand).filter((b) => b && b.toLowerCase().includes(rawTokens[0])))
  ).slice(0, 4);

  const payload = {
    suggestions: ranked,
    categories: matchingCategories,
    brands: brandMatches,
    correctedQuery,
  };

  setBoundedCache(suggestionCache, cacheKey, payload);
  return payload;
}

/**
 * Faceted Search Filters (categories, brands, price bounds)
 */
async function getSearchFilters(rawQuery = '', pincode = '') {
  const normalized = normalizeQuery(rawQuery);
  const { searchTerms } = expandTokens(normalized);
  const andConditions = buildVisibilityFilter({ pincode });

  if (normalized) {
    const termRegexes = searchTerms.map((t) => new RegExp(escapeRegex(t), 'i'));
    andConditions.push({
      $or: [
        { name: { $in: termRegexes } },
        { brand: { $in: termRegexes } },
        { subcategory: { $in: termRegexes } },
        { tags: { $in: termRegexes } },
        { searchKeywords: { $in: termRegexes } },
        { description: { $in: termRegexes } },
      ],
    });
  }

  const matched = await Product.find(
    { $and: andConditions },
    { brand: 1, category: 1, subcategory: 1, price: 1 }
  )
    .populate('category', 'name slug')
    .limit(300)
    .lean();

  const catMap = new Map();
  const brandSet = new Set();
  const subcatSet = new Set();
  let minPrice = Infinity;
  let maxPrice = 0;

  for (const p of matched) {
    if (p.category?._id) {
      catMap.set(String(p.category._id), p.category);
    }
    if (p.brand) brandSet.add(p.brand);
    if (p.subcategory) subcatSet.add(p.subcategory);
    if (typeof p.price === 'number') {
      if (p.price < minPrice) minPrice = p.price;
      if (p.price > maxPrice) maxPrice = p.price;
    }
  }

  return {
    categories: Array.from(catMap.values()),
    brands: Array.from(brandSet).sort(),
    subcategories: Array.from(subcatSet).sort(),
    priceRange: {
      min: minPrice === Infinity ? 0 : minPrice,
      max: maxPrice,
    },
  };
}

/**
 * Popular Searches from Analytics + Curated Defaults
 */
async function getPopularSearches() {
  const DEFAULT_POPULAR = [
    'Samsung Mobile',
    'iPhone 15',
    'Wireless Headphones',
    'Running Shoes',
    'Smartwatch',
    'Laptop',
    'Serum',
    'Backpack',
  ];

  try {
    const top = await SearchAnalytics.find({ lastResultCount: { $gt: 0 } })
      .sort({ searchCount: -1, lastSearchedAt: -1 })
      .limit(8)
      .select('displayQuery searchCount')
      .lean();

    if (top.length >= 4) {
      return top.map((t) => t.displayQuery);
    }
    const merged = Array.from(new Set([...top.map((t) => t.displayQuery), ...DEFAULT_POPULAR]));
    return merged.slice(0, 8);
  } catch {
    return DEFAULT_POPULAR;
  }
}

/**
 * Track product click from search results/autocomplete
 */
async function trackSearchClick(rawQuery = '', productId) {
  const normalized = normalizeQuery(rawQuery);
  if (!normalized || !productId || !/^[0-9a-fA-F]{24}$/.test(String(productId))) {
    return;
  }

  await SearchAnalytics.findOneAndUpdate(
    { normalizedQuery: normalized },
    {
      $inc: { clickCount: 1 },
      $setOnInsert: { displayQuery: String(rawQuery).trim().slice(0, 100) },
    },
    { upsert: true }
  ).catch(() => {});
}

module.exports = {
  executeSearch,
  getSuggestions,
  getSearchFilters,
  getPopularSearches,
  trackSearchClick,
  invalidateSearchCache,
  normalizeQuery,
};
