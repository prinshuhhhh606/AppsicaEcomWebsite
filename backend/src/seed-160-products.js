const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '../.env') });
const mongoose = require('mongoose');
const Category = require('./models/category');
const Product = require('./models/product');

const CATEGORIES_SPEC = [
  {
    name: 'Electronics',
    slug: 'electronics',
    description: 'Smartphones, audio, laptops, wearables & accessories',
    mark: '01',
    tone: 'lilac',
  },
  {
    name: 'Fashion',
    slug: 'fashion',
    description: 'Apparel, running shoes, sneakers, bags & streetwear',
    mark: '02',
    tone: 'peach',
  },
  {
    name: 'Home & Living',
    slug: 'home',
    description: 'Kitchen appliances, lighting, ceramics & modern decor',
    mark: '03',
    tone: 'mint',
  },
  {
    name: 'Beauty',
    slug: 'beauty',
    description: 'Skincare serums, cleansers, fragrances & wellness',
    mark: '04',
    tone: 'rose',
  },
];

const CATALOG_TEMPLATES = {
  electronics: {
    brands: ['Samsung', 'Apple', 'Sony', 'OnePlus', 'Boat', 'JBL', 'Dell', 'HP', 'Logitech'],
    items: [
      { base: 'Galaxy S24 Mobile Smartphone', sub: 'Smartphones', price: 64999, mrp: 79999, img: 'https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?auto=format&fit=crop&w=800&q=80', tags: ['mobile', 'smartphone', '5g', 'android'] },
      { base: 'iPhone 15 Pro Smartphone', sub: 'Smartphones', price: 119900, mrp: 134900, img: 'https://images.unsplash.com/photo-1695048133142-1a20484d2569?auto=format&fit=crop&w=800&q=80', tags: ['iphone', 'mobile', 'smartphone', 'ios'] },
      { base: 'WH-1000XM5 Wireless Headphones', sub: 'Audio & Headphones', price: 24990, mrp: 34990, img: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=800&q=80', tags: ['headphones', 'anc', 'wireless', 'audio'] },
      { base: 'True Wireless Noise Cancelling Earbuds', sub: 'Audio & Headphones', price: 3999, mrp: 5999, img: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=800&q=80', tags: ['earbuds', 'tws', 'buds', 'audio'] },
      { base: 'AMOLED Smart Watch Series', sub: 'Wearables', price: 8999, mrp: 12999, img: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=80', tags: ['smartwatch', 'watch', 'fitness'] },
      { base: 'Ultrabook Laptop 16GB RAM SSD', sub: 'Laptops', price: 68999, mrp: 84999, img: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=800&q=80', tags: ['laptop', 'notebook', 'ultrabook'] },
      { base: 'Mechanical Wireless Keyboard RGB', sub: 'Accessories', price: 3499, mrp: 4999, img: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?auto=format&fit=crop&w=800&q=80', tags: ['keyboard', 'gaming', 'wireless'] },
      { base: 'Portable Waterproof Bluetooth Speaker', sub: 'Audio & Headphones', price: 2999, mrp: 4499, img: 'https://images.unsplash.com/photo-1545454675-3531b543be5d?auto=format&fit=crop&w=800&q=80', tags: ['speaker', 'bluetooth', 'portable'] },
      { base: 'Ergonomic Wireless Mouse Pro', sub: 'Accessories', price: 1999, mrp: 2999, img: 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?auto=format&fit=crop&w=800&q=80', tags: ['mouse', 'wireless', 'office'] },
      { base: 'Fast GaN 65W USB-C Charger', sub: 'Accessories', price: 1499, mrp: 2499, img: 'https://images.unsplash.com/photo-1583863788434-e58a36330cf0?auto=format&fit=crop&w=800&q=80', tags: ['charger', 'usb-c', 'fast charging'] },
    ],
  },
  fashion: {
    brands: ['Nike', 'Adidas', 'Puma', 'Zara', 'Levis', 'H&M', 'Stunner Wardrobe'],
    items: [
      { base: 'Air Zoom Running Shoes', sub: 'Footwear', price: 4999, mrp: 7999, img: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=800&q=80', tags: ['running shoes', 'shoes', 'sneakers', 'sports'] },
      { base: 'Classic Streetwear Sneakers', sub: 'Footwear', price: 3799, mrp: 5499, img: 'https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=800&q=80', tags: ['sneakers', 'shoes', 'casual'] },
      { base: 'Organic Linen Minimalist Shirt', sub: 'Topwear', price: 2499, mrp: 3499, img: 'https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=800&q=80', tags: ['shirt', 'linen', 'casual'] },
      { base: 'Heavyweight Cotton Oversized T-Shirt', sub: 'Topwear', price: 1199, mrp: 1799, img: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=800&q=80', tags: ['t-shirt', 'tee', 'cotton'] },
      { base: 'Waterproof Urban Laptop Backpack', sub: 'Bags & Backpacks', price: 2999, mrp: 4299, img: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=800&q=80', tags: ['backpack', 'bag', 'travel'] },
      { base: 'Italian Full-Grain Leather Tote Bag', sub: 'Bags & Backpacks', price: 5499, mrp: 7999, img: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=800&q=80', tags: ['tote', 'bag', 'leather', 'handbag'] },
      { base: 'Tailored Wool Blend Trench Coat', sub: 'Outerwear', price: 6499, mrp: 9499, img: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=800&q=80', tags: ['jacket', 'coat', 'winter'] },
      { base: 'Slim Tapered Stretch Denim Jeans', sub: 'Bottomwear', price: 2299, mrp: 3299, img: 'https://images.unsplash.com/photo-1542272604-787c3835535d?auto=format&fit=crop&w=800&q=80', tags: ['jeans', 'denim', 'trousers'] },
      { base: 'Athletic Fleece Pullover Hoodie', sub: 'Topwear', price: 1999, mrp: 2999, img: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=800&q=80', tags: ['hoodie', 'sweatshirt', 'winter'] },
      { base: 'Polarized Aviator Sunglasses', sub: 'Accessories', price: 1499, mrp: 2499, img: 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=800&q=80', tags: ['sunglasses', 'eyewear', 'accessories'] },
    ],
  },
  home: {
    brands: ['Philips', 'Dyson', 'IKEA', 'Artisan Living', 'LuxeStudio', 'NEXORA Select'],
    items: [
      { base: 'Precision 15-Bar Espresso Coffee Maker', sub: 'Kitchen Appliances', price: 6999, mrp: 9999, img: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=800&q=80', tags: ['espresso', 'coffee maker', 'kitchen'] },
      { base: 'Nordic Matte Ceramic Accent Vase', sub: 'Home Decor', price: 1899, mrp: 2799, img: 'https://images.unsplash.com/photo-1513519245088-0e12902e5a38?auto=format&fit=crop&w=800&q=80', tags: ['ceramic', 'vase', 'decor'] },
      { base: 'HEPA Air Purifier Smart Home', sub: 'Appliances', price: 11999, mrp: 15999, img: 'https://images.unsplash.com/photo-1585771724684-38269d6639fd?auto=format&fit=crop&w=800&q=80', tags: ['air purifier', 'smart home', 'appliances'] },
      { base: 'Minimalist Warm LED Desk Lamp', sub: 'Lighting', price: 2199, mrp: 3199, img: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=800&q=80', tags: ['lamp', 'lighting', 'desk'] },
      { base: 'Handwoven Cotton Throw Blanket', sub: 'Bedding & Textiles', price: 1599, mrp: 2399, img: 'https://images.unsplash.com/photo-1580301762395-21ce84d00bc6?auto=format&fit=crop&w=800&q=80', tags: ['blanket', 'throw', 'bedding'] },
      { base: 'Digital Stainless Steel Air Fryer', sub: 'Kitchen Appliances', price: 5499, mrp: 7999, img: 'https://images.unsplash.com/photo-1585515320310-259814833e62?auto=format&fit=crop&w=800&q=80', tags: ['air fryer', 'kitchen', 'cooking'] },
      { base: 'Aromatic Soy Wax Scented Candle Set', sub: 'Home Decor', price: 999, mrp: 1499, img: 'https://images.unsplash.com/photo-1602874801007-bd458bb1b8b6?auto=format&fit=crop&w=800&q=80', tags: ['candle', 'fragrance', 'decor'] },
      { base: 'Bamboo Ergonomic Laptop Desk Stand', sub: 'Workspace', price: 1799, mrp: 2599, img: 'https://images.unsplash.com/photo-1593062096033-9a26b09da705?auto=format&fit=crop&w=800&q=80', tags: ['desk stand', 'workspace', 'bamboo'] },
      { base: 'Insulated Vacuum Thermal Flask', sub: 'Kitchen & Dining', price: 899, mrp: 1299, img: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=800&q=80', tags: ['bottle', 'flask', 'insulated'] },
      { base: 'Velvet Cushion Cover Set of 4', sub: 'Bedding & Textiles', price: 1299, mrp: 1899, img: 'https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?auto=format&fit=crop&w=800&q=80', tags: ['cushion', 'pillow', 'decor'] },
    ],
  },
  beauty: {
    brands: ['Minimalist', 'Forest Essentials', 'LOreal', 'Garnier', 'Stunner Botanicals'],
    items: [
      { base: '10% Niacinamide + Zinc Face Serum', sub: 'Skincare', price: 599, mrp: 799, img: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?auto=format&fit=crop&w=800&q=80', tags: ['serum', 'niacinamide', 'skincare'] },
      { base: 'Vitamin C 15% Glow Booster Serum', sub: 'Skincare', price: 699, mrp: 999, img: 'https://images.unsplash.com/photo-1608248597279-f99d160bfcbc?auto=format&fit=crop&w=800&q=80', tags: ['vitamin c', 'serum', 'glow'] },
      { base: 'SPF 50 Broad Spectrum Matte Sunscreen', sub: 'Sun Care', price: 499, mrp: 699, img: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=800&q=80', tags: ['sunscreen', 'spf', 'skincare'] },
      { base: 'Hyaluronic Acid Deep Hydration Moisturizer', sub: 'Skincare', price: 549, mrp: 749, img: 'https://images.unsplash.com/photo-1570194065650-d99fb4b38b15?auto=format&fit=crop&w=800&q=80', tags: ['moisturizer', 'cream', 'hydration'] },
      { base: 'Botanical Oud & Bergamot Eau De Parfum', sub: 'Fragrances', price: 2499, mrp: 3499, img: 'https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=800&q=80', tags: ['perfume', 'fragrance', 'parfum'] },
      { base: 'Gentle Salicylic Acid Foaming Cleanser', sub: 'Cleansers', price: 399, mrp: 549, img: 'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?auto=format&fit=crop&w=800&q=80', tags: ['cleanser', 'face wash', 'acne'] },
      { base: 'Cold-Pressed Argan Hair Repair Elixir', sub: 'Hair Care', price: 899, mrp: 1299, img: 'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=800&q=80', tags: ['hair oil', 'argan', 'hair care'] },
      { base: 'Rosewater & Vetiver Toning Mist', sub: 'Skincare', price: 449, mrp: 649, img: 'https://images.unsplash.com/photo-1612817288484-6f916006741a?auto=format&fit=crop&w=800&q=80', tags: ['toner', 'mist', 'rosewater'] },
      { base: 'Matte Velvet Longwear Lipstick', sub: 'Makeup', price: 799, mrp: 1099, img: 'https://images.unsplash.com/photo-1586495777744-4413f21062fa?auto=format&fit=crop&w=800&q=80', tags: ['lipstick', 'makeup', 'cosmetics'] },
      { base: 'Ceramic Facial Gua Sha & Jade Roller', sub: 'Wellness', price: 699, mrp: 999, img: 'https://images.unsplash.com/photo-1598440947619-2c35fc9aa908?auto=format&fit=crop&w=800&q=80', tags: ['gua sha', 'roller', 'wellness'] },
    ],
  },
};

const EDITIONS = ['Pro Edition', 'Lite', '2026 Series', 'Ultra'];

function build160Products(catMap) {
  const docs = [];
  let counter = 1;

  for (const [slug, group] of Object.entries(CATALOG_TEMPLATES)) {
    const categoryId = catMap[slug];
    if (!categoryId) continue;

    // 10 items x 4 editions = 40 products per category => 160 total products!
    for (const item of group.items) {
      for (let eIdx = 0; eIdx < EDITIONS.length; eIdx++) {
        const edition = EDITIONS[eIdx];
        const brand = group.brands[(counter + eIdx) % group.brands.length];
        const name = `${brand} ${item.base} (${edition})`;
        const productSlug = `${brand}-${item.base}-${edition}-${counter}`
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '');

        const priceOffset = (eIdx - 1) * 150;
        const price = Math.max(299, item.price + priceOffset);
        const originalPrice = Math.max(price + 200, item.mrp + priceOffset);
        const stock = counter % 19 === 0 ? 0 : 10 + ((counter * 7) % 65);
        const rating = Number((4.1 + ((counter % 9) * 0.1)).toFixed(1));
        const reviewCount = 15 + ((counter * 13) % 480);

        docs.push({
          name,
          slug: productSlug,
          sku: `WM-${slug.slice(0, 3).toUpperCase()}-${String(counter).padStart(4, '0')}`,
          description: `${name} — Crafted by ${brand} in ${item.sub}. Engineered for everyday performance, durability, and verified WayneMart quality.`,
          price,
          originalPrice,
          category: categoryId,
          subcategory: item.sub,
          images: [item.img],
          stock,
          rating: Math.min(5, rating),
          reviewCount,
          isFeatured: counter % 8 === 0,
          brand,
          tags: [...item.tags, edition.toLowerCase(), eIdx === 0 ? 'deal' : 'new'],
          searchKeywords: [brand.toLowerCase(), item.sub.toLowerCase(), ...item.tags],
          attributes: {
            Brand: brand,
            Edition: edition,
            Subcategory: item.sub,
            Warranty: slug === 'electronics' ? '1 Year Manufacturer Warranty' : '30 Days Easy Return',
          },
          vendor: null,
          vendorStatus: 'approved',
          isActive: true,
          isArchived: false,
        });
        counter++;
      }
    }
  }

  return docs;
}

async function seed160() {
  const mongoUri = process.env.MONGO_URI || 'mongodb://localhost:27017/ecomappsica';
  await mongoose.connect(mongoUri);
  console.log('Connected to MongoDB');

  const catMap = {};
  for (const cat of CATEGORIES_SPEC) {
    const doc = await Category.findOneAndUpdate(
      { slug: cat.slug },
      { $setOnInsert: cat },
      { upsert: true, new: true }
    );
    catMap[cat.slug] = doc._id;
  }

  const products = build160Products(catMap);
  const ops = products.map((p) => ({
    updateOne: {
      filter: { slug: p.slug },
      update: { $set: p },
      upsert: true,
    },
  }));

  const res = await Product.bulkWrite(ops);
  console.log(`Seeded ${products.length} products (upserted: ${res.upsertedCount}, modified: ${res.modifiedCount})`);
  await mongoose.disconnect();
}

if (require.main === module) {
  seed160().catch((err) => {
    console.error('Seed failed:', err.message);
    process.exit(1);
  });
}

module.exports = { build160Products, seed160 };
