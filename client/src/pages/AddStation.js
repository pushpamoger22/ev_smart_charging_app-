import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { toast } from 'react-toastify';
import { FiPlus, FiMapPin, FiZap, FiDollarSign, FiClock } from 'react-icons/fi';

const CONNECTOR_TYPES = ['CCS', 'CHAdeMO', 'Type2', 'Tesla', 'J1772'];
const AMENITIES = ['wifi', 'restroom', 'cafe', 'parking', 'shopping', 'restaurant', 'lounge', 'valet'];
const ENERGY_SOURCES = ['grid', 'solar', 'wind', 'hybrid'];

export default function AddStation() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: '',
    description: '',
    street: '',
    city: '',
    state: '',
    zipCode: '',
    country: 'India',
    longitude: '',
    latitude: '',
    perKwh: '',
    perMinute: '0',
    currency: 'INR',
    energySource: 'grid',
    maxCapacity: '',
    is24Hours: true,
    open: '00:00',
    close: '23:59',
    amenities: [],
  });
  const [connectors, setConnectors] = useState([
    { type: 'CCS', power: 50 },
  ]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const toggleAmenity = (amenity) => {
    setForm((prev) => ({
      ...prev,
      amenities: prev.amenities.includes(amenity)
        ? prev.amenities.filter((a) => a !== amenity)
        : [...prev.amenities, amenity],
    }));
  };

  const addConnector = () => {
    setConnectors((prev) => [...prev, { type: 'CCS', power: 50 }]);
  };

  const removeConnector = (index) => {
    setConnectors((prev) => prev.filter((_, i) => i !== index));
  };

  const updateConnector = (index, field, value) => {
    setConnectors((prev) =>
      prev.map((c, i) => (i === index ? { ...c, [field]: value } : c))
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!form.name || !form.street || !form.city || !form.state || !form.zipCode) {
      toast.error('Please fill all required fields');
      return;
    }
    if (!form.longitude || !form.latitude) {
      toast.error('Please provide coordinates (longitude & latitude)');
      return;
    }
    if (!form.perKwh || !form.maxCapacity) {
      toast.error('Please provide pricing and max capacity');
      return;
    }
    if (connectors.length === 0) {
      toast.error('Add at least one connector');
      return;
    }

    setLoading(true);
    try {
      const payload = {
        name: form.name,
        description: form.description,
        address: {
          street: form.street,
          city: form.city,
          state: form.state,
          zipCode: form.zipCode,
          country: form.country,
        },
        location: {
          type: 'Point',
          coordinates: [parseFloat(form.longitude), parseFloat(form.latitude)],
        },
        connectors: connectors.map((c) => ({
          type: c.type,
          power: parseFloat(c.power),
          status: 'available',
        })),
        amenities: form.amenities,
        operatingHours: {
          is24Hours: form.is24Hours,
          open: form.open,
          close: form.close,
        },
        pricing: {
          perKwh: parseFloat(form.perKwh),
          perMinute: parseFloat(form.perMinute),
          currency: form.currency,
        },
        energySource: form.energySource,
        maxCapacity: parseFloat(form.maxCapacity),
      };

      await api.post('/stations', payload);
      toast.success('Station created successfully!');
      navigate('/stations');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create station');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <h1>Add New Station</h1>
          <p>Create a new EV charging station</p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        {/* Basic Info */}
        <div className="profile-section">
          <h3><FiZap size={16} /> Station Details</h3>
          <div className="form-group">
            <label>Station Name *</label>
            <input
              type="text"
              className="form-control"
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="e.g., GreenCharge Hub - Koramangala"
              required
            />
          </div>
          <div className="form-group">
            <label>Description</label>
            <textarea
              className="form-control"
              name="description"
              value={form.description}
              onChange={handleChange}
              placeholder="Brief description of the station..."
              rows={3}
            />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Energy Source</label>
              <select
                className="form-control"
                name="energySource"
                value={form.energySource}
                onChange={handleChange}
              >
                {ENERGY_SOURCES.map((src) => (
                  <option key={src} value={src}>
                    {src.charAt(0).toUpperCase() + src.slice(1)}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Max Capacity (kW) *</label>
              <input
                type="number"
                className="form-control"
                name="maxCapacity"
                value={form.maxCapacity}
                onChange={handleChange}
                placeholder="e.g., 200"
                required
              />
            </div>
          </div>
        </div>

        {/* Address */}
        <div className="profile-section">
          <h3><FiMapPin size={16} /> Address & Location</h3>
          <div className="form-group">
            <label>Street Address *</label>
            <input
              type="text"
              className="form-control"
              name="street"
              value={form.street}
              onChange={handleChange}
              placeholder="e.g., 80 Feet Road, Koramangala"
              required
            />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>City *</label>
              <input
                type="text"
                className="form-control"
                name="city"
                value={form.city}
                onChange={handleChange}
                placeholder="e.g., Bangalore"
                required
              />
            </div>
            <div className="form-group">
              <label>State *</label>
              <input
                type="text"
                className="form-control"
                name="state"
                value={form.state}
                onChange={handleChange}
                placeholder="e.g., Karnataka"
                required
              />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Zip Code *</label>
              <input
                type="text"
                className="form-control"
                name="zipCode"
                value={form.zipCode}
                onChange={handleChange}
                placeholder="e.g., 560034"
                required
              />
            </div>
            <div className="form-group">
              <label>Country</label>
              <input
                type="text"
                className="form-control"
                name="country"
                value={form.country}
                onChange={handleChange}
              />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Longitude *</label>
              <input
                type="number"
                step="any"
                className="form-control"
                name="longitude"
                value={form.longitude}
                onChange={handleChange}
                placeholder="e.g., 77.6245"
                required
              />
            </div>
            <div className="form-group">
              <label>Latitude *</label>
              <input
                type="number"
                step="any"
                className="form-control"
                name="latitude"
                value={form.latitude}
                onChange={handleChange}
                placeholder="e.g., 12.9352"
                required
              />
            </div>
          </div>
          <p style={{ fontSize: 12, color: 'var(--gray-500)', marginTop: 4 }}>
            💡 Tip: You can get coordinates from Google Maps by right-clicking on the location.
          </p>
        </div>

        {/* Connectors */}
        <div className="profile-section">
          <h3><FiZap size={16} /> Connectors</h3>
          {connectors.map((conn, i) => (
            <div key={i} style={{ display: 'flex', gap: 12, alignItems: 'flex-end', marginBottom: 12 }}>
              <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
                <label>Type</label>
                <select
                  className="form-control"
                  value={conn.type}
                  onChange={(e) => updateConnector(i, 'type', e.target.value)}
                >
                  {CONNECTOR_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
                <label>Power (kW)</label>
                <input
                  type="number"
                  className="form-control"
                  value={conn.power}
                  onChange={(e) => updateConnector(i, 'power', e.target.value)}
                  min="1"
                />
              </div>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => removeConnector(i)}
                disabled={connectors.length === 1}
                style={{ marginBottom: 0 }}
              >
                ✕
              </button>
            </div>
          ))}
          <button type="button" className="btn btn-outline btn-sm" onClick={addConnector}>
            <FiPlus /> Add Connector
          </button>
        </div>

        {/* Pricing */}
        <div className="profile-section">
          <h3><FiDollarSign size={16} /> Pricing</h3>
          <div className="form-row">
            <div className="form-group">
              <label>Price per kWh (₹) *</label>
              <input
                type="number"
                step="0.01"
                className="form-control"
                name="perKwh"
                value={form.perKwh}
                onChange={handleChange}
                placeholder="e.g., 12"
                required
              />
            </div>
            <div className="form-group">
              <label>Price per Minute (₹)</label>
              <input
                type="number"
                step="0.01"
                className="form-control"
                name="perMinute"
                value={form.perMinute}
                onChange={handleChange}
                placeholder="0"
              />
            </div>
          </div>
        </div>

        {/* Operating Hours */}
        <div className="profile-section">
          <h3><FiClock size={16} /> Operating Hours</h3>
          <div className="form-group">
            <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <input
                type="checkbox"
                name="is24Hours"
                checked={form.is24Hours}
                onChange={handleChange}
                style={{ width: 18, height: 18 }}
              />
              Open 24 Hours
            </label>
          </div>
          {!form.is24Hours && (
            <div className="form-row">
              <div className="form-group">
                <label>Opening Time</label>
                <input
                  type="time"
                  className="form-control"
                  name="open"
                  value={form.open}
                  onChange={handleChange}
                />
              </div>
              <div className="form-group">
                <label>Closing Time</label>
                <input
                  type="time"
                  className="form-control"
                  name="close"
                  value={form.close}
                  onChange={handleChange}
                />
              </div>
            </div>
          )}
        </div>

        {/* Amenities */}
        <div className="profile-section">
          <h3>🏪 Amenities</h3>
          <div className="filter-group">
            {AMENITIES.map((amenity) => (
              <button
                key={amenity}
                type="button"
                className={`filter-chip ${form.amenities.includes(amenity) ? 'active' : ''}`}
                onClick={() => toggleAmenity(amenity)}
              >
                {amenity.charAt(0).toUpperCase() + amenity.slice(1)}
              </button>
            ))}
          </div>
        </div>

        {/* Submit */}
        <div style={{ display: 'flex', gap: 12 }}>
          <button
            type="submit"
            className="btn btn-primary btn-lg"
            disabled={loading}
          >
            <FiPlus /> {loading ? 'Creating...' : 'Create Station'}
          </button>
          <button
            type="button"
            className="btn btn-outline btn-lg"
            onClick={() => navigate('/stations')}
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
