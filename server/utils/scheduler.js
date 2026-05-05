const Booking = require('../models/Booking');
const Station = require('../models/Station');
const EnergyPrice = require('../models/EnergyPrice');
const cron = require('node-cron');

/**
 * Smart Charging Scheduling Algorithm
 *
 * This algorithm optimizes charging schedules based on:
 * 1. Grid demand levels (avoid peak hours)
 * 2. Energy pricing (charge during cheaper periods)
 * 3. Station capacity (distribute load across stations)
 * 4. User preferences (desired charge level, time constraints)
 * 5. Battery health (optimal charging curves)
 */

// Demand levels by hour (0-23) - default pattern
const DEFAULT_DEMAND = {
  0: 'low', 1: 'low', 2: 'low', 3: 'low', 4: 'low', 5: 'low',
  6: 'medium', 7: 'medium', 8: 'high', 9: 'peak', 10: 'peak',
  11: 'high', 12: 'high', 13: 'medium', 14: 'medium', 15: 'medium',
  16: 'high', 17: 'peak', 18: 'peak', 19: 'high', 20: 'high',
  21: 'medium', 22: 'medium', 23: 'low',
};

// Price multipliers by demand level
const PRICE_MULTIPLIER = {
  low: 0.6,
  medium: 0.85,
  high: 1.2,
  peak: 1.5,
};

// Scoring weights
const WEIGHTS = {
  price: 0.35,
  demand: 0.25,
  stationLoad: 0.2,
  convenience: 0.2,
};

/**
 * Calculate the optimal charging schedule for a user request
 */
async function calculateOptimalSchedule(params) {
  const {
    stationId,
    userId,
    batteryCapacity,
    currentCharge,
    targetCharge,
    preferredStart,
    deadline,
    connectorPower,
  } = params;

  // Calculate charging needs
  const chargeNeeded = ((targetCharge - currentCharge) / 100) * batteryCapacity;
  const chargingTimeHours = chargeNeeded / (connectorPower * 0.9); // 90% efficiency
  const chargingTimeMs = chargingTimeHours * 60 * 60 * 1000;

  const preferredStartDate = new Date(preferredStart);
  const deadlineDate = new Date(deadline);

  // Generate candidate time slots
  const candidates = generateTimeSlots(
    preferredStartDate,
    deadlineDate,
    chargingTimeMs
  );

  // Score each candidate
  const scoredSlots = await Promise.all(
    candidates.map(async (slot) => {
      const score = await scoreTimeSlot(slot, stationId, preferredStartDate);
      return { ...slot, score };
    })
  );

  // Sort by score (highest = best)
  scoredSlots.sort((a, b) => b.score.total - a.score.total);

  // Check availability for top candidates
  for (const slot of scoredSlots) {
    const isAvailable = await checkSlotAvailability(
      stationId,
      slot.start,
      slot.end
    );
    if (isAvailable) {
      const savings = calculateSavings(
        slot,
        scoredSlots[0],
        chargeNeeded,
        stationId
      );
      return {
        recommendedStart: slot.start,
        recommendedEnd: slot.end,
        score: slot.score,
        estimatedCost: slot.score.estimatedCost,
        savings,
        demandLevel: getDemandLevel(slot.start.getHours()),
        chargingDuration: chargingTimeHours,
        energyNeeded: chargeNeeded,
        isOptimized: slot.start.getTime() !== preferredStartDate.getTime(),
        reason: generateRecommendationReason(slot),
      };
    }
  }

  return null;
}

/**
 * Generate candidate time slots between preferred start and deadline
 */
function generateTimeSlots(preferredStart, deadline, durationMs) {
  const slots = [];
  const intervalMs = 30 * 60 * 1000; // 30-minute intervals
  let current = new Date(preferredStart);

  while (current.getTime() + durationMs <= deadline.getTime()) {
    slots.push({
      start: new Date(current),
      end: new Date(current.getTime() + durationMs),
    });
    current = new Date(current.getTime() + intervalMs);
  }

  // Always include the preferred start time
  if (slots.length === 0 || slots[0].start.getTime() !== preferredStart.getTime()) {
    slots.unshift({
      start: new Date(preferredStart),
      end: new Date(preferredStart.getTime() + durationMs),
    });
  }

  return slots;
}

/**
 * Score a time slot based on multiple factors
 */
async function scoreTimeSlot(slot, stationId, preferredStart) {
  const hour = slot.start.getHours();
  const dayOfWeek = slot.start.getDay();

  // 1. Price Score (lower price = higher score)
  let energyPrice = await EnergyPrice.findOne({ hour, dayOfWeek });
  if (!energyPrice) {
    const demandLevel = getDemandLevel(hour);
    energyPrice = { pricePerKwh: 8 * PRICE_MULTIPLIER[demandLevel], demandLevel };
  }
  const priceScore = 1 - (energyPrice.pricePerKwh / 15); // Normalize to 0-1

  // 2. Demand Score (lower demand = higher score)
  const demandLevel = energyPrice.demandLevel || getDemandLevel(hour);
  const demandScoreMap = { low: 1.0, medium: 0.7, high: 0.4, peak: 0.1 };
  const demandScore = demandScoreMap[demandLevel] || 0.5;

  // 3. Station Load Score
  const station = await Station.findById(stationId);
  const loadScore = station ? 1 - (station.currentLoad / 100) : 0.5;

  // 4. Convenience Score (closer to preferred time = higher score)
  const timeDiff = Math.abs(slot.start - preferredStart);
  const maxDiff = 12 * 60 * 60 * 1000; // 12 hours max difference
  const convenienceScore = Math.max(0, 1 - timeDiff / maxDiff);

  const total =
    WEIGHTS.price * priceScore +
    WEIGHTS.demand * demandScore +
    WEIGHTS.stationLoad * loadScore +
    WEIGHTS.convenience * convenienceScore;

  return {
    total: Math.round(total * 100) / 100,
    priceScore: Math.round(priceScore * 100) / 100,
    demandScore: Math.round(demandScore * 100) / 100,
    loadScore: Math.round(loadScore * 100) / 100,
    convenienceScore: Math.round(convenienceScore * 100) / 100,
    estimatedCost: Math.round(energyPrice.pricePerKwh * 10) / 10,
    demandLevel,
  };
}

/**
 * Check if a time slot is available at the station
 */
async function checkSlotAvailability(stationId, start, end) {
  const conflicting = await Booking.countDocuments({
    station: stationId,
    status: { $in: ['scheduled', 'active'] },
    $or: [
      { scheduledStart: { $lt: end }, scheduledEnd: { $gt: start } },
    ],
  });

  const station = await Station.findById(stationId);
  if (!station) return false;

  const availableConnectors = station.connectors.filter(
    (c) => c.status === 'available'
  ).length;

  return conflicting < availableConnectors;
}

/**
 * Calculate cost savings from optimized scheduling
 */
function calculateSavings(optimizedSlot, originalSlot, energyNeeded) {
  const originalCost = originalSlot.score.estimatedCost * energyNeeded;
  const optimizedCost = optimizedSlot.score.estimatedCost * energyNeeded;
  const savingsAmount = Math.max(0, originalCost - optimizedCost);
  const savingsPercent =
    originalCost > 0 ? (savingsAmount / originalCost) * 100 : 0;

  return {
    amount: Math.round(savingsAmount * 100) / 100,
    percent: Math.round(savingsPercent * 10) / 10,
    originalCost: Math.round(originalCost * 100) / 100,
    optimizedCost: Math.round(optimizedCost * 100) / 100,
  };
}

/**
 * Get demand level for a given hour
 */
function getDemandLevel(hour) {
  return DEFAULT_DEMAND[hour] || 'medium';
}

/**
 * Generate human-readable recommendation reason
 */
function generateRecommendationReason(slot) {
  const { demandLevel } = slot.score;
  const hour = slot.start.getHours();

  if (demandLevel === 'low') {
    return 'Off-peak hours - lowest energy rates and minimal grid load';
  } else if (demandLevel === 'medium') {
    return 'Moderate demand period - reasonable rates with good availability';
  } else if (demandLevel === 'high') {
    return 'High demand period - consider shifting to off-peak for savings';
  } else {
    return 'Peak demand period - highest rates, schedule during off-peak if possible';
  }
}

/**
 * Get demand forecast for the next 24 hours
 */
async function getDemandForecast() {
  const now = new Date();
  const forecast = [];

  for (let i = 0; i < 24; i++) {
    const forecastTime = new Date(now.getTime() + i * 60 * 60 * 1000);
    const hour = forecastTime.getHours();
    const dayOfWeek = forecastTime.getDay();

    let energyPrice = await EnergyPrice.findOne({ hour, dayOfWeek });
    const demandLevel = getDemandLevel(hour);

    if (!energyPrice) {
      energyPrice = {
        pricePerKwh: 8 * PRICE_MULTIPLIER[demandLevel],
        demandLevel,
        gridLoad: getEstimatedGridLoad(demandLevel),
      };
    }

    forecast.push({
      time: forecastTime,
      hour,
      demandLevel,
      pricePerKwh: Math.round(energyPrice.pricePerKwh * 100) / 100,
      gridLoad: energyPrice.gridLoad || getEstimatedGridLoad(demandLevel),
      recommended: demandLevel === 'low' || demandLevel === 'medium',
    });
  }

  return forecast;
}

function getEstimatedGridLoad(demandLevel) {
  const loadMap = { low: 25, medium: 50, high: 75, peak: 95 };
  return loadMap[demandLevel] || 50;
}

/**
 * Initialize the background scheduler for auto-optimization
 */
function initScheduler(io) {
  // Run every 5 minutes - update station loads and check bookings
  cron.schedule('*/5 * * * *', async () => {
    try {
      // Update active booking statuses
      const now = new Date();
      
      // Start scheduled bookings that are due
      await Booking.updateMany(
        {
          status: 'scheduled',
          scheduledStart: { $lte: now },
        },
        { $set: { status: 'active', actualStart: now } }
      );

      // Complete active bookings that are past their end time
      await Booking.updateMany(
        {
          status: 'active',
          scheduledEnd: { $lte: now },
        },
        { $set: { status: 'completed', actualEnd: now } }
      );

      // Update station loads
      const stations = await Station.find({ isActive: true });
      for (const station of stations) {
        const activeBookings = await Booking.countDocuments({
          station: station._id,
          status: 'active',
        });
        const totalConnectors = station.connectors.length;
        const load =
          totalConnectors > 0
            ? Math.round((activeBookings / totalConnectors) * 100)
            : 0;

        station.currentLoad = load;

        // Update connector statuses
        station.connectors.forEach((connector, index) => {
          // Don't change out_of_service connectors
          if (connector.status !== 'out_of_service') {
            connector.status = 'available';
          }
        });

        await station.save();

        // Emit real-time update
        if (io) {
          io.to(`station-${station._id}`).emit('station-update', {
            stationId: station._id,
            currentLoad: load,
            connectors: station.connectors,
            availableConnectors: station.connectors.filter(
              (c) => c.status === 'available'
            ).length,
          });
        }
      }
    } catch (error) {
      console.error('Scheduler error:', error.message);
    }
  });

  console.log('Smart charging scheduler initialized');
}

module.exports = {
  calculateOptimalSchedule,
  getDemandForecast,
  getDemandLevel,
  initScheduler,
  PRICE_MULTIPLIER,
  checkSlotAvailability,
};
