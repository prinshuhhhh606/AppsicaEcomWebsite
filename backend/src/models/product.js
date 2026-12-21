const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
    },
    slug: {
      type: String,
      trim: true,
      lowercase: true,
    },
    description: {
      type: String,
      required: [true, 'Product description is required'],
      default: '',
    },
    price: {
      type: Number,
      required: [true, 'Product price is required'],
      min: 0,
    },
    originalPrice: {
      type: Number,
      default: function () {
        return this.price;
      },
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Product category is required'],
      index: true,
    },
    images: {
      type: [String],
      default: [],
    },
    stock: {
      type: Number,
      required: true,
      default: 20,
      min: 0,
    },
    rating: {
      type: Number,
      default: 4.5,
      min: 0,
      max: 5,
    },
    reviewCount: {
      type: Number,
      default: 0,
    },
    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },
    brand: {
      type: String,
      default: 'NEXORA Select',
      trim: true,
      index: true,
    },
    subcategory: {
      type: String,
      default: '',
      trim: true,
      index: true,
    },
    sku: {
      type: String,
      default: '',
      trim: true,
      uppercase: true,
      index: true,
    },
    tags: {
      type: [String],
      default: [],
    },
    searchKeywords: {
      type: [String],
      default: [],
    },
    attributes: {
      type: Map,
      of: String,
      default: {},
    },
    vendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    vendorStatus: {
      type: String,
      enum: ['approved', 'pending', 'rejected'],
      default: 'approved',
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    isArchived: {
      type: Boolean,
      default: false,
      index: true,
    },
    deliveryRestrictions: {
      isRestricted: { type: Boolean, default: false },
      maxRadiusKm: { type: Number, default: null },
      allowedPincodes: { type: [String], default: [] },
    },
  },
  {
    timestamps: true,
  }
);

productSchema.index(
  {
    name: 'text',
    brand: 'text',
    tags: 'text',
    searchKeywords: 'text',
    subcategory: 'text',
    sku: 'text',
    description: 'text',
  },
  {
    weights: {
      name: 10,
      brand: 8,
      tags: 6,
      searchKeywords: 6,
      subcategory: 5,
      sku: 4,
      description: 2,
    },
    name: 'product_intelligent_text_idx',
  }
);
productSchema.index({ isFeatured: 1, isArchived: 1, isActive: 1 });
productSchema.index({ category: 1, isArchived: 1, isActive: 1 });
productSchema.index({ isArchived: 1, isActive: 1, vendorStatus: 1, price: 1 });
productSchema.index({ isArchived: 1, isActive: 1, vendorStatus: 1, brand: 1 });
productSchema.index({ isArchived: 1, isActive: 1, vendorStatus: 1, rating: -1, reviewCount: -1 });
productSchema.index({ isArchived: 1, isActive: 1, vendorStatus: 1, createdAt: -1 });

module.exports = mongoose.model('Product', productSchema);
