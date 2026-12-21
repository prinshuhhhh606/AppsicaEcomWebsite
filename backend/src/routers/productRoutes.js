const express = require('express');
const router = express.Router();
const {
  getAll,
  getById,
  getByCategory,
  getFeatured,
  getReviews,
  addReview,
} = require('../controllers/productController');
const {
  searchProducts,
  getSearchSuggestions,
  getSearchFilters,
  getPopularSearches,
  trackSearchClick,
} = require('../controllers/searchController');
const searchRateLimit = require('../middleware/searchRateLimit');
const { protect } = require('../middleware/authMiddleware');

router.get('/', getAll);
router.get('/featured', getFeatured);
router.get('/search', searchRateLimit, searchProducts);
router.get('/search/suggestions', searchRateLimit, getSearchSuggestions);
router.get('/search/filters', searchRateLimit, getSearchFilters);
router.get('/search/popular', getPopularSearches);
router.post('/search/track-click', trackSearchClick);
router.get('/category/:slug', getByCategory);
router.get('/:id', getById);
router.get('/:id/reviews', getReviews);
router.post('/:id/reviews', protect, addReview);

module.exports = router;
