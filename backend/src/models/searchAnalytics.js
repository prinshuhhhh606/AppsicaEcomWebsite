const mongoose = require('mongoose');

const searchAnalyticsSchema = new mongoose.Schema(
  {
    normalizedQuery: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    displayQuery: {
      type: String,
      required: true,
      trim: true,
    },
    searchCount: {
      type: Number,
      default: 1,
      index: true,
    },
    lastResultCount: {
      type: Number,
      default: 0,
    },
    zeroResultCount: {
      type: Number,
      default: 0,
    },
    clickCount: {
      type: Number,
      default: 0,
    },
    clickedProducts: [
      {
        productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
        clicks: { type: Number, default: 1 },
      },
    ],
    lastSearchedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('SearchAnalytics', searchAnalyticsSchema);
