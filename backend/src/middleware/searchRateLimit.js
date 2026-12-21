/**
 * Lightweight in-memory sliding-window rate limiter for public search endpoints.
 * Protects MongoDB from automated scraping or burst abuse without external Redis dependency.
 */
const ipBuckets = new Map();
const WINDOW_MS = 60 * 1000; // 1 minute
const MAX_REQUESTS_PER_WINDOW = 150;

// Periodic cleanup every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [ip, timestamps] of ipBuckets.entries()) {
    const valid = timestamps.filter((t) => now - t < WINDOW_MS);
    if (valid.length === 0) ipBuckets.delete(ip);
    else ipBuckets.set(ip, valid);
  }
}, 5 * 60 * 1000).unref();

const searchRateLimit = (req, res, next) => {
  const ip = req.ip || req.headers['x-forwarded-for'] || 'unknown';
  const now = Date.now();
  const timestamps = (ipBuckets.get(ip) || []).filter((t) => now - t < WINDOW_MS);

  if (timestamps.length >= MAX_REQUESTS_PER_WINDOW) {
    return res.status(429).json({
      success: false,
      message: 'Too many search requests. Please wait a moment and try again.',
    });
  }

  timestamps.push(now);
  ipBuckets.set(ip, timestamps);
  next();
};

module.exports = searchRateLimit;
