const asyncHandler = require('../utils/asyncHandler');
const searchEngineService = require('../services/searchEngineService');

// @desc    Intelligent product search with ranking, filters, and pagination
// @route   GET /api/products/search
// @access  Public
const searchProducts = asyncHandler(async (req, res) => {
  const {
    q = '',
    category = '',
    subcategory = '',
    brand = '',
    minPrice = '',
    maxPrice = '',
    rating = '',
    inStock = '',
    pincode = '',
    sort = 'relevance',
    page = 1,
    limit = 20,
  } = req.query;

  const result = await searchEngineService.executeSearch({
    q,
    category,
    subcategory,
    brand,
    minPrice,
    maxPrice,
    rating,
    inStock,
    pincode,
    sort,
    page,
    limit,
  });

  res.setHeader('X-Cache', result.cacheHit ? 'HIT' : 'MISS');
  res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=120');

  res.json({
    success: true,
    count: result.products.length,
    total: result.total,
    page: result.page,
    limit: result.limit,
    totalPages: result.totalPages,
    query: result.query,
    correctedQuery: result.correctedQuery,
    products: result.products,
    data: {
      products: result.products,
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
      query: result.query,
      correctedQuery: result.correctedQuery,
    },
  });
});

// @desc    Fast live autocomplete suggestions
// @route   GET /api/products/search/suggestions
// @access  Public
const getSearchSuggestions = asyncHandler(async (req, res) => {
  const { q = '', pincode = '' } = req.query;
  const result = await searchEngineService.getSuggestions(q, pincode);

  res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=120');
  res.json({
    success: true,
    ...result,
    data: result,
  });
});

// @desc    Get available faceted filters for a search query
// @route   GET /api/products/search/filters
// @access  Public
const getSearchFilters = asyncHandler(async (req, res) => {
  const { q = '', pincode = '' } = req.query;
  const filters = await searchEngineService.getSearchFilters(q, pincode);

  res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=180');
  res.json({
    success: true,
    ...filters,
    data: filters,
  });
});

// @desc    Get popular searches based on search analytics
// @route   GET /api/products/search/popular
// @access  Public
const getPopularSearches = asyncHandler(async (req, res) => {
  const terms = await searchEngineService.getPopularSearches();
  res.setHeader('Cache-Control', 'public, max-age=120, stale-while-revalidate=300');
  res.json({
    success: true,
    popular: terms,
    data: { popular: terms },
  });
});

// @desc    Track search-to-product click conversion
// @route   POST /api/products/search/track-click
// @access  Public
const trackSearchClick = asyncHandler(async (req, res) => {
  const { query = '', productId = '' } = req.body || {};
  await searchEngineService.trackSearchClick(query, productId);
  res.json({ success: true });
});

module.exports = {
  searchProducts,
  getSearchSuggestions,
  getSearchFilters,
  getPopularSearches,
  trackSearchClick,
};
