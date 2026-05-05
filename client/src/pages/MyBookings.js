import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { toast } from 'react-toastify';
import { FiCalendar, FiClock, FiMapPin, FiZap, FiDollarSign, FiX, FiPlay, FiCheck } from 'react-icons/fi';

export default function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');

  useEffect(() => {
    fetchBookings();
  }, [activeTab]);

  const fetchBookings = async () => {
    setLoading(true);
    try {
      const params = {};
      if (activeTab !== 'all') params.status = activeTab;
      const res = await api.get('/bookings', { params });
      setBookings(res.data.bookings);
    } catch (err) {
      console.error('Fetch bookings error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async (id) => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) return;
    try {
      await api.put(`/bookings/${id}/cancel`);
      toast.success('Booking cancelled');
      fetchBookings();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cancel failed');
    }
  };

  const handleStart = async (id) => {
    try {
      await api.put(`/bookings/${id}/start`);
      toast.success('Charging session started!');
      fetchBookings();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Start failed');
    }
  };

  const handleComplete = async (id) => {
    try {
      await api.put(`/bookings/${id}/complete`);
      toast.success('Charging session completed!');
      fetchBookings();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Complete failed');
    }
  };

  const tabs = [
    { key: 'all', label: 'All' },
    { key: 'scheduled', label: 'Scheduled' },
    { key: 'active', label: 'Active' },
    { key: 'completed', label: 'Completed' },
    { key: 'cancelled', label: 'Cancelled' },
  ];

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <h1>My Bookings</h1>
          <p>Manage your charging sessions</p>
        </div>
      </div>

      <div className="tabs">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            className={`tab ${activeTab === tab.key ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="loading"><div className="spinner"></div></div>
      ) : bookings.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📅</div>
          <h3>No Bookings Found</h3>
          <p>
            {activeTab === 'all'
              ? "You haven't made any bookings yet"
              : `No ${activeTab} bookings`}
          </p>
        </div>
      ) : (
        <div>
          {bookings.map((booking) => (
            <div key={booking._id} className="booking-card fade-in">
              <div className="booking-card-header">
                <div>
                  <h3 style={{ fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                    <FiMapPin size={14} color="var(--primary)" />
                    {booking.station?.name || 'Unknown Station'}
                  </h3>
                  <p style={{ fontSize: 12, color: 'var(--gray-500)', marginTop: 2 }}>
                    {booking.station?.address?.street}, {booking.station?.address?.city}
                  </p>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  {booking.isSmartScheduled && (
                    <span className="badge badge-info">
                      <FiZap size={10} /> Smart
                    </span>
                  )}
                  <span className={`badge badge-${
                    booking.status === 'completed' ? 'success' :
                    booking.status === 'active' ? 'info' :
                    booking.status === 'scheduled' ? 'warning' : 'danger'
                  }`}>
                    {booking.status}
                  </span>
                </div>
              </div>

              <div className="booking-card-body">
                <div className="booking-detail">
                  <span className="detail-label"><FiCalendar size={10} /> Date</span>
                  <span className="detail-value">
                    {new Date(booking.scheduledStart).toLocaleDateString()}
                  </span>
                </div>
                <div className="booking-detail">
                  <span className="detail-label"><FiClock size={10} /> Time</span>
                  <span className="detail-value">
                    {new Date(booking.scheduledStart).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    {' - '}
                    {new Date(booking.scheduledEnd).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <div className="booking-detail">
                  <span className="detail-label"><FiZap size={10} /> Connector</span>
                  <span className="detail-value">
                    {booking.station?.connectors?.[booking.connectorIndex]?.type || '-'}{' '}
                    ({booking.station?.connectors?.[booking.connectorIndex]?.power || '-'}kW)
                  </span>
                </div>
                <div className="booking-detail">
                  <span className="detail-label"><FiDollarSign size={10} /> Cost</span>
                  <span className="detail-value" style={{ color: 'var(--primary)' }}>
                    ₹{booking.cost?.totalCost || 0}
                  </span>
                </div>
              </div>

              {/* Smart Schedule Details */}
              {booking.isSmartScheduled && booking.smartScheduleDetails && (
                <div style={{
                  marginTop: 12, padding: 12, background: 'rgba(16, 185, 129, 0.05)',
                  borderRadius: 'var(--radius)', fontSize: 13
                }}>
                  <p style={{ color: 'var(--primary)', fontWeight: 600, marginBottom: 4 }}>
                    ⚡ Smart Scheduled
                  </p>
                  {booking.smartScheduleDetails.savingsPercent > 0 && (
                    <p style={{ color: 'var(--gray-600)' }}>
                      Saved {booking.smartScheduleDetails.savingsPercent}% compared to original time
                    </p>
                  )}
                  {booking.smartScheduleDetails.reason && (
                    <p style={{ color: 'var(--gray-500)', fontSize: 12, marginTop: 2 }}>
                      {booking.smartScheduleDetails.reason}
                    </p>
                  )}
                </div>
              )}

              {/* Charging Details (for completed) */}
              {booking.status === 'completed' && booking.chargingDetails?.energyDelivered > 0 && (
                <div style={{
                  marginTop: 12, display: 'flex', gap: 16,
                  padding: 12, background: 'var(--gray-50)', borderRadius: 'var(--radius)'
                }}>
                  <div>
                    <span style={{ fontSize: 11, color: 'var(--gray-500)' }}>Energy</span>
                    <p style={{ fontWeight: 600 }}>{booking.chargingDetails.energyDelivered} kWh</p>
                  </div>
                  <div>
                    <span style={{ fontSize: 11, color: 'var(--gray-500)' }}>Avg Power</span>
                    <p style={{ fontWeight: 600 }}>{booking.chargingDetails.averagePower} kW</p>
                  </div>
                  <div>
                    <span style={{ fontSize: 11, color: 'var(--gray-500)' }}>Final Charge</span>
                    <p style={{ fontWeight: 600 }}>{booking.chargingDetails.finalCharge}%</p>
                  </div>
                </div>
              )}

              {/* Actions */}
              {(booking.status === 'scheduled' || booking.status === 'active') && (
                <div className="booking-actions">
                  {booking.status === 'scheduled' && (
                    <>
                      <button className="btn btn-primary btn-sm" onClick={() => handleStart(booking._id)}>
                        <FiPlay size={12} /> Start Charging
                      </button>
                      <button className="btn btn-danger btn-sm" onClick={() => handleCancel(booking._id)}>
                        <FiX size={12} /> Cancel
                      </button>
                    </>
                  )}
                  {booking.status === 'active' && (
                    <button className="btn btn-primary btn-sm" onClick={() => handleComplete(booking._id)}>
                      <FiCheck size={12} /> Complete Session
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
