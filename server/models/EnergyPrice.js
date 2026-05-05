const mongoose = require('mongoose');

const energyPriceSchema = new mongoose.Schema(
  {
    hour: {
      type: Number, // 0-23
      required: true,
    },
    dayOfWeek: {
      type: Number, // 0-6 (Sunday-Saturday)
      required: true,
    },
    pricePerKwh: {
      type: Number,
      required: true,
    },
    demandLevel: {
      type: String,
      enum: ['low', 'medium', 'high', 'peak'],
      required: true,
    },
    gridLoad: {
      type: Number, // percentage
      default: 0,
    },
  },
  { timestamps: true }
);

energyPriceSchema.index({ hour: 1, dayOfWeek: 1 });

module.exports = mongoose.model('EnergyPrice', energyPriceSchema);
