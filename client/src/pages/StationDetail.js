import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { connectSocket, joinStation, leaveStation, onStationUpdate, offStationUpdate } from '../services/socket';
import BookingModal from '../components/BookingModal';
import StationMap from '../components/StationMap';
import { toast } from 'react-toastify';
import {
  FiArrowLeft, FiStar, FiZap, FiClock, FiMapPin,
  FiHeart, FiWifi, FiCoffee, FiSun, FiWind, FiBattery,
  FiDollarSign
} from 'react-icons/fi';

const amenityLabels = {
  wifi: { icon: <FiWifi />, label: 'Free WiFi' },
  cafe: { icon: <FiCoffee />, label: 'Café' },
  restroom: { icon: '🚻', label: 'Restroom' },
  parking: { icon: '🅿️', label: 'Parking' },
  shopping: { icon: '🛒', label: 'Shopping' },
  restaurant: { icon: '🍽️', label: 'Restaurant' },
  lounge: { icon: '🛋️', label: 'Lounge' },
  valet: { icon: '🚗', label: 'Valet' },
};

export default function StationDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, toggleFavorite } = useAuth();
  const [station, setStation] = useState(null);
  const [pricing, setPricing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showBooking, setShowBooking] = useState(false);
  const isFavorite = user?.favoriteStations?.some(
    (s) => (typeof s === 'string' ? s : s._id) === id
  );

  useEffect(() => {
    fetchStation();
    fetchPricing();

    // Real-time updates
    connectSocket();
    joinStation(id);

    const handleUpdate = (data) => {
      if (data.stationId === id) {
        setStation((prev) => prev ? { ...prev, connectors: data.connectors, currentLoad: data.currentLoad } : prev);
      }
    };

    onStationUpdate(handleUpdate);

    return () => {
      leaveStation(id);
      offStationUpdate(handleUpdate);
    };
  }, [id]);

  const fetchStation = async () => {
    try {
      const res = await api.get(`/stations/${id}`);
      setStation(res.data.station);
    } catch (err) {
      toast.error('Station not found');
      navigate('/stations');
    } finally {
      setLoading(false);
    }
  };

  const fetchPricing = async () => {
    try {
      const res = await api.get(`/scheduling/pricing/${id}`);
      setPricing(res.data.pricing);
    } catch (err) {
      console.error('Pricing fetch error');
    }
  };

  if (loading) {
    return <div className="loading"><div className="spinner"></div></div>;
  }

  if (!station) return null;

  const availableCount = station.connectors?.filter((c) => c.status === 'available').length || 0;
  const totalCount = station.connectors?.length || 0;

  return (
    <div className="fade-in">
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
        <button className="btn btn-outline btn-sm" onClick={() => navigate('/stations')}>
          <FiArrowLeft /> Back
        </button>
      </div>

      {/* Station Hero */}
      <div className="card" style={{ marginBottom: 24, padding: 28 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
              <h1 style={{ fontSize: 24, fontWeight: 700 }}>{station.name}</h1>
              <span className={`energy-tag ${station.energySource}`}>
                {station.energySource === 'solar' && <FiSun />}
                {station.energySource === 'wind' && <FiWind />}
                {station.energySource === 'hybrid' && <FiZap />}
                {station.energySource === 'grid' && <FiBattery />}
                {station.energySource}
              </span>
            </div>
            <p style={{ color: 'var(--gray-500)', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
              <FiMapPin size={14} />
              {station.address?.street}, {station.address?.city}, {station.address?.state} - {station.address?.zipCode}
            </p>
            {station.description && (
              <p style={{ color: 'var(--gray-600)', fontSize: 14 }}>{station.description}</p>
            )}
          </div>

          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <div style={{ textAlign: 'center', padding: '8px 16px', background: 'var(--gray-50)', borderRadius: 'var(--radius)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--accent)' }}>
                <FiStar />
                <span style={{ fontSize: 22, fontWeight: 700 }}>{station.rating?.average?.toFixed(1)}</span>
              </div>
              <span style={{ fontSize: 11, color: 'var(--gray-500)' }}>{station.rating?.count} reviews</span>
            </div>
            <button
              className={`btn ${isFavorite ? 'btn-danger' : 'btn-outline'} btn-sm`}
              onClick={() => toggleFavorite(id)}
            >
              <FiHeart /> {isFavorite ? 'Saved' : 'Save'}
            </button>
          </div>
        </div>
      </div>

      <div className="two-column">
        {/* Left Column */}
        <div>
          {/* Connectors */}
          <div className="card" style={{ marginBottom: 24 }}>
            <div className="card-header">
              <h3><FiZap size={16} /> Connectors ({availableCount}/{totalCount} available)</h3>
            </div>
            <div className="table-container">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Type</th>
                    <th>Power</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {station.connectors?.map((conn, i) => (
                    <tr key={i}>
                      <td>{i + 1}</td>
                      <td><strong>{conn.type}</strong></td>
                      <td>{conn.power} kW</td>
                      <td>
                        <span className={`badge badge-${
                          conn.status === 'available' ? 'success' :
                          conn.status === 'occupied' ? 'danger' :
                          conn.status === 'reserved' ? 'warning' : 'neutral'
                        }`}>
                          {conn.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Amenities */}
          <div className="card" style={{ marginBottom: 24 }}>
            <div className="card-header">
              <h3>Amenities</h3>
            </div>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              {station.amenities?.map((amenity, i) => (
                <div key={i} style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  padding: '10px 16px', background: 'var(--gray-50)',
                  borderRadius: 'var(--radius)', fontSize: 13
                }}>
                  <span style={{ fontSize: 18 }}>{amenityLabels[amenity]?.icon || amenity}</span>
                  {amenityLabels[amenity]?.label || amenity}
                </div>
              ))}
            </div>
          </div>

          {/* Map */}
          <StationMap stations={[station]} center={[station.location.coordinates[1], station.location.coordinates[0]]} />
        </div>

        {/* Right Column */}
        <div>
          {/* Book CTA */}
          <div className="card" style={{ marginBottom: 24, textAlign: 'center', padding: 28 }}>
            <h3 style={{ marginBottom: 8 }}>Ready to Charge?</h3>
            <p style={{ color: 'var(--gray-500)', fontSize: 14, marginBottom: 20 }}>
              {availableCount > 0
                ? `${availableCount} connector${availableCount > 1 ? 's' : ''} available right now`
                : 'All connectors are currently in use'}
            </p>
            <button
              className="btn btn-primary btn-lg btn-block"
              onClick={() => setShowBooking(true)}
              disabled={availableCount === 0}
            >
              <FiZap /> {availableCount > 0 ? 'Book Charging Slot' : 'No Slots Available'}
            </button>
          </div>

          {/* Pricing */}
          <div className="card" style={{ marginBottom: 24 }}>
            <div className="card-header">
              <h3><FiDollarSign size={16} /> Pricing</h3>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--gray-100)' }}>
                <span style={{ color: 'var(--gray-500)', fontSize: 14 }}>Base Rate</span>
                <span style={{ fontWeight: 700 }}>₹{station.pricing?.perKwh}/kWh</span>
              </div>
              {pricing && (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--gray-100)' }}>
                    <span style={{ color: 'var(--gray-500)', fontSize: 14 }}>Current Rate</span>
                    <span style={{ fontWeight: 700, color: 'var(--primary)' }}>₹{pricing.currentPrice}/kWh</span>
                  </div>
                  <div className={`demand-indicator demand-${pricing.demandLevel}`} style={{ padding: 10 }}>
                    <span>Current demand: <strong>{pricing.demandLevel}</strong> ({pricing.multiplier}x)</span>
                  </div>
                  {pricing.bestTimeToCharge && (
                    <div style={{ fontSize: 13, color: 'var(--gray-600)', padding: '8px 0' }}>
                      💡 {pricing.bestTimeToCharge.message}
                    </div>
                  )}
                </>
              )}
              {station.pricing?.perMinute > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0' }}>
                  <span style={{ color: 'var(--gray-500)', fontSize: 14 }}>Time Charge</span>
                  <span style={{ fontWeight: 600 }}>₹{station.pricing.perMinute}/min</span>
                </div>
              )}
            </div>
          </div>

          {/* Operating Hours */}
          <div className="card">
            <div className="card-header">
              <h3><FiClock size={16} /> Operating Hours</h3>
            </div>
            {station.operatingHours?.is24Hours ? (
              <div className="badge badge-success">Open 24 Hours</div>
            ) : (
              <p style={{ fontSize: 14 }}>
                {station.operatingHours?.open} - {station.operatingHours?.close}
              </p>
            )}

            <div style={{ marginTop: 16, padding: '12px 0', borderTop: '1px solid var(--gray-100)' }}>
              <p style={{ fontSize: 13, color: 'var(--gray-500)' }}>
                Station Load: <strong>{station.currentLoad}%</strong>
              </p>
              <div style={{ marginTop: 6, height: 8, background: 'var(--gray-200)', borderRadius: 4, overflow: 'hidden' }}>
                <div style={{
                  width: `${station.currentLoad}%`,
                  height: '100%',
                  background: station.currentLoad < 50 ? 'var(--success)' : station.currentLoad < 80 ? 'var(--accent)' : 'var(--danger)',
                  borderRadius: 4,
                  transition: 'width 0.5s ease',
                }} />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Booking Modal */}
      {showBooking && (
        <BookingModal
          station={station}
          onClose={() => setShowBooking(false)}
          onBooked={() => fetchStation()}
        />
      )}
    </div>
  );
}
