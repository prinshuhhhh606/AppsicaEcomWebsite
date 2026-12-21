import React, { useRef, useEffect } from 'react';
import { Search, X } from 'lucide-react';
import SearchAutocomplete from './SearchAutocomplete';
import { useProductSearchAutocomplete } from '../../hooks/useProductSearchAutocomplete';
import './SearchBar.css';

const SearchBar = ({ onClose }) => {
  const inputRef = useRef(null);
  const {
    query,
    setQuery,
    loading,
    error,
    suggestions,
    categories,
    correctedQuery,
    activeIndex,
    recentSearches,
    popularSearches,
    submitQuery,
    selectProduct,
    selectCategory,
    clearRecent,
    clearInput,
    handleKeyDown,
    retry,
  } = useProductSearchAutocomplete({ onNavigate: onClose });

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (query.trim()) {
      submitQuery(query);
    }
  };

  return (
    <div className="searchbar-overlay animate-fadeIn" onClick={onClose}>
      <div className="searchbar-modal animate-slideDown" onClick={(e) => e.stopPropagation()}>
        <form className="searchbar-form" onSubmit={handleSearch}>
          <Search size={20} className="searchbar-icon" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                onClose();
              } else {
                handleKeyDown(e);
              }
            }}
            placeholder="Search products, brands, categories..."
            className="searchbar-input"
            aria-label="Search products"
          />
          {query && (
            <button type="button" className="searchbar-clear" onClick={clearInput} aria-label="Clear search">
              <X size={18} />
            </button>
          )}
          <button type="submit" className="btn btn-primary btn-sm">
            Search
          </button>
        </form>

        <div className="searchbar-autocomplete-body">
          <SearchAutocomplete
            query={query}
            loading={loading}
            error={error}
            suggestions={suggestions}
            categories={categories}
            correctedQuery={correctedQuery}
            recentSearches={recentSearches}
            popularSearches={popularSearches}
            activeIndex={activeIndex}
            onSelectProduct={selectProduct}
            onSelectQuery={submitQuery}
            onSelectCategory={selectCategory}
            onClearRecent={clearRecent}
            onRetry={retry}
            onSubmitSearch={() => submitQuery(query)}
          />
        </div>
      </div>
    </div>
  );
};

export default SearchBar;
