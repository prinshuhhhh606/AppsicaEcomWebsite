import React, { useEffect, useState, useRef } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ChevronRight,
  SlidersHorizontal,
  Search,
  Sparkles,
  RotateCw,
  MapPin,
  X,
} from 'lucide-react';
import ProductGrid from '../../Components/product/ProductGrid';
import Pagination from '../../Components/common/Pagination';
import { productService } from '../../services/productService';
import './SearchResults.css';

export default function SearchResults() {
  const [searchParams, setSearchParams] = useSearchParams();

  const q = searchParams.get('q') || '';
  const category = searchParams.get('category') || '';
  const subcategory = searchParams.get('subcategory') || '';
  const brand = searchParams.get('brand') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const rating = searchParams.get('rating') || '';
  const inStock = searchParams.get('inStock') === 'true';
  const pincode = searchParams.get('pincode') || '';
  const sort = searchParams.get('sort') || 'relevance';
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);

  const [editQuery, setEditQuery] = useState(q);
  const [pinInput, setPinInput] = useState(pincode);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [correctedQuery, setCorrectedQuery] = useState(null);
  const [facets, setFacets] = useState({
    categories: [],
    brands: [],
    subcategories: [],
    priceRange: { min: 0, max: 100000 },
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retryTick, setRetryTick] = useState(0);

  const abortRef = useRef(null);

  useEffect(() => {
    setEditQuery(q);
  }, [q]);

  useEffect(() => {
    setPinInput(pincode);
  }, [pincode]);

  // Load faceted filter options for current query
  useEffect(() => {
    const controller = new AbortController();
    productService
      .getSearchFilters(q, { signal: controller.signal, pincode })
      .then((data) => {
        if (data) setFacets(data);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [q, pincode]);

  // Execute server-side search with AbortController
  useEffect(() => {
    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError('');

    productService
      .search(
        q,
        {
          category,
          subcategory,
          brand,
          minPrice,
          maxPrice,
          rating,
          inStock: inStock ? 'true' : '',
          pincode,
          sort,
          page,
          limit: 16,
        },
        { signal: controller.signal, skipCache: retryTick > 0 }
      )
      .then((res) => {
        const list = res?.products || res?.data?.products || [];
        const totalCount = res?.total ?? res?.data?.total ?? list.length;
        const pages = res?.totalPages ?? res?.data?.totalPages ?? 1;
        setProducts(list);
        setTotal(totalCount);
        setTotalPages(Math.max(1, pages));
        setCorrectedQuery(res?.correctedQuery || res?.data?.correctedQuery || null);
      })
      .catch((err) => {
        if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') return;
        setError(err?.response?.data?.message || err?.message || 'Failed to load search results.');
        setProducts([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [q, category, subcategory, brand, minPrice, maxPrice, rating, inStock, pincode, sort, page, retryTick]);

  const updateParam = (updates, resetPage = true) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      Object.entries(updates).forEach(([key, val]) => {
        if (val === '' || val === null || val === undefined || val === false) {
          next.delete(key);
        } else {
          next.set(key, String(val));
        }
      });
      if (resetPage) next.set('page', '1');
      return next;
    });
  };

  const handleQuerySubmit = (e) => {
    e.preventDefault();
    const clean = editQuery.trim();
    if (clean) productService.saveRecentSearch(clean);
    updateParam({ q: clean });
  };

  const clearAllFilters = () => {
    setSearchParams(q ? { q } : {});
  };

  return (
    <div className="container store-page search-results-page">
      <div className="breadcrumb">
        <Link to="/">Home</Link>
        <ChevronRight size={14} />
        <Link to="/products">Shop</Link>
        <ChevronRight size={14} />
        <span>{q ? `Search: "${q}"` : 'All Products'}</span>
      </div>

      {/* Search Header */}
      <div className="search-header-box">
        <div className="search-header-top">
          <div>
            <h1 className="search-header-title">
              {q ? `Results for “${q}”` : 'Search Marketplace'}
            </h1>
            <p className="search-result-count">
              {loading
                ? 'Searching catalog…'
                : `${total} matching product${total === 1 ? '' : 's'} found`}
            </p>
          </div>

          <form className="search-inline-edit-form" onSubmit={handleQuerySubmit}>
            <input
              type="text"
              value={editQuery}
              onChange={(e) => setEditQuery(e.target.value)}
              placeholder="Refine search keyword..."
              aria-label="Edit search query"
            />
            <button type="submit" className="btn btn-primary btn-sm">
              <Search size={15} /> Search
            </button>
          </form>
        </div>

        {correctedQuery && !loading && (
          <div className="search-correction-banner">
            <Sparkles size={16} />
            <span>
              Showing matches including{' '}
              <button type="button" onClick={() => updateParam({ q: correctedQuery })}>
                {correctedQuery}
              </button>
            </span>
          </div>
        )}
      </div>

      <div className="search-layout">
        {/* Filters Sidebar */}
        <aside className={`search-sidebar ${mobileFiltersOpen ? 'open' : ''}`}>
          <div className="search-sidebar-head">
            <span className="search-sidebar-title">
              <SlidersHorizontal size={16} /> Filters
            </span>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <button type="button" className="search-clear-btn" onClick={clearAllFilters}>
                Clear All
              </button>
              {mobileFiltersOpen && (
                <button
                  type="button"
                  className="search-clear-btn"
                  style={{ color: '#374151' }}
                  onClick={() => setMobileFiltersOpen(false)}
                  aria-label="Close filters"
                >
                  <X size={16} />
                </button>
              )}
            </div>
          </div>

          {/* Category Filter */}
          {facets.categories?.length > 0 && (
            <div className="search-filter-group">
              <span className="search-filter-label">Category</span>
              <div className="search-filter-options">
                <button
                  type="button"
                  className={`search-filter-option ${!category ? 'active' : ''}`}
                  onClick={() => updateParam({ category: '' })}
                >
                  All Categories
                </button>
                {facets.categories.map((cat) => (
                  <button
                    key={cat._id || cat.slug}
                    type="button"
                    className={`search-filter-option ${category === cat.slug ? 'active' : ''}`}
                    onClick={() => updateParam({ category: cat.slug })}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Subcategory Filter */}
          {facets.subcategories?.length > 0 && (
            <div className="search-filter-group">
              <span className="search-filter-label">Subcategory</span>
              <div className="search-filter-options">
                <button
                  type="button"
                  className={`search-filter-option ${!subcategory ? 'active' : ''}`}
                  onClick={() => updateParam({ subcategory: '' })}
                >
                  All Subcategories
                </button>
                {facets.subcategories.map((sub) => (
                  <button
                    key={sub}
                    type="button"
                    className={`search-filter-option ${subcategory === sub ? 'active' : ''}`}
                    onClick={() => updateParam({ subcategory: sub })}
                  >
                    {sub}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Brand Filter */}
          {facets.brands?.length > 0 && (
            <div className="search-filter-group">
              <span className="search-filter-label">Brand</span>
              <div className="search-filter-options">
                <button
                  type="button"
                  className={`search-filter-option ${!brand ? 'active' : ''}`}
                  onClick={() => updateParam({ brand: '' })}
                >
                  All Brands
                </button>
                {facets.brands.map((b) => (
                  <button
                    key={b}
                    type="button"
                    className={`search-filter-option ${brand.toLowerCase() === b.toLowerCase() ? 'active' : ''}`}
                    onClick={() => updateParam({ brand: b })}
                  >
                    {b}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Price Range */}
          <div className="search-filter-group">
            <span className="search-filter-label">Price Range (₹)</span>
            <div className="search-price-row">
              <input
                type="number"
                min="0"
                placeholder="Min"
                value={minPrice}
                onChange={(e) => updateParam({ minPrice: e.target.value })}
              />
              <input
                type="number"
                min="0"
                placeholder="Max"
                value={maxPrice}
                onChange={(e) => updateParam({ maxPrice: e.target.value })}
              />
            </div>
          </div>

          {/* Rating */}
          <div className="search-filter-group">
            <span className="search-filter-label">Customer Rating</span>
            <div className="search-filter-options">
              {[4, 3, 2].map((r) => (
                <button
                  key={r}
                  type="button"
                  className={`search-filter-option ${Number(rating) === r ? 'active' : ''}`}
                  onClick={() => updateParam({ rating: Number(rating) === r ? '' : r })}
                >
                  {'★'.repeat(r)}{'☆'.repeat(5 - r)} & above
                </button>
              ))}
            </div>
          </div>

          {/* Availability */}
          <div className="search-filter-group">
            <span className="search-filter-label">Availability</span>
            <label className="search-checkbox-label">
              <input
                type="checkbox"
                checked={inStock}
                onChange={(e) => updateParam({ inStock: e.target.checked ? 'true' : '' })}
              />
              <span>In Stock Only</span>
            </label>
          </div>

          {/* Delivery PIN Code */}
          <div className="search-filter-group">
            <span className="search-filter-label">
              <MapPin size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />
              Delivery PIN Code
            </span>
            <form
              className="search-pincode-row"
              onSubmit={(e) => {
                e.preventDefault();
                updateParam({ pincode: pinInput.trim() });
              }}
            >
              <input
                type="text"
                placeholder="e.g. 400001"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
              />
              <button type="submit" className="btn btn-secondary btn-sm">
                Apply
              </button>
            </form>
          </div>
        </aside>

        {/* Results Area */}
        <section>
          <div className="search-main-toolbar">
            <button
              type="button"
              className="mobile-filter-toggle"
              onClick={() => setMobileFiltersOpen((o) => !o)}
            >
              <SlidersHorizontal size={15} /> {mobileFiltersOpen ? 'Hide Filters' : 'Filters'}
            </button>

            <label className="sort-control" style={{ marginLeft: 'auto' }}>
              Sort by
              <select value={sort} onChange={(e) => updateParam({ sort: e.target.value })}>
                <option value="relevance">Relevance</option>
                <option value="price_low">Price: Low to High</option>
                <option value="price_high">Price: High to Low</option>
                <option value="newest">Newest Arrivals</option>
                <option value="rating">Customer Rating</option>
                <option value="popular">Popularity</option>
              </select>
            </label>
          </div>

          {error ? (
            <div className="empty-state">
              <h2>Search temporarily unavailable</h2>
              <p>{error}</p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setRetryTick((t) => t + 1)}
              >
                <RotateCw size={15} /> Retry Search
              </button>
            </div>
          ) : (
            <ProductGrid
              products={products}
              loading={loading}
              error={error}
              emptyMessage={`No products found${q ? ` for “${q}”` : ''}. Try adjusting your filters or search keyword.`}
            />
          )}

          <Pagination
            currentPage={page}
            totalPages={totalPages}
            onPageChange={(nextPage) => {
              updateParam({ page: nextPage }, false);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        </section>
      </div>
    </div>
  );
}
