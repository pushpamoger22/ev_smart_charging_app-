import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import DemandForecast from '../components/DemandForecast';
import {
  FiZap, FiBattery, FiDollarSign, FiActivity,
  FiCalendar, FiMapPin, FiTrendingDown, FiClock
} from 'react-icons/fi';

export default function Dashboard() {
  const { user } = useAuth();
  const location = useLocation();
  const [stats, setStats] = useState(null);
  const [recentBookings, setRecentBookings] = useState([]);
  const [forecast, setForecast] = useState([]);
  const [demand, setDemand] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, [location.key]);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, recentRes, forecastRes, demandRes] = await Promise.all([
        api.get('/dashboard/stats'),
        api.get('/dashboard/recent'),
        api.get('/scheduling/forecast'),
        api.get('/scheduling/current-demand'),
      ]);
      setStats(statsRes.data.stats);
      setRecentBookings(recentRes.data.bookings);
      setForecast(forecastRes.data.forecast);
      setDemand(demandRes.data.demand);
    } catch (err) {
      console.error('Dashboard fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="loading"><div className="spinner"></div></div>;
  }

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <h1>Welcome, {user?.name?.split(' ')[0]}!</h1>
          <p>Here's your EV charging overview</p>
        </div>
        <Link to="/stations" className="btn btn-primary">
          <FiMapPin /> Find Station
        </Link>
      </div>

      {/* Current Demand Banner */}
      {demand && (
        <div className={`demand-indicator demand-${demand.level}`} style={{ marginBottom: 24 }}>
          <FiActivity size={20} />
          <div>
            <strong>Current Grid Demand: {demand.level.toUpperCase()}</strong>
            <p style={{ fontSize: 13, opacity: 0.8, marginTop: 2 }}>{demand.recommendation}</p>
          </div>
        </div>
      )}

      {/* Stats Grid */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon green">
            <FiCalendar />
          </div>
          <div className="stat-info">
            <h4>Total Bookings</h4>
            <div className="stat-value">{stats?.totalBookings || 0}</div>
            <div className="stat-change positive">
              {stats?.activeBookings || 0} active now
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon blue">
            <FiZap />
          </div>
          <div className="stat-info">
            <h4>Energy Consumed</h4>
            <div className="stat-value">{stats?.totalEnergy || 0} kWh</div>
            <div className="stat-change positive">
              ~{stats?.co2Saved || 0} kg CO₂ saved
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon amber">
            <FiDollarSign />
          </div>
          <div className="stat-info">
            <h4>Total Spent</h4>
            <div className="stat-value">₹{stats?.totalCost || 0}</div>
            <div className="stat-change positive">
              Avg ₹{stats?.averageCostPerSession || 0}/session
            </div>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon purple">
            <FiTrendingDown />
          </div>
          <div className="stat-info">
            <h4>Smart Savings</h4>
            <div className="stat-value">₹{stats?.totalSavings || 0}</div>
            <div className="stat-change positive">
              Via smart scheduling
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="two-column">
        {/* Demand Forecast */}
        <DemandForecast forecast={forecast} />

        {/* Recent Bookings */}
        <div className="card">
          <div className="card-header">
            <h3>Recent Bookings</h3>
            <Link to="/bookings" className="btn btn-sm btn-outline">
              View All
            </Link>
          </div>

          {recentBookings.length === 0 ? (
            <div className="empty-state" style={{ padding: 30 }}>
              <div className="empty-icon">📅</div>
              <h3>No Bookings Yet</h3>
              <p>Find a nearby station and book your first charging session</p>
              <Link to="/stations" className="btn btn-primary btn-sm" style={{ marginTop: 12 }}>
                Find Stations
              </Link>
            </div>
          ) : (
            <div>
              {recentBookings.map((booking) => (
                <div
                  key={booking._id}
                  style={{
                    padding: '14px 0',
                    borderBottom: '1px solid var(--gray-100)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div>
                    <p style={{ fontWeight: 600, fontSize: 14 }}>
                      {booking.station?.name || 'Station'}
                    </p>
                    <p style={{ fontSize: 12, color: 'var(--gray-500)', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <FiClock size={11} />
                      {new Date(booking.scheduledStart).toLocaleDateString()} ·{' '}
                      {new Date(booking.scheduledStart).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span className={`badge badge-${
                      booking.status === 'completed' ? 'success' :
                      booking.status === 'active' ? 'info' :
                      booking.status === 'scheduled' ? 'warning' : 'danger'
                    }`}>
                      {booking.status}
                    </span>
                    {booking.cost?.totalCost > 0 && (
                      <p style={{ fontSize: 13, fontWeight: 600, marginTop: 4 }}>
                        ₹{booking.cost.totalCost}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Vehicle Info */}
      {user?.vehicle?.make && (
        <div className="card" style={{ marginTop: 24 }}>
          <div className="card-header">
            <h3>My Vehicle</h3>
          </div>
          <div className="vehicle-info-card">
            <div className="vehicle-icon">
              <FiBattery color="white" />
            </div>
            <div>
              <h4 style={{ fontSize: 16, fontWeight: 700 }}>
                {user.vehicle.make} {user.vehicle.model}
              </h4>
              <p style={{ fontSize: 13, color: 'var(--gray-500)' }}>
                {user.vehicle.year && `${user.vehicle.year} · `}
                {user.vehicle.batteryCapacity && `${user.vehicle.batteryCapacity} kWh battery`}
              </p>
              {user.vehicle.currentCharge !== undefined && (
                <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ flex: 1, maxWidth: 200, height: 8, background: 'var(--gray-200)', borderRadius: 4, overflow: 'hidden' }}>
                    <div style={{
                      width: `${user.vehicle.currentCharge}%`,
                      height: '100%',
                      background: user.vehicle.currentCharge > 50 ? 'var(--success)' : user.vehicle.currentCharge > 20 ? 'var(--accent)' : 'var(--danger)',
                      borderRadius: 4,
                    }} />
                  </div>
                  <span style={{ fontSize: 13, fontWeight: 600 }}>{user.vehicle.currentCharge}%</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
