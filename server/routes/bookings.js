const express = require('express');
const router = express.Router();
const Booking = require('../models/Booking');
const Station = require('../models/Station');
const { protect } = require('../middleware/auth');
const { validateBooking } = require('../middleware/validators');

// POST /api/bookings - Create a booking
router.post('/', protect, validateBooking, async (req, res) => {
  try {
    const {
      stationId,
      connectorIndex,
      scheduledStart,
      scheduledEnd,
      vehicleInfo,
      isSmartScheduled,
      smartScheduleDetails,
    } = req.body;

    const station = await Station.findById(stationId);
    if (!station) {
      return res
        .status(404)
        .json({ success: false, message: 'Station not found' });
    }

    if (connectorIndex >= station.connectors.length) {
      return res
        .status(400)
        .json({ success: false, message: 'Invalid connector index' });
    }

    // Check for conflicts
    const conflict = await Booking.findOne({
      station: stationId,
      connectorIndex,
      status: { $in: ['scheduled', 'active'] },
      $or: [
        {
          scheduledStart: { $lt: new Date(scheduledEnd) },
          scheduledEnd: { $gt: new Date(scheduledStart) },
        },
      ],
    });

    if (conflict) {
      return res
        .status(409)
        .json({ success: false, message: 'Time slot is already booked' });
    }

    // Calculate estimated cost
    const durationHours =
      (new Date(scheduledEnd) - new Date(scheduledStart)) / (1000 * 60 * 60);
    const connector = station.connectors[connectorIndex];
    const energyEstimate = connector.power * durationHours * 0.9;
    const energyCost = energyEstimate * station.pricing.perKwh;
    const timeCost = durationHours * 60 * station.pricing.perMinute;

    const booking = await Booking.create({
      user: req.user._id,
      station: stationId,
      connectorIndex,
      scheduledStart,
      scheduledEnd,
      vehicleInfo: vehicleInfo || req.user.vehicle,
      cost: {
        energyCost: Math.round(energyCost * 100) / 100,
        timeCost: Math.round(timeCost * 100) / 100,
        totalCost: Math.round((energyCost + timeCost) * 100) / 100,
        currency: station.pricing.currency,
      },
      isSmartScheduled: isSmartScheduled || false,
      smartScheduleDetails: smartScheduleDetails || null,
    });

    // Update connector status
    station.connectors[connectorIndex].status = 'reserved';
    station.connectors[connectorIndex].currentSession = booking._id;
    await station.save();

    // Emit real-time update
    const io = req.app.get('io');
    if (io) {
      io.to(`station-${stationId}`).emit('station-update', {
        stationId,
        connectors: station.connectors,
        availableConnectors: station.connectors.filter(
          (c) => c.status === 'available'
        ).length,
      });
    }

    const populatedBooking = await Booking.findById(booking._id)
      .populate('station', 'name address connectors pricing')
      .populate('user', 'name email');

    res.status(201).json({ success: true, booking: populatedBooking });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/bookings - Get user's bookings
router.get('/', protect, async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    let query = { user: req.user._id };

    if (status) {
      query.status = status;
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const bookings = await Booking.find(query)
      .populate('station', 'name address connectors pricing location')
      .sort({ scheduledStart: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Booking.countDocuments(query);

    res.json({
      success: true,
      count: bookings.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      bookings,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/bookings/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('station')
      .populate('user', 'name email phone');

    if (!booking) {
      return res
        .status(404)
        .json({ success: false, message: 'Booking not found' });
    }

    if (booking.user._id.toString() !== req.user._id.toString()) {
      return res
        .status(403)
        .json({ success: false, message: 'Not authorized' });
    }

    res.json({ success: true, booking });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// PUT /api/bookings/:id/cancel
router.put('/:id/cancel', protect, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res
        .status(404)
        .json({ success: false, message: 'Booking not found' });
    }

    if (booking.user.toString() !== req.user._id.toString()) {
      return res
        .status(403)
        .json({ success: false, message: 'Not authorized' });
    }

    if (booking.status === 'completed' || booking.status === 'cancelled') {
      return res
        .status(400)
        .json({ success: false, message: 'Cannot cancel this booking' });
    }

    booking.status = 'cancelled';
    await booking.save();

    // Free up the connector
    const station = await Station.findById(booking.station);
    if (station && station.connectors[booking.connectorIndex]) {
      station.connectors[booking.connectorIndex].status = 'available';
      station.connectors[booking.connectorIndex].currentSession = null;
      await station.save();

      const io = req.app.get('io');
      if (io) {
        io.to(`station-${station._id}`).emit('station-update', {
          stationId: station._id,
          connectors: station.connectors,
          availableConnectors: station.connectors.filter(
            (c) => c.status === 'available'
          ).length,
        });
      }
    }

    res.json({ success: true, booking });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// PUT /api/bookings/:id/start
router.put('/:id/start', protect, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res
        .status(404)
        .json({ success: false, message: 'Booking not found' });
    }

    if (booking.user.toString() !== req.user._id.toString()) {
      return res
        .status(403)
        .json({ success: false, message: 'Not authorized' });
    }

    if (booking.status !== 'scheduled') {
      return res
        .status(400)
        .json({ success: false, message: 'Booking cannot be started' });
    }

    booking.status = 'active';
    booking.actualStart = new Date();
    await booking.save();

    const station = await Station.findById(booking.station);
    if (station) {
      station.connectors[booking.connectorIndex].status = 'occupied';
      await station.save();
    }

    res.json({ success: true, booking });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// PUT /api/bookings/:id/complete
router.put('/:id/complete', protect, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res
        .status(404)
        .json({ success: false, message: 'Booking not found' });
    }

    if (booking.user.toString() !== req.user._id.toString()) {
      return res
        .status(403)
        .json({ success: false, message: 'Not authorized' });
    }

    if (booking.status !== 'active') {
      return res
        .status(400)
        .json({ success: false, message: 'Booking is not active' });
    }

    booking.status = 'completed';
    booking.actualEnd = new Date();

    // Calculate actual charging details from session duration
    const station = await Station.findById(booking.station);
    const startTime = booking.actualStart || booking.scheduledStart;
    const endTime = booking.actualEnd;
    const durationHours = (endTime - startTime) / (1000 * 60 * 60);

    if (req.body.chargingDetails) {
      booking.chargingDetails = req.body.chargingDetails;
    } else if (station && station.connectors[booking.connectorIndex]) {
      const connector = station.connectors[booking.connectorIndex];
      const efficiency = 0.9;
      const energyDelivered = Math.round(connector.power * durationHours * efficiency * 100) / 100;
      booking.chargingDetails = {
        energyDelivered,
        maxPower: connector.power,
        averagePower: Math.round(connector.power * efficiency * 100) / 100,
        finalCharge: Math.min(100, (booking.vehicleInfo?.initialCharge || 20) +
          (energyDelivered / (booking.vehicleInfo?.batteryCapacity || 40)) * 100),
      };

      // Recalculate actual cost based on real duration
      const energyCost = energyDelivered * (station.pricing?.perKwh || 0);
      const timeCost = durationHours * 60 * (station.pricing?.perMinute || 0);
      booking.cost = {
        energyCost: Math.round(energyCost * 100) / 100,
        timeCost: Math.round(timeCost * 100) / 100,
        totalCost: Math.round((energyCost + timeCost) * 100) / 100,
        currency: station.pricing?.currency || 'INR',
      };
    }

    await booking.save();
    if (station) {
      station.connectors[booking.connectorIndex].status = 'available';
      station.connectors[booking.connectorIndex].currentSession = null;
      await station.save();

      const io = req.app.get('io');
      if (io) {
        io.to(`station-${station._id}`).emit('station-update', {
          stationId: station._id,
          connectors: station.connectors,
          availableConnectors: station.connectors.filter(
            (c) => c.status === 'available'
          ).length,
        });
      }
    }

    res.json({ success: true, booking });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/bookings/:id/rate
router.post('/:id/rate', protect, async (req, res) => {
  try {
    const { score, review } = req.body;
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res
        .status(404)
        .json({ success: false, message: 'Booking not found' });
    }

    if (booking.user.toString() !== req.user._id.toString()) {
      return res
        .status(403)
        .json({ success: false, message: 'Not authorized' });
    }

    booking.rating = { score, review };
    await booking.save();

    res.json({ success: true, booking });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
