const express = require('express');
const router = express.Router();
const Station = require('../models/Station');
const { protect, authorize } = require('../middleware/auth');
const { validateStation } = require('../middleware/validators');

// GET /api/stations - Get all stations with filters
router.get('/', async (req, res) => {
  try {
    const {
      lat,
      lng,
      radius = 10,
      connectorType,
      minPower,
      amenities,
      available,
      energySource,
      page = 1,
      limit = 20,
    } = req.query;

    let query = { isActive: true };

    // Geospatial query
    if (lat && lng) {
      query.location = {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(lng), parseFloat(lat)],
          },
          $maxDistance: parseFloat(radius) * 1000, // Convert km to meters
        },
      };
    }

    // Filter by connector type
    if (connectorType) {
      query['connectors.type'] = connectorType;
    }

    // Filter by minimum power
    if (minPower) {
      query['connectors.power'] = { $gte: parseFloat(minPower) };
    }

    // Filter by amenities
    if (amenities) {
      const amenityList = amenities.split(',');
      query.amenities = { $all: amenityList };
    }

    // Filter by energy source
    if (energySource) {
      query.energySource = energySource;
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const stations = await Station.find(query)
      .skip(skip)
      .limit(parseInt(limit))
      .sort({ 'rating.average': -1 });

    // Filter for available stations
    let result = stations;
    if (available === 'true') {
      result = stations.filter(
        (s) => s.connectors.some((c) => c.status === 'available')
      );
    }

    const total = await Station.countDocuments(query);

    res.json({
      success: true,
      count: result.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      stations: result,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/stations/nearby - Find nearby stations
router.get('/nearby', async (req, res) => {
  try {
    const { lat, lng, radius = 5 } = req.query;

    if (!lat || !lng) {
      return res
        .status(400)
        .json({ success: false, message: 'Latitude and longitude are required' });
    }

    const stations = await Station.find({
      isActive: true,
      location: {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(lng), parseFloat(lat)],
          },
          $maxDistance: parseFloat(radius) * 1000,
        },
      },
    }).limit(20);

    // Calculate distance for each station
    const stationsWithDistance = stations.map((station) => {
      const stationObj = station.toObject();
      stationObj.distance = calculateDistance(
        parseFloat(lat),
        parseFloat(lng),
        station.location.coordinates[1],
        station.location.coordinates[0]
      );
      return stationObj;
    });

    res.json({ success: true, stations: stationsWithDistance });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// GET /api/stations/:id
router.get('/:id', async (req, res) => {
  try {
    const station = await Station.findById(req.params.id).populate(
      'owner',
      'name email'
    );
    if (!station) {
      return res
        .status(404)
        .json({ success: false, message: 'Station not found' });
    }
    res.json({ success: true, station });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/stations
router.post('/', protect, authorize('admin', 'station_owner'), validateStation, async (req, res) => {
  try {
    req.body.owner = req.user._id;
    const station = await Station.create(req.body);
    res.status(201).json({ success: true, station });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// PUT /api/stations/:id
router.put('/:id', protect, authorize('admin', 'station_owner'), async (req, res) => {
  try {
    const station = await Station.findById(req.params.id);
    if (!station) {
      return res
        .status(404)
        .json({ success: false, message: 'Station not found' });
    }

    if (
      station.owner.toString() !== req.user._id.toString() &&
      req.user.role !== 'admin'
    ) {
      return res
        .status(403)
        .json({ success: false, message: 'Not authorized' });
    }

    const updated = await Station.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    res.json({ success: true, station: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// POST /api/stations/:id/rate
router.post('/:id/rate', protect, async (req, res) => {
  try {
    const { score } = req.body;
    if (!score || score < 1 || score > 5) {
      return res
        .status(400)
        .json({ success: false, message: 'Rating must be between 1 and 5' });
    }

    const station = await Station.findById(req.params.id);
    if (!station) {
      return res
        .status(404)
        .json({ success: false, message: 'Station not found' });
    }

    const newCount = station.rating.count + 1;
    const newAverage =
      (station.rating.average * station.rating.count + score) / newCount;

    station.rating.average = Math.round(newAverage * 10) / 10;
    station.rating.count = newCount;
    await station.save();

    res.json({ success: true, rating: station.rating });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Haversine formula for distance calculation
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in km
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

function toRad(deg) {
  return deg * (Math.PI / 180);
}

module.exports = router;
