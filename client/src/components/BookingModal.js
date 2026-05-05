import React, { useState } from 'react';
import api from '../services/api';
import { toast } from 'react-toastify';
import { FiCalendar, FiClock, FiZap } from 'react-icons/fi';

export default function BookingModal({ station, onClose, onBooked }) {
  const [form, setForm] = useState({
    connectorIndex: 0,
    scheduledStart: '',
    scheduledEnd: '',
    useSmartScheduling: false,
    batteryCapacity: 40,
    currentCharge: 30,
    targetCharge: 80,
  });
  const [optimizedSchedule, setOptimizedSchedule] = useState(null);
  const [loading, setLoading] = useState(false);
  const [optimizing, setOptimizing] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleOptimize = async () => {
    if (!form.scheduledStart || !form.scheduledEnd) {
      toast.error('Please set start and end times first');
      return;
    }
    setOptimizing(true);
    try {
      const deadline = new Date(form.scheduledEnd);
      deadline.setHours(deadline.getHours() + 12);

      const res = await api.post('/scheduling/optimize', {
        stationId: station._id,
        batteryCapacity: form.batteryCapacity,
        currentCharge: form.currentCharge,
        targetCharge: form.targetCharge,
        preferredStart: form.scheduledStart,
        deadline: deadline.toISOString(),
        connectorIndex: form.connectorIndex,
      });
      setOptimizedSchedule(res.data.schedule);
      toast.success('Schedule optimized!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Optimization failed');
    } finally {
      setOptimizing(false);
    }
  };

  const handleBook = async (useOptimized = false) => {
    setLoading(true);
    try {
      const startTime = useOptimized && optimizedSchedule
        ? optimizedSchedule.recommendedStart
        : form.scheduledStart;
      const endTime = useOptimized && optimizedSchedule
        ? optimizedSchedule.recommendedEnd
        : form.scheduledEnd;

      const res = await api.post('/bookings', {
        stationId: station._id,
        connectorIndex: parseInt(form.connectorIndex),
        scheduledStart: startTime,
        scheduledEnd: endTime,
        vehicleInfo: {
          batteryCapacity: form.batteryCapacity,
          initialCharge: form.currentCharge,
          targetCharge: form.targetCharge,
        },
        isSmartScheduled: useOptimized,
        smartScheduleDetails: useOptimized && optimizedSchedule ? {
          originalRequestedTime: form.scheduledStart,
          optimizedTime: optimizedSchedule.recommendedStart,
          savingsPercent: optimizedSchedule.savings?.percent || 0,
          reason: optimizedSchedule.reason,
        } : null,
      });

      toast.success('Booking created successfully!');
      if (onBooked) onBooked(res.data.booking);
      onClose();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Booking failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Book Charging Slot</h2>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        <p style={{ color: 'var(--gray-500)', fontSize: 14, marginBottom: 20 }}>
          {station.name} · {station.address?.city}
        </p>

        <div className="form-group">
          <label>Select Connector</label>
          <select
            className="form-control"
            name="connectorIndex"
            value={form.connectorIndex}
            onChange={handleChange}
          >
            {station.connectors?.map((conn, i) => (
              <option key={i} value={i} disabled={conn.status !== 'available'}>
                {conn.type} · {conn.power}kW {conn.status !== 'available' ? `(${conn.status})` : ''}
              </option>
            ))}
          </select>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label><FiCalendar size={12} /> Start Time</label>
            <input
              type="datetime-local"
              className="form-control"
              name="scheduledStart"
              value={form.scheduledStart}
              onChange={handleChange}
            />
          </div>
          <div className="form-group">
            <label><FiClock size={12} /> End Time</label>
            <input
              type="datetime-local"
              className="form-control"
              name="scheduledEnd"
              value={form.scheduledEnd}
              onChange={handleChange}
            />
          </div>
        </div>

        <div className="form-group">
          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input
              type="checkbox"
              name="useSmartScheduling"
              checked={form.useSmartScheduling}
              onChange={handleChange}
              style={{ width: 16, height: 16 }}
            />
            <FiZap color="var(--primary)" /> Enable Smart Scheduling
          </label>
        </div>

        {form.useSmartScheduling && (
          <div style={{ background: 'var(--gray-50)', padding: 16, borderRadius: 'var(--radius)', marginBottom: 16 }}>
            <div className="form-row">
              <div className="form-group">
                <label>Battery Capacity (kWh)</label>
                <input
                  type="number"
                  className="form-control"
                  name="batteryCapacity"
                  value={form.batteryCapacity}
                  onChange={handleChange}
                />
              </div>
              <div className="form-group">
                <label>Current Charge (%)</label>
                <input
                  type="number"
                  className="form-control"
                  name="currentCharge"
                  value={form.currentCharge}
                  onChange={handleChange}
                  min="0"
                  max="100"
                />
              </div>
            </div>
            <div className="form-group">
              <label>Target Charge (%)</label>
              <input
                type="number"
                className="form-control"
                name="targetCharge"
                value={form.targetCharge}
                onChange={handleChange}
                min="0"
                max="100"
              />
            </div>
            <button
              className="btn btn-secondary btn-block"
              onClick={handleOptimize}
              disabled={optimizing}
            >
              {optimizing ? 'Optimizing...' : '⚡ Optimize Schedule'}
            </button>
          </div>
        )}

        {optimizedSchedule && (
          <div className="optimizer-result fade-in">
            <div className="savings-highlight">
              <div className="amount">
                {optimizedSchedule.savings?.percent > 0
                  ? `Save ${optimizedSchedule.savings.percent}%`
                  : 'Optimal Time Found'}
              </div>
              <div className="label">{optimizedSchedule.reason}</div>
            </div>

            <div className="schedule-comparison">
              <div className="schedule-option original">
                <h5>Your Time</h5>
                <p style={{ fontSize: 13 }}>
                  {new Date(form.scheduledStart).toLocaleString()}
                </p>
              </div>
              <div className="schedule-option optimized">
                <h5>⚡ Recommended</h5>
                <p style={{ fontSize: 13 }}>
                  {new Date(optimizedSchedule.recommendedStart).toLocaleString()}
                </p>
                <span className={`badge badge-${optimizedSchedule.demandLevel === 'low' ? 'success' : optimizedSchedule.demandLevel === 'medium' ? 'info' : 'warning'}`}>
                  {optimizedSchedule.demandLevel} demand
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
              <button
                className="btn btn-primary"
                style={{ flex: 1 }}
                onClick={() => handleBook(true)}
                disabled={loading}
              >
                {loading ? 'Booking...' : 'Book Optimized Time'}
              </button>
              <button
                className="btn btn-outline"
                style={{ flex: 1 }}
                onClick={() => handleBook(false)}
                disabled={loading}
              >
                Book My Time
              </button>
            </div>
          </div>
        )}

        {!optimizedSchedule && (
          <button
            className="btn btn-primary btn-block btn-lg"
            onClick={() => handleBook(false)}
            disabled={loading || !form.scheduledStart || !form.scheduledEnd}
          >
            {loading ? 'Booking...' : 'Book Now'}
          </button>
        )}
      </div>
    </div>
  );
}
