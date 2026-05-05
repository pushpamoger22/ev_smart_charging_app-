const mongoose = require('mongoose');

const connectorSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['CCS', 'CHAdeMO', 'Type2', 'Tesla', 'J1772'],
    required: true,
  },
  power: {
    type: Number, // kW
    required: true,
  },
  status: {
    type: String,
    enum: ['available', 'occupied', 'out_of_service', 'reserved'],
    default: 'available',
  },
  currentSession: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Booking',
    default: null,
  },
});

const stationSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Station name is required'],
      trim: true,
    },
    description: {
      type: String,
      trim: true,
    },
    address: {
      street: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      zipCode: { type: String, required: true },
      country: { type: String, default: 'India' },
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: true,
        index: '2dsphere',
      },
    },
    connectors: [connectorSchema],
    amenities: [
      {
        type: String,
        enum: [
          'wifi',
          'restroom',
          'cafe',
          'parking',
          'shopping',
          'restaurant',
          'lounge',
          'valet',
        ],
      },
    ],
    operatingHours: {
      open: { type: String, default: '00:00' },
      close: { type: String, default: '23:59' },
      is24Hours: { type: Boolean, default: true },
    },
    pricing: {
      perKwh: { type: Number, required: true }, // price per kWh
      perMinute: { type: Number, default: 0 },
      currency: { type: String, default: 'INR' },
    },
    energySource: {
      type: String,
      enum: ['grid', 'solar', 'wind', 'hybrid'],
      default: 'grid',
    },
    currentLoad: {
      type: Number, // percentage of total capacity in use
      default: 0,
    },
    maxCapacity: {
      type: Number, // total kW capacity
      required: true,
    },
    rating: {
      average: { type: Number, default: 0 },
      count: { type: Number, default: 0 },
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    images: [String],
  },
  { timestamps: true }
);

// Index for geospatial queries
stationSchema.index({ location: '2dsphere' });

// Virtual: available connectors count
stationSchema.virtual('availableConnectors').get(function () {
  return this.connectors ? this.connectors.filter((c) => c.status === 'available').length : 0;
});

// Virtual: total connectors count
stationSchema.virtual('totalConnectors').get(function () {
  return this.connectors ? this.connectors.length : 0;
});

stationSchema.set('toJSON', { virtuals: true });
stationSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Station', stationSchema);
