const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const {
  calculateOptimalSchedule,
  getDemandForecast,
  getDemandLevel,
  PRICE_MULTIPLIER,
} = require('../utils/scheduler');
const Station = require('../models/Station');

// POST /api/scheduling/optimize - Get optimized charging schedule
router.post('/optimize', protect, async (req, res) => {
  try {
    const {
      stationId,
      batteryCapacity,
      currentCharge,
      targetCharge,
      preferredStart,
      deadline,
      connectorIndex,
    } = req.body;

    if (!stationId || !preferredStart || !deadline) {
      return res.status(400).json({
        success: false,
        message: 'Station ID, preferred start, and deadline are required',
      });
    }

    const station = await Station.findById(stationId);
    if (!station) {
      return res
        .status(404)
        .json({ success: false, message: 'Station not found' });
    }

    const connector = station.connectors[connectorIndex || 0];
    if (!connector) {
      return res
        .status(400)
        .json({ success: false, message: 'Invalid connector' });
    }

    const result = await calculateOptimalSchedule({
      stationId,
      userId: req.user._id,
      batteryCapacity: batteryCapacity || 60,
      currentCharge: currentCharge || 20,
      targetCharge: targetCharge || 80,
      preferredStart,
      deadline,
      connectorPower: connector.power,
    });

    if (!result) {
      return res.status(404).json({
        success: false,
        message: 'No available time slots found. Try a different time range.',
      });
    }

    res.json({ success: true, schedule: result });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/scheduling/forecast - Get demand forecast
router.get('/forecast', async (req, res) => {
  try {
    const forecast = await getDemandForecast();
    res.json({ success: true, forecast });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/scheduling/current-demand - Get current demand level
router.get('/current-demand', async (req, res) => {
  try {
    const now = new Date();
    const hour = now.getHours();
    const demandLevel = getDemandLevel(hour);
    const priceMultiplier = PRICE_MULTIPLIER[demandLevel];

    res.json({
      success: true,
      demand: {
        level: demandLevel,
        hour,
        priceMultiplier,
        recommendation:
          demandLevel === 'low' || demandLevel === 'medium'
            ? 'Good time to charge!'
            : 'Consider scheduling for off-peak hours to save costs.',
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/scheduling/pricing - Get pricing info for a station
router.get('/pricing/:stationId', async (req, res) => {
  try {
    const station = await Station.findById(req.params.stationId);
    if (!station) {
      return res
        .status(404)
        .json({ success: false, message: 'Station not found' });
    }

    const now = new Date();
    const hour = now.getHours();
    const demandLevel = getDemandLevel(hour);
    const multiplier = PRICE_MULTIPLIER[demandLevel];

    const pricing = {
      basePrice: station.pricing.perKwh,
      currentPrice: Math.round(station.pricing.perKwh * multiplier * 100) / 100,
      demandLevel,
      multiplier,
      currency: station.pricing.currency,
      perMinute: station.pricing.perMinute,
      bestTimeToCharge: findBestChargingTime(),
    };

    res.json({ success: true, pricing });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

function findBestChargingTime() {
  const hours = [];
  for (let i = 0; i < 24; i++) {
    const level = getDemandLevel(i);
    if (level === 'low') {
      hours.push(i);
    }
  }
  if (hours.length > 0) {
    return {
      hours,
      message: `Best rates available from ${hours[0]}:00 to ${hours[hours.length - 1] + 1}:00`,
    };
  }
  return { hours: [], message: 'No off-peak hours found' };
}

module.exports = router;
