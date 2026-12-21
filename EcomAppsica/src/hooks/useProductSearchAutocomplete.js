import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { productService } from '../services/productService';

export function useProductSearchAutocomplete({ initialQuery = '', onNavigate } = {}) {
  const [query, setQuery] = useState(initialQuery);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [correctedQuery, setCorrectedQuery] = useState(null);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [recentSearches, setRecentSearches] = useState(() => productService.getRecentSearches());
  const [popularSearches, setPopularSearches] = useState([]);

  const abortRef = useRef(null);
  const requestIdRef = useRef(0);
  const navigate = useNavigate();

  // Load popular searches once
  useEffect(() => {
    let active = true;
    productService.getPopularSearches().then((list) => {
      if (active && Array.isArray(list)) setPopularSearches(list);
    });
    return () => {
      active = false;
    };
  }, []);

  const fetchSuggestions = useCallback(async (searchText) => {
    const trimmed = searchText.trim();
    if (abortRef.current) {
      abortRef.current.abort();
    }

    if (trimmed.length < 2) {
      setSuggestions([]);
      setCategories([]);
      setCorrectedQuery(null);
      setLoading(false);
      setError('');
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    const reqId = ++requestIdRef.current;

    setLoading(true);
    setError('');

    try {
      const data = await productService.getSuggestions(trimmed, { signal: controller.signal });
      if (reqId !== requestIdRef.current) return;

      setSuggestions(data?.suggestions || []);
      setCategories(data?.categories || []);
      setCorrectedQuery(data?.correctedQuery || null);
      setActiveIndex(-1);
    } catch (err) {
      if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') return;
      if (reqId !== requestIdRef.current) return;
      setError('Could not load suggestions. Please try again.');
    } finally {
      if (reqId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, []);

  // 300ms Debounce
  useEffect(() => {
    if (!isOpen) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setCategories([]);
      setCorrectedQuery(null);
      setLoading(false);
      setError('');
      return;
    }

    setLoading(true);
    const timer = setTimeout(() => {
      fetchSuggestions(query);
    }, 300);

    return () => {
      clearTimeout(timer);
    };
  }, [query, isOpen, fetchSuggestions]);

  // Cleanup abort controller on unmount
  useEffect(() => {
    return () => {
      if (abortRef.current) abortRef.current.abort();
    };
  }, []);

  const submitQuery = useCallback(
    (termOverride) => {
      const finalTerm = (typeof termOverride === 'string' ? termOverride : query).trim();
      if (!finalTerm) return;
      setRecentSearches(productService.saveRecentSearch(finalTerm));
      setIsOpen(false);
      setActiveIndex(-1);
      navigate(`/search?q=${encodeURIComponent(finalTerm)}`);
      onNavigate?.();
    },
    [query, navigate, onNavigate]
  );

  const selectProduct = useCallback(
    (product) => {
      if (!product?._id) return;
      if (query.trim()) {
        setRecentSearches(productService.saveRecentSearch(query.trim()));
        productService.trackSearchClick(query.trim(), product._id);
      }
      setIsOpen(false);
      setActiveIndex(-1);
      navigate(`/product/${product._id}`);
      onNavigate?.();
    },
    [query, navigate, onNavigate]
  );

  const selectCategory = useCallback(
    (slug) => {
      if (!slug) return;
      setIsOpen(false);
      setActiveIndex(-1);
      navigate(`/category/${slug}`);
      onNavigate?.();
    },
    [navigate, onNavigate]
  );

  const clearRecent = useCallback(() => {
    setRecentSearches(productService.clearRecentSearches());
  }, []);

  const clearInput = useCallback(() => {
    setQuery('');
    setSuggestions([]);
    setCategories([]);
    setCorrectedQuery(null);
    setError('');
    setActiveIndex(-1);
  }, []);

  const handleKeyDown = useCallback(
    (e) => {
      if (!isOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
        setIsOpen(true);
        return;
      }

      if (e.key === 'Escape') {
        setIsOpen(false);
        setActiveIndex(-1);
        return;
      }

      if (!suggestions.length) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (prev + 1) % suggestions.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
      } else if (e.key === 'Enter' && activeIndex >= 0 && suggestions[activeIndex]) {
        e.preventDefault();
        selectProduct(suggestions[activeIndex]);
      }
    },
    [isOpen, suggestions, activeIndex, selectProduct]
  );

  return {
    query,
    setQuery,
    isOpen,
    setIsOpen,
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
    retry: () => fetchSuggestions(query),
  };
}
