import React from 'react';
import { Clock, TrendingUp, Search, RotateCw, ArrowRight, Sparkles, Tag } from 'lucide-react';
import { formatPrice } from '../../utils/formatPrice';
import { getPublicImageUrl } from '../../utils/imageHelper';
import './SearchAutocomplete.css';

function HighlightText({ text = '', query = '' }) {
  const clean = query.trim();
  if (!clean) return <>{text}</>;
  const tokens = clean
    .split(/\s+/)
    .filter((t) => t.length >= 2)
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (!tokens.length) return <>{text}</>;

  const regex = new RegExp(`(${tokens.join('|')})`, 'ig');
  const parts = String(text).split(regex);
  return (
    <>
      {parts.map((part, i) =>
        regex.test(part) ? (
          <mark key={i} className="autocomplete-highlight">
            {part}
          </mark>
        ) : (
          <React.Fragment key={i}>{part}</React.Fragment>
        )
      )}
    </>
  );
}

const SearchAutocomplete = ({
  query,
  loading,
  error,
  suggestions = [],
  categories = [],
  correctedQuery,
  recentSearches = [],
  popularSearches = [],
  activeIndex = -1,
  onSelectProduct,
  onSelectQuery,
  onSelectCategory,
  onClearRecent,
  onRetry,
  onSubmitSearch,
}) => {
  const hasQuery = query.trim().length >= 2;

  return (
    <div className="autocomplete-dropdown" role="listbox" aria-label="Search suggestions">
      {/* Typo Correction Hint */}
      {hasQuery && correctedQuery && (
        <div className="autocomplete-correction">
          <Sparkles size={15} />
          <span>
            Showing results for{' '}
            <button type="button" onClick={() => onSelectQuery(correctedQuery)}>
              {correctedQuery}
            </button>
          </span>
        </div>
      )}

      {/* Loading Skeletons */}
      {hasQuery && loading && (
        <div className="autocomplete-section" aria-busy="true">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="autocomplete-skeleton-row">
              <div className="skeleton autocomplete-skeleton-thumb" />
              <div className="autocomplete-skeleton-lines">
                <div className="skeleton autocomplete-skeleton-line" style={{ width: '72%' }} />
                <div className="skeleton autocomplete-skeleton-line" style={{ width: '44%' }} />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* API Error with Retry */}
      {hasQuery && !loading && error && (
        <div className="autocomplete-state">
          <p>{error}</p>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
            <RotateCw size={14} /> Retry Search
          </button>
        </div>
      )}

      {/* Matching Product Suggestions */}
      {hasQuery && !loading && !error && suggestions.length > 0 && (
        <div className="autocomplete-section">
          <div className="autocomplete-section-head">
            <span className="autocomplete-section-title">
              <Search size={13} /> Matching Products
            </span>
          </div>
          {suggestions.map((item, idx) => (
            <button
              key={item._id}
              type="button"
              role="option"
              aria-selected={activeIndex === idx}
              className={`autocomplete-item ${activeIndex === idx ? 'active' : ''}`}
              onClick={() => onSelectProduct(item)}
            >
              <img
                src={getPublicImageUrl(item.image)}
                alt={item.name}
                className="autocomplete-thumb"
              />
              <div className="autocomplete-item-info">
                <div className="autocomplete-item-title">
                  <HighlightText text={item.name} query={query} />
                </div>
                <div className="autocomplete-item-meta">
                  {item.brand && <span className="autocomplete-item-brand">{item.brand}</span>}
                  {item.category?.name && <span>in {item.category.name}</span>}
                </div>
              </div>
              <div className="autocomplete-item-price-col">
                <span className="autocomplete-item-price">{formatPrice(item.price)}</span>
                {item.discountPercent > 0 && (
                  <span className="autocomplete-item-discount">-{item.discountPercent}%</span>
                )}
              </div>
            </button>
          ))}

          <button type="button" className="autocomplete-footer-action" onClick={onSubmitSearch}>
            View all results for “{query.trim()}” <ArrowRight size={15} />
          </button>
        </div>
      )}

      {/* Matching Categories */}
      {hasQuery && !loading && !error && categories.length > 0 && (
        <div className="autocomplete-section">
          <div className="autocomplete-section-head">
            <span className="autocomplete-section-title">
              <Tag size={13} /> Categories
            </span>
          </div>
          <div className="autocomplete-chips">
            {categories.map((cat) => (
              <button
                key={cat._id || cat.slug}
                type="button"
                className="autocomplete-chip"
                onClick={() => onSelectCategory(cat.slug)}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Empty State when query has no matches */}
      {hasQuery && !loading && !error && suggestions.length === 0 && categories.length === 0 && (
        <div className="autocomplete-state">
          <p>No instant matches found for “{query.trim()}”.</p>
          <button type="button" className="btn btn-primary btn-sm" onClick={onSubmitSearch}>
            Search full catalog <ArrowRight size={14} />
          </button>
        </div>
      )}

      {/* Recent & Popular Searches (shown when query is empty or short) */}
      {!hasQuery && (
        <>
          {recentSearches.length > 0 && (
            <div className="autocomplete-section">
              <div className="autocomplete-section-head">
                <span className="autocomplete-section-title">
                  <Clock size={13} /> Recent Searches
                </span>
                <button type="button" className="autocomplete-clear-all" onClick={onClearRecent}>
                  Clear All
                </button>
              </div>
              <div className="autocomplete-chips">
                {recentSearches.map((term) => (
                  <button
                    key={term}
                    type="button"
                    className="autocomplete-chip"
                    onClick={() => onSelectQuery(term)}
                  >
                    <Clock size={12} /> {term}
                  </button>
                ))}
              </div>
            </div>
          )}

          {popularSearches.length > 0 && (
            <div className="autocomplete-section">
              <div className="autocomplete-section-head">
                <span className="autocomplete-section-title">
                  <TrendingUp size={13} /> Popular Searches
                </span>
              </div>
              <div className="autocomplete-chips">
                {popularSearches.map((term) => (
                  <button
                    key={term}
                    type="button"
                    className="autocomplete-chip"
                    onClick={() => onSelectQuery(term)}
                  >
                    <TrendingUp size={12} /> {term}
                  </button>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default SearchAutocomplete;
