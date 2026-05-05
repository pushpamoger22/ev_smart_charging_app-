require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Station = require('../models/Station');
const EnergyPrice = require('../models/EnergyPrice');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/ev_charging_app';

const seedData = async () => {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB for seeding...');

    // Clear existing data
    await User.deleteMany({});
    await Station.deleteMany({});
    await EnergyPrice.deleteMany({});

    // Create admin user
    const admin = await User.create({
      name: 'Admin User',
      email: 'admin@evcharge.com',
      password: 'admin123',
      role: 'admin',
      phone: '+91-9876543210',
    });

    // Create demo user
    const demoUser = await User.create({
      name: 'Demo User',
      email: 'demo@evcharge.com',
      password: 'demo123',
      role: 'user',
      phone: '+91-9876543211',
      vehicle: {
        make: 'Tata',
        model: 'Nexon EV',
        year: 2024,
        batteryCapacity: 40.5,
        currentCharge: 45,
      },
    });

    console.log('Users created');

    // Create charging stations across major Indian cities
    const stations = await Station.create([
      {
        name: 'GreenCharge Hub - Koramangala',
        description: 'Premium charging station with fast charging and lounge facility',
        address: {
          street: '80 Feet Road, Koramangala',
          city: 'Bangalore',
          state: 'Karnataka',
          zipCode: '560034',
          country: 'India',
        },
        location: {
          type: 'Point',
          coordinates: [77.6245, 12.9352],
        },
        connectors: [
          { type: 'CCS', power: 50, status: 'available' },
          { type: 'CCS', power: 50, status: 'available' },
          { type: 'CHAdeMO', power: 50, status: 'available' },
          { type: 'Type2', power: 22, status: 'available' },
          { type: 'Type2', power: 22, status: 'available' },
        ],
        amenities: ['wifi', 'cafe', 'restroom', 'lounge', 'parking'],
        operatingHours: { is24Hours: true },
        pricing: { perKwh: 12, perMinute: 0.5, currency: 'INR' },
        energySource: 'solar',
        maxCapacity: 194,
        rating: { average: 4.5, count: 128 },
        owner: admin._id,
        images: [],
      },
      {
        name: 'ElectroDrive Station - Indiranagar',
        description: 'Conveniently located near metro station with multiple fast chargers',
        address: {
          street: '100 Feet Road, Indiranagar',
          city: 'Bangalore',
          state: 'Karnataka',
          zipCode: '560038',
          country: 'India',
        },
        location: {
          type: 'Point',
          coordinates: [77.6411, 12.9784],
        },
        connectors: [
          { type: 'CCS', power: 150, status: 'available' },
          { type: 'CCS', power: 150, status: 'available' },
          { type: 'CHAdeMO', power: 62, status: 'available' },
          { type: 'Type2', power: 22, status: 'available' },
        ],
        amenities: ['wifi', 'restroom', 'shopping', 'restaurant'],
        operatingHours: { is24Hours: true },
        pricing: { perKwh: 14, perMinute: 0.3, currency: 'INR' },
        energySource: 'hybrid',
        maxCapacity: 384,
        rating: { average: 4.3, count: 95 },
        owner: admin._id,
        images: [],
      },
      {
        name: 'PowerUp Station - Whitefield',
        description: 'Located in IT corridor with dedicated parking for EVs',
        address: {
          street: 'ITPL Main Road, Whitefield',
          city: 'Bangalore',
          state: 'Karnataka',
          zipCode: '560066',
          country: 'India',
        },
        location: {
          type: 'Point',
          coordinates: [77.7480, 12.9698],
        },
        connectors: [
          { type: 'CCS', power: 60, status: 'available' },
          { type: 'Type2', power: 22, status: 'available' },
          { type: 'Type2', power: 22, status: 'available' },
          { type: 'J1772', power: 7.4, status: 'available' },
        ],
        amenities: ['wifi', 'parking', 'cafe', 'restroom'],
        operatingHours: { open: '06:00', close: '23:00', is24Hours: false },
        pricing: { perKwh: 10, perMinute: 0.2, currency: 'INR' },
        energySource: 'grid',
        maxCapacity: 111,
        rating: { average: 4.1, count: 67 },
        owner: admin._id,
        images: [],
      },
      {
        name: 'EcoCharge Plaza - MG Road',
        description: 'City center location with ultrafast charging capability',
        address: {
          street: 'MG Road',
          city: 'Bangalore',
          state: 'Karnataka',
          zipCode: '560001',
          country: 'India',
        },
        location: {
          type: 'Point',
          coordinates: [77.6070, 12.9756],
        },
        connectors: [
          { type: 'CCS', power: 250, status: 'available' },
          { type: 'CCS', power: 250, status: 'available' },
          { type: 'CCS', power: 150, status: 'available' },
          { type: 'CHAdeMO', power: 100, status: 'available' },
          { type: 'Type2', power: 43, status: 'available' },
          { type: 'Type2', power: 22, status: 'available' },
        ],
        amenities: ['wifi', 'lounge', 'restroom', 'cafe', 'valet', 'parking'],
        operatingHours: { is24Hours: true },
        pricing: { perKwh: 16, perMinute: 0.8, currency: 'INR' },
        energySource: 'solar',
        maxCapacity: 715,
        rating: { average: 4.7, count: 203 },
        owner: admin._id,
        images: [],
      },
      {
        name: 'VoltStation - Electronic City',
        description: 'Affordable charging in the tech hub area',
        address: {
          street: 'Electronic City Phase 1',
          city: 'Bangalore',
          state: 'Karnataka',
          zipCode: '560100',
          country: 'India',
        },
        location: {
          type: 'Point',
          coordinates: [77.6600, 12.8456],
        },
        connectors: [
          { type: 'CCS', power: 50, status: 'available' },
          { type: 'CHAdeMO', power: 50, status: 'available' },
          { type: 'Type2', power: 22, status: 'available' },
        ],
        amenities: ['wifi', 'parking', 'restroom'],
        operatingHours: { is24Hours: true },
        pricing: { perKwh: 8, perMinute: 0.1, currency: 'INR' },
        energySource: 'wind',
        maxCapacity: 122,
        rating: { average: 4.0, count: 45 },
        owner: admin._id,
        images: [],
      },
      {
        name: 'ChargePoint Express - HSR Layout',
        description: 'Quick charging solution near residential area',
        address: {
          street: '27th Main, HSR Layout',
          city: 'Bangalore',
          state: 'Karnataka',
          zipCode: '560102',
          country: 'India',
        },
        location: {
          type: 'Point',
          coordinates: [77.6368, 12.9116],
        },
        connectors: [
          { type: 'CCS', power: 100, status: 'available' },
          { type: 'CCS', power: 100, status: 'available' },
          { type: 'Type2', power: 22, status: 'available' },
          { type: 'Type2', power: 22, status: 'available' },
          { type: 'J1772', power: 7.4, status: 'available' },
        ],
        amenities: ['wifi', 'cafe', 'parking', 'restroom', 'shopping'],
        operatingHours: { is24Hours: true },
        pricing: { perKwh: 11, perMinute: 0.4, currency: 'INR' },
        energySource: 'hybrid',
        maxCapacity: 252,
        rating: { average: 4.4, count: 112 },
        owner: admin._id,
        images: [],
      },
      {
        name: 'SmartCharge Hub - Jayanagar',
        description: 'Community charging station with green energy',
        address: {
          street: '4th Block, Jayanagar',
          city: 'Bangalore',
          state: 'Karnataka',
          zipCode: '560041',
          country: 'India',
        },
        location: {
          type: 'Point',
          coordinates: [77.5838, 12.9300],
        },
        connectors: [
          { type: 'CCS', power: 60, status: 'available' },
          { type: 'Type2', power: 22, status: 'available' },
          { type: 'Type2', power: 11, status: 'available' },
        ],
        amenities: ['wifi', 'restroom', 'parking'],
        operatingHours: { open: '05:00', close: '23:59', is24Hours: false },
        pricing: { perKwh: 9, perMinute: 0.2, currency: 'INR' },
        energySource: 'solar',
        maxCapacity: 93,
        rating: { average: 4.2, count: 78 },
        owner: admin._id,
        images: [],
      },
      {
        name: 'TurboCharge Station - Marathahalli',
        description: 'High-speed charging near ORR with food court',
        address: {
          street: 'Outer Ring Road, Marathahalli',
          city: 'Bangalore',
          state: 'Karnataka',
          zipCode: '560037',
          country: 'India',
        },
        location: {
          type: 'Point',
          coordinates: [77.6972, 12.9591],
        },
        connectors: [
          { type: 'CCS', power: 150, status: 'available' },
          { type: 'CCS', power: 100, status: 'available' },
          { type: 'CHAdeMO', power: 62, status: 'available' },
          { type: 'Type2', power: 22, status: 'available' },
          { type: 'Tesla', power: 150, status: 'available' },
        ],
        amenities: ['wifi', 'restaurant', 'parking', 'restroom', 'lounge'],
        operatingHours: { is24Hours: true },
        pricing: { perKwh: 13, perMinute: 0.5, currency: 'INR' },
        energySource: 'hybrid',
        maxCapacity: 484,
        rating: { average: 4.6, count: 156 },
        owner: admin._id,
        images: [],
      },
    ]);

    console.log(`${stations.length} stations created`);

    // Create energy pricing data
    const energyPrices = [];
    for (let day = 0; day < 7; day++) {
      for (let hour = 0; hour < 24; hour++) {
        let demandLevel, pricePerKwh, gridLoad;
        if (hour >= 0 && hour < 6) {
          demandLevel = 'low';
          pricePerKwh = 4.8;
          gridLoad = 20 + Math.random() * 10;
        } else if (hour >= 6 && hour < 8) {
          demandLevel = 'medium';
          pricePerKwh = 6.8;
          gridLoad = 40 + Math.random() * 15;
        } else if (hour >= 8 && hour < 11) {
          demandLevel = hour >= 9 ? 'peak' : 'high';
          pricePerKwh = hour >= 9 ? 12 : 9.6;
          gridLoad = hour >= 9 ? 85 + Math.random() * 10 : 70 + Math.random() * 10;
        } else if (hour >= 11 && hour < 14) {
          demandLevel = 'high';
          pricePerKwh = 9.6;
          gridLoad = 65 + Math.random() * 10;
        } else if (hour >= 14 && hour < 16) {
          demandLevel = 'medium';
          pricePerKwh = 6.8;
          gridLoad = 45 + Math.random() * 15;
        } else if (hour >= 16 && hour < 20) {
          demandLevel = hour >= 17 && hour <= 18 ? 'peak' : 'high';
          pricePerKwh = hour >= 17 && hour <= 18 ? 12 : 9.6;
          gridLoad = hour >= 17 && hour <= 18 ? 90 + Math.random() * 8 : 72 + Math.random() * 10;
        } else if (hour >= 20 && hour < 22) {
          demandLevel = 'medium';
          pricePerKwh = 6.8;
          gridLoad = 50 + Math.random() * 10;
        } else {
          demandLevel = 'low';
          pricePerKwh = 4.8;
          gridLoad = 25 + Math.random() * 10;
        }

        // Weekend adjustment
        if (day === 0 || day === 6) {
          pricePerKwh *= 0.9;
          gridLoad *= 0.85;
        }

        energyPrices.push({
          hour,
          dayOfWeek: day,
          pricePerKwh: Math.round(pricePerKwh * 100) / 100,
          demandLevel,
          gridLoad: Math.round(gridLoad),
        });
      }
    }

    await EnergyPrice.insertMany(energyPrices);
    console.log(`${energyPrices.length} energy price records created`);

    console.log('\n--- Seed Data Summary ---');
    console.log('Admin: admin@evcharge.com / admin123');
    console.log('Demo User: demo@evcharge.com / demo123');
    console.log(`Stations: ${stations.length}`);
    console.log('Energy Prices: 168 records (24 hours x 7 days)');
    console.log('--- Seeding Complete ---\n');

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('Seeding error:', error);
    await mongoose.connection.close();
    process.exit(1);
  }
};

seedData();
