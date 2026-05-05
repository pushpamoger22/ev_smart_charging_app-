# EV Smart Charging Application

A full-stack web application for locating EV charging stations, booking charging sessions, and optimizing charging schedules to reduce costs and peak grid load.

## Tech Stack

- **Frontend:** React 18, React Router, Leaflet Maps, Recharts, Socket.IO Client
- **Backend:** Node.js, Express, Socket.IO
- **Database:** MongoDB with Mongoose ODM
- **Auth:** JWT (JSON Web Tokens) + bcryptjs

## Features

- **Charging Station Locator** — Find nearby stations on an interactive map with real-time availability
- **Smart Charging Scheduler** — AI-powered scheduling that optimizes for price, demand, station load, and convenience
- **Booking Management** — Book, start, complete, and cancel charging sessions
- **Real-time Updates** — Live station availability via WebSockets
- **Dashboard** — Stats, charging history, demand forecast, and CO₂ savings
- **Admin Panel** — Add new charging stations (admin/station_owner roles)

## Prerequisites

- [Node.js](https://nodejs.org/) v16 or higher
- [MongoDB](https://www.mongodb.com/try/download/community) running locally on port 27017
- npm (comes with Node.js)

## Project Structure

```
EVBookings/
├── server/
│   ├── models/          # Mongoose schemas (User, Station, Booking, EnergyPrice)
│   ├── routes/          # Express routes (auth, stations, bookings, scheduling, dashboard)
│   ├── middleware/       # Auth & validation middleware
│   ├── utils/           # Smart charging scheduler (cron jobs)
│   ├── seed/            # Database seed data
│   └── server.js        # Express app entry point
├── client/
│   ├── src/
│   │   ├── pages/       # React page components
│   │   ├── components/  # Reusable UI components
│   │   ├── context/     # Auth context (React Context API)
│   │   └── services/    # API client & socket helpers
│   └── package.json
├── .env                 # Environment variables
└── package.json         # Root package with scripts
```

## Setup & Installation

### 1. Clone / Navigate to the project

```bash
cd EVBookings
```

### 2. Install dependencies

```bash
# Install backend dependencies
npm install

# Install frontend dependencies
cd client
npm install
cd ..
```

### 3. Configure environment variables

Create a `.env` file in the project root (one is already included):

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/ev_charging_app
JWT_SECRET=ev_charging_secret_key_2024_secure
JWT_EXPIRE=7d
```

### 4. Start MongoDB

Make sure MongoDB is running locally on port 27017.

### 5. Seed the database

```bash
npm run seed
```

This creates:
- **Admin user:** `admin@evcharge.com` / `admin123`
- **Demo user:** `demo@evcharge.com` / `demo123`
- 8 charging stations in Bangalore
- 168 energy price records (24 hours × 7 days)

### 6. Run the application

```bash
npm run dev
```

This starts both servers concurrently:
- **Backend:** http://localhost:5000
- **Frontend:** http://localhost:3000

## Available Scripts

| Script | Command | Description |
|--------|---------|-------------|
| `npm run dev` | `concurrently server + client` | Start both servers for development |
| `npm run server` | `nodemon server/server.js` | Start backend only (with auto-reload) |
| `npm run client` | `cd client && npm start` | Start frontend only |
| `npm run seed` | `node server/seed/seedData.js` | Seed database with demo data |

## API Endpoints

### Auth
- `POST /api/auth/register` — Register new user
- `POST /api/auth/login` — Login
- `GET /api/auth/me` — Get current user
- `PUT /api/auth/profile` — Update profile
- `PUT /api/auth/favorites/:stationId` — Toggle favorite station

### Stations
- `GET /api/stations` — List all stations
- `GET /api/stations/nearby` — Find nearby stations (with lat/lng/radius)
- `GET /api/stations/:id` — Station details
- `POST /api/stations` — Create station (admin only)
- `PUT /api/stations/:id/rate` — Rate a station

### Bookings
- `POST /api/bookings` — Create booking
- `GET /api/bookings` — List user's bookings (with status filter)
- `GET /api/bookings/:id` — Booking details
- `PUT /api/bookings/:id/start` — Start charging session
- `PUT /api/bookings/:id/complete` — Complete charging session
- `PUT /api/bookings/:id/cancel` — Cancel booking

### Smart Scheduling
- `POST /api/scheduling/optimize` — Get optimized charging schedule
- `GET /api/scheduling/forecast` — 24-hour demand forecast
- `GET /api/scheduling/current-demand` — Current grid demand level
- `GET /api/scheduling/pricing/:stationId` — Station pricing info

### Dashboard
- `GET /api/dashboard/stats` — User charging stats
- `GET /api/dashboard/recent` — Recent bookings
- `GET /api/dashboard/charging-history` — 30-day charging history
- `GET /api/dashboard/overview` — Admin overview stats

## Demo Accounts

| Role | Email | Password |
|------|-------|----------|
| Admin | admin@evcharge.com | admin123 |
| User | demo@evcharge.com | demo123 |

Admin users can access the **Add Station** page from the sidebar to create new charging stations.
