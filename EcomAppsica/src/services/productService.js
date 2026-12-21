import api from './api';

// Shared In-Memory Cache (0ms instant access)
const memoryCache = new Map();
const CACHE_TTL_MS = 3 * 60 * 1000; // 3 minutes fresh cache

// Curated Instant Fallback Products (for 0ms cold-start display before any network)
export const FALLBACK_CATALOG = [
  {
    _id: 'prod-fallback-1',
    name: 'Noise Cancelling Studio Headphones',
    slug: 'noise-cancelling-studio-headphones',
    description: 'Precision acoustics with active noise cancellation, ambient passthrough mode, and 40h battery.',
    price: 7999,
    originalPrice: 9999,
    category: { name: 'Electronics', slug: 'electronics' },
    images: ['https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80'],
    rating: 4.9,
    reviewCount: 1234,
    stock: 25,
    brand: 'Sony',
    isFeatured: true,
    tags: ['deal', 'trending', 'audio', 'inspiration'],
    createdAt: new Date().toISOString(),
  },
  {
    _id: 'prod-fallback-2',
    name: 'Linen Casual Minimalist Shirt',
    slug: 'linen-casual-minimalist-shirt',
    description: '100% organic breathable linen tailoring for timeless, refined day-to-evening dressing.',
    price: 2999,
    originalPrice: 3999,
    category: { name: 'Fashion', slug: 'fashion' },
    images: ['https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=800&q=80'],
    rating: 4.8,
    reviewCount: 812,
    stock: 30,
    brand: 'Zara',
    isFeatured: true,
    tags: ['deal', 'style', 'inspiration'],
    createdAt: new Date().toISOString(),
  },
  {
    _id: 'prod-fallback-3',
    name: 'Minimalist Niacinamide Botanical Serum',
    slug: 'minimalist-niacinamide-botanical-serum',
    description: 'Cold-pressed calming serum formulated with 10% pure niacinamide and zinc for radiant, balanced skin.',
    price: 1699,
    originalPrice: 1999,
    category: { name: 'Beauty', slug: 'beauty' },
    images: ['https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=800&q=80'],
    rating: 4.9,
    reviewCount: 645,
    stock: 45,
    brand: 'Minimalist',
    isFeatured: true,
    tags: ['clean', 'organic', 'inspiration'],
    createdAt: new Date().toISOString(),
  },
  {
    _id: 'prod-fallback-4',
    name: 'Compact Precision Espresso Maker',
    slug: 'compact-precision-espresso-maker',
    description: '15-bar Italian pressure pump with brushed steel thermal block for rich, velvety morning brew.',
    price: 4899,
    originalPrice: 5999,
    category: { name: 'Home & Living', slug: 'home' },
    images: ['https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=800&q=80'],
    rating: 4.8,
    reviewCount: 963,
    stock: 14,
    brand: 'LuxeStudio',
    isFeatured: true,
    tags: ['deal', 'kitchen', 'lifestyle'],
    createdAt: new Date().toISOString(),
  },
  {
    _id: 'prod-fallback-5',
    name: 'Urban Tactical Waterproof Backpack',
    slug: 'urban-tactical-waterproof-backpack',
    description: 'Weatherproof ripstop ballistic canvas with padded 16-inch laptop compartment and ergonomic straps.',
    price: 3999,
    originalPrice: 4599,
    category: { name: 'Fashion', slug: 'fashion' },
    images: ['https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80'],
    rating: 4.9,
    reviewCount: 1108,
    stock: 22,
    brand: 'Nike',
    isFeatured: true,
    tags: ['commute', 'gear', 'new'],
    createdAt: new Date().toISOString(),
  },
  {
    _id: 'prod-fallback-6',
    name: 'Lunar Minimalist Smartwatch Series 4',
    slug: 'lunar-minimalist-smartwatch-series-4',
    description: 'Ceramic bezel AMOLED smartwatch with continuous biometric tracking, titanium buckle, and 7-day battery.',
    price: 8999,
    originalPrice: 11999,
    category: { name: 'Electronics', slug: 'electronics' },
    images: ['https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80'],
    rating: 4.8,
    reviewCount: 520,
    stock: 18,
    brand: 'Apple',
    isFeatured: true,
    tags: ['deal', 'smart', 'tech'],
    createdAt: new Date().toISOString(),
  },
  {
    _id: 'prod-fallback-7',
    name: 'Nordic Ceramic Living Accent Vessel',
    slug: 'nordic-ceramic-living-accent-vessel',
    description: 'Hand-thrown stoneware with matte textured glaze. Crafted for calm, considered organic interiors.',
    price: 2499,
    originalPrice: 3299,
    category: { name: 'Home & Living', slug: 'home' },
    images: ['https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=800&q=80'],
    rating: 5.0,
    reviewCount: 190,
    stock: 12,
    brand: 'NEXORA Select',
    isFeatured: true,
    tags: ['decor', 'ceramic', 'inspiration'],
    createdAt: new Date().toISOString(),
  },
  {
    _id: 'prod-fallback-8',
    name: 'Handcrafted Italian Leather Tote',
    slug: 'handcrafted-italian-leather-tote',
    description: 'Full-grain vegetal tanned calfskin with raw suede interior and magnetic bronze clasp.',
    price: 6499,
    originalPrice: 8499,
    category: { name: 'Fashion', slug: 'fashion' },
    images: ['https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=800&q=80'],
    rating: 4.9,
    reviewCount: 340,
    stock: 15,
    brand: 'Zara',
    isFeatured: true,
    tags: ['leather', 'classic', 'new'],
    createdAt: new Date().toISOString(),
  },
];

function normalizeSlug(slug = '') {
  const s = slug.toLowerCase().trim();
  if (s === 'home-living' || s === 'home & living') return 'home';
  return s;
}

function matchesCategory(product, slug) {
  if (!slug) return true;
  const target = normalizeSlug(slug);
  const prodSlug = normalizeSlug(product?.category?.slug || '');
  const prodName = normalizeSlug(product?.category?.name || '');
  return prodSlug === target || prodName.includes(target);
}

function matchesSearch(product, term = '') {
  const q = term.trim().toLowerCase();
  if (!q) return true;
  const haystack = [
    product?.name,
    product?.description,
    product?.brand,
    product?.category?.name,
    product?.category?.slug,
    ...(Array.isArray(product?.tags) ? product.tags : []),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
  return haystack.includes(q);
}

function getCacheKey(endpoint, params = {}) {
  const sortedParams = Object.keys(params)
    .sort()
    .map((k) => `${k}=${encodeURIComponent(params[k] ?? '')}`)
    .join('&');
  return `${endpoint}?${sortedParams}`;
}

function readStorage(key) {
  try {
    const raw = sessionStorage.getItem(`appsica_cache_${key}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed) && parsed.length > 0) return parsed;
      if (parsed && Array.isArray(parsed?.products) && parsed.products.length > 0) return parsed.products;
    }
  } catch {
    // Ignore storage errors
  }
  return null;
}

function writeStorage(key, data) {
  try {
    sessionStorage.setItem(`appsica_cache_${key}`, JSON.stringify(data));
  } catch {
    // Ignore quota exceed errors
  }
}

export const productService = {
  // Synchronous 0ms immediate data provider for components initial state
  getImmediate: (params = {}) => {
    const key = getCacheKey('/products', params);
    let baseList = null;

    // 1. Check in-memory RAM cache (<0.01ms)
    if (memoryCache.has(key)) {
      const entry = memoryCache.get(key);
      const list = Array.isArray(entry?.data)
        ? entry.data
        : entry?.data?.products || entry?.data?.items || [];
      if (list.length > 0) baseList = list;
    }

    // 2. Check general catalog in RAM
    if (!baseList) {
      const generalKey = getCacheKey('/products', {});
      if (memoryCache.has(generalKey)) {
        const entry = memoryCache.get(generalKey);
        const list = Array.isArray(entry?.data)
          ? entry.data
          : entry?.data?.products || entry?.data?.items || [];
        if (list.length > 0) baseList = list;
      }

      // 3. Check sessionStorage
      if (!baseList) {
        const stored = readStorage(key) || readStorage(generalKey);
        if (stored && stored.length > 0) {
          memoryCache.set(key, { data: stored, timestamp: Date.now() });
          baseList = stored;
        }
      }
    }

    // 4. Fallback to curated catalog (Guaranteed 0ms response)
    if (!baseList) {
      baseList = FALLBACK_CATALOG;
    }

    // Filter immediate results accurately by category or search query if provided
    let filtered = baseList;
    const cat = params.categorySlug || params.category;
    if (cat) {
      filtered = filtered.filter((p) => matchesCategory(p, cat));
    }
    if (params.q && params.q.trim()) {
      filtered = filtered.filter((p) => matchesSearch(p, params.q));
    }
    return filtered;
  },

  getAll: async (params = {}) => {
    const key = getCacheKey('/products', params);
    const cached = memoryCache.get(key);
    const isFresh = cached && Date.now() - cached.timestamp < CACHE_TTL_MS;

    // If memory cache is fresh, return immediately in 0ms!
    if (isFresh && cached.data) {
      return cached.data;
    }

    // If stale memory cache exists, return it immediately and silently revalidate in background (SWR)
    if (cached && cached.data) {
      api
        .get('/products', { params })
        .then((res) => {
          memoryCache.set(key, { data: res.data, timestamp: Date.now() });
          writeStorage(key, res.data);
        })
        .catch(() => {});
      return cached.data;
    }

    // Check sessionStorage
    const stored = readStorage(key);
    if (stored) {
      const payload = { success: true, products: stored };
      memoryCache.set(key, { data: payload, timestamp: Date.now() });
      // Background revalidate
      api
        .get('/products', { params })
        .then((res) => {
          memoryCache.set(key, { data: res.data, timestamp: Date.now() });
          writeStorage(key, res.data);
        })
        .catch(() => {});
      return payload;
    }

    // Network fetch
    try {
      const res = await api.get('/products', { params });
      memoryCache.set(key, { data: res.data, timestamp: Date.now() });
      writeStorage(key, res.data);
      return res.data;
    } catch (err) {
      // If error, return fallback catalog
      return { success: true, products: FALLBACK_CATALOG };
    }
  },

  getById: async (id) => {
    const key = `/products/${id}`;
    if (memoryCache.has(key)) {
      const cached = memoryCache.get(key);
      if (Date.now() - cached.timestamp < CACHE_TTL_MS) return cached.data;
    }
    const res = await api.get(`/products/${id}`);
    memoryCache.set(key, { data: res.data, timestamp: Date.now() });
    return res.data;
  },

  getByCategory: async (slug, params = {}) => {
    const key = getCacheKey(`/products/category/${slug}`, params);
    const cached = memoryCache.get(key);
    if (cached && cached.data) {
      // Revalidate in background
      api
        .get(`/products/category/${slug}`, { params })
        .then((res) => memoryCache.set(key, { data: res.data, timestamp: Date.now() }))
        .catch(() => {});
      return cached.data;
    }

    try {
      const res = await api.get(`/products/category/${slug}`, { params });
      memoryCache.set(key, { data: res.data, timestamp: Date.now() });
      writeStorage(key, res.data);
      return res.data;
    } catch {
      // Filter from fallback catalog by category
      const matched = FALLBACK_CATALOG.filter((p) => matchesCategory(p, slug));
      return { success: true, products: matched };
    }
  },

  search: async (query, params = {}, options = {}) => {
    const cleanParams = { q: query, ...params };
    const key = getCacheKey(`/products/search`, cleanParams);
    const cached = memoryCache.get(key);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS && !options.skipCache) {
      return cached.data;
    }
    try {
      const res = await api.get('/products/search', {
        params: cleanParams,
        signal: options.signal,
      });
      memoryCache.set(key, { data: res.data, timestamp: Date.now() });
      return res.data;
    } catch (err) {
      if (err?.name === 'CanceledError' || err?.code === 'ERR_CANCELED') {
        throw err;
      }
      const matched = FALLBACK_CATALOG.filter(
        (p) => matchesSearch(p, query) && matchesCategory(p, params.category)
      );
      return {
        success: true,
        products: matched,
        total: matched.length,
        page: 1,
        limit: 20,
        totalPages: 1,
        query,
        fromFallback: true,
      };
    }
  },

  getSuggestions: async (query, options = {}) => {
    const q = (query || '').trim();
    if (q.length < 2) {
      return { suggestions: [], categories: [], brands: [], correctedQuery: null };
    }
    const key = getCacheKey('/products/search/suggestions', { q, pincode: options.pincode || '' });
    const cached = memoryCache.get(key);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
      return cached.data;
    }

    const res = await api.get('/products/search/suggestions', {
      params: { q, ...(options.pincode ? { pincode: options.pincode } : {}) },
      signal: options.signal,
    });
    const payload = res.data?.data || res.data;
    memoryCache.set(key, { data: payload, timestamp: Date.now() });
    return payload;
  },

  getSearchFilters: async (query, options = {}) => {
    try {
      const res = await api.get('/products/search/filters', {
        params: { q: query || '', ...(options.pincode ? { pincode: options.pincode } : {}) },
        signal: options.signal,
      });
      return res.data?.data || res.data;
    } catch {
      return { categories: [], brands: [], subcategories: [], priceRange: { min: 0, max: 100000 } };
    }
  },

  getPopularSearches: async () => {
    const key = '/products/search/popular';
    const cached = memoryCache.get(key);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
      return cached.data;
    }
    try {
      const res = await api.get('/products/search/popular');
      const terms = res.data?.popular || res.data?.data?.popular || [];
      memoryCache.set(key, { data: terms, timestamp: Date.now() });
      return terms;
    } catch {
      return ['Samsung Mobile', 'iPhone 15', 'Wireless Headphones', 'Running Shoes', 'Smartwatch'];
    }
  },

  trackSearchClick: (query, productId) => {
    if (!query || !productId) return;
    api.post('/products/search/track-click', { query, productId }).catch(() => {});
  },

  getRecentSearches: () => {
    try {
      const raw = localStorage.getItem('waynemart_recent_searches');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  },

  saveRecentSearch: (term) => {
    const clean = (term || '').trim();
    if (!clean) return [];
    try {
      const current = productService.getRecentSearches().filter(
        (item) => item.toLowerCase() !== clean.toLowerCase()
      );
      const updated = [clean, ...current].slice(0, 8);
      localStorage.setItem('waynemart_recent_searches', JSON.stringify(updated));
      return updated;
    } catch {
      return [];
    }
  },

  clearRecentSearches: () => {
    try {
      localStorage.removeItem('waynemart_recent_searches');
    } catch {
      // Ignore storage errors
    }
    return [];
  },

  getFeatured: async () => {
    const key = '/products/featured';
    if (memoryCache.has(key)) {
      const cached = memoryCache.get(key);
      if (Date.now() - cached.timestamp < CACHE_TTL_MS) return cached.data;
    }
    try {
      const res = await api.get('/products/featured');
      memoryCache.set(key, { data: res.data, timestamp: Date.now() });
      return res.data;
    } catch {
      return { success: true, products: FALLBACK_CATALOG };
    }
  },

  getReviews: async (id) => {
    const res = await api.get(`/products/${id}/reviews`);
    return res.data;
  },

  addReview: async (id, data) => {
    const res = await api.post(`/products/${id}/reviews`, data);
    return res.data;
  },

  // Global Background Preload (Warms RAM cache so user gets 0s latency on every link)
  preloadAll: () => {
    const targets = [
      {},
      { filter: 'deals' },
      { filter: 'new' },
      { filter: 'brands' },
      { filter: 'inspiration' },
    ];

    targets.forEach((param) => {
      productService.getAll(param).catch(() => {});
    });
    productService.getFeatured().catch(() => {});
  },

  // Admin & Moderation Operations
  getAllForAdmin: async (params = {}) => {
    const res = await api.get('/admin/products', { params });
    return res.data;
  },
  moderate: async (id, data) => {
    memoryCache.clear();
    const res = await api.put(`/admin/products/${id}/approval`, data);
    return res.data;
  },
  create: async (data) => {
    memoryCache.clear();
    const res = await api.post('/admin/products', data);
    return res.data;
  },
  update: async (id, data) => {
    memoryCache.clear();
    const res = await api.put(`/admin/products/${id}`, data);
    return res.data;
  },
  delete: async (id) => {
    memoryCache.clear();
    const res = await api.delete(`/admin/products/${id}`);
    return res.data;
  },
};
