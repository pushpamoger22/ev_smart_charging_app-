const express = require('express');
const router = express.Router();
const Booking = require('../models/Booking');
const Station = require('../models/Station');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

// GET /api/dashboard/stats - Get user dashboard stats
router.get('/stats', protect, async (req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    const userId = req.user._id;

    const [totalBookings, activeBookings, completedBookings, bookings] =
      await Promise.all([
        Booking.countDocuments({ user: userId }),
        Booking.countDocuments({ user: userId, status: 'active' }),
        Booking.countDocuments({ user: userId, status: 'completed' }),
        Booking.find({ user: userId, status: 'completed' }),
      ]);

    // Calculate total energy and cost
    let totalEnergy = 0;
    let totalCost = 0;
    let totalSavings = 0;

    bookings.forEach((booking) => {
      totalEnergy += booking.chargingDetails?.energyDelivered || 0;
      totalCost += booking.cost?.totalCost || 0;
      if (booking.isSmartScheduled && booking.smartScheduleDetails?.savingsPercent) {
        totalSavings += booking.cost.totalCost * (booking.smartScheduleDetails.savingsPercent / 100);
      }
    });

    // CO2 saved (avg 0.5 kg CO2 per kWh compared to gasoline equivalent)
    const co2Saved = Math.round(totalEnergy * 0.5 * 100) / 100;

    res.json({
      success: true,
      stats: {
        totalBookings,
        activeBookings,
        completedBookings,
        totalEnergy: Math.round(totalEnergy * 100) / 100,
        totalCost: Math.round(totalCost * 100) / 100,
        totalSavings: Math.round(totalSavings * 100) / 100,
        co2Saved,
        averageCostPerSession:
          completedBookings > 0
            ? Math.round((totalCost / completedBookings) * 100) / 100
            : 0,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/dashboard/recent - Get recent activity
router.get('/recent', protect, async (req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    const recentBookings = await Booking.find({ user: req.user._id })
      .populate('station', 'name address')
      .sort({ createdAt: -1 })
      .limit(5);

    res.json({ success: true, bookings: recentBookings });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/dashboard/charging-history - Get charging history chart data
router.get('/charging-history', protect, async (req, res) => {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const history = await Booking.aggregate([
      {
        $match: {
          user: req.user._id,
          status: 'completed',
          createdAt: { $gte: thirtyDaysAgo },
        },
      },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
          },
          totalEnergy: { $sum: '$chargingDetails.energyDelivered' },
          totalCost: { $sum: '$cost.totalCost' },
          sessions: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    res.json({ success: true, history });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/dashboard/overview - Admin overview
router.get('/overview', protect, async (req, res) => {
  try {
    const [totalStations, totalUsers, totalBookings, activeNow] =
      await Promise.all([
        Station.countDocuments({ isActive: true }),
        User.countDocuments(),
        Booking.countDocuments(),
        Booking.countDocuments({ status: 'active' }),
      ]);

    res.json({
      success: true,
      overview: {
        totalStations,
        totalUsers,
        totalBookings,
        activeNow,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
