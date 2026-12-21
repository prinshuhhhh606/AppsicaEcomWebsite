const assert = require('assert');
const { normalizeQuery } = require('./services/searchEngineService');
const { build160Products } = require('./seed-160-products');

// 1. Test query normalization
assert.strictEqual(normalizeQuery('  Samsung   Mobile!!  '), 'samsung mobile');
assert.strictEqual(normalizeQuery('IPH 15'), 'iph 15');
assert.strictEqual(normalizeQuery(''), '');

// 2. Test 160-product generator
const fakeCatMap = {
  electronics: '507f1f77bcf86cd799439011',
  fashion: '507f1f77bcf86cd799439012',
  home: '507f1f77bcf86cd799439013',
  beauty: '507f1f77bcf86cd799439014',
};
const generated = build160Products(fakeCatMap);
assert.strictEqual(generated.length, 160, `Expected 160 products, got ${generated.length}`);

// Ensure unique slugs and SKUs
const slugs = new Set(generated.map((p) => p.slug));
const skus = new Set(generated.map((p) => p.sku));
assert.strictEqual(slugs.size, 160, 'Slugs must be unique');
assert.strictEqual(skus.size, 160, 'SKUs must be unique');

// Ensure visibility flags & out-of-stock test coverage
assert.ok(generated.some((p) => p.stock === 0), 'Should include out-of-stock test products');
assert.ok(generated.every((p) => p.isActive === true && p.isArchived === false && p.vendorStatus === 'approved'));

console.log('ALL SEARCH ENGINE & 160-PRODUCT SEED UNIT CHECKS PASSED');
