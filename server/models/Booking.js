const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    station: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Station',
      required: true,
    },
    connectorIndex: {
      type: Number,
      required: true,
    },
    status: {
      type: String,
      enum: ['scheduled', 'active', 'completed', 'cancelled'],
      default: 'scheduled',
    },
    scheduledStart: {
      type: Date,
      required: true,
    },
    scheduledEnd: {
      type: Date,
      required: true,
    },
    actualStart: Date,
    actualEnd: Date,
    vehicleInfo: {
      make: String,
      model: String,
      batteryCapacity: Number,
      initialCharge: Number, // percentage at start
      targetCharge: Number, // desired percentage
    },
    chargingDetails: {
      energyDelivered: { type: Number, default: 0 }, // kWh
      maxPower: { type: Number, default: 0 }, // kW peak
      averagePower: { type: Number, default: 0 }, // kW average
      finalCharge: { type: Number, default: 0 }, // final battery %
    },
    cost: {
      energyCost: { type: Number, default: 0 },
      timeCost: { type: Number, default: 0 },
      totalCost: { type: Number, default: 0 },
      currency: { type: String, default: 'INR' },
    },
    isSmartScheduled: {
      type: Boolean,
      default: false,
    },
    smartScheduleDetails: {
      originalRequestedTime: Date,
      optimizedTime: Date,
      savingsPercent: Number,
      reason: String,
    },
    rating: {
      score: { type: Number, min: 1, max: 5 },
      review: String,
    },
  },
  { timestamps: true }
);

bookingSchema.index({ user: 1, status: 1 });
bookingSchema.index({ station: 1, scheduledStart: 1, scheduledEnd: 1 });

module.exports = mongoose.model('Booking', bookingSchema);
