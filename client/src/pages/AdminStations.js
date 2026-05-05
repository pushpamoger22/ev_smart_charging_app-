import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { toast } from 'react-toastify';
import {
  FiPlus, FiMapPin, FiZap, FiDollarSign, FiClock,
  FiTrash2, FiEdit, FiX, FiSave, FiSun, FiWind, FiBattery
} from 'react-icons/fi';

const CONNECTOR_TYPES = ['CCS', 'CHAdeMO', 'Type2', 'Tesla', 'J1772'];
const AMENITY_OPTIONS = ['wifi', 'restroom', 'cafe', 'parking', 'shopping', 'restaurant', 'lounge', 'valet'];
const ENERGY_SOURCES = ['grid', 'solar', 'wind', 'hybrid'];

const emptyStation = {
  name: '',
  description: '',
  street: '',
  city: '',
  state: '',
  zipCode: '',
  country: 'India',
  lng: '',
  lat: '',
  connectors: [{ type: 'CCS', power: 50 }],
  amenities: [],
  is24Hours: true,
  open: '00:00',
  close: '23:59',
  perKwh: '',
  perMinute: '0',
  currency: 'INR',
  energySource: 'grid',
  maxCapacity: '',
};

export default function AdminStations() {
  const [stations, setStations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ ...emptyStation });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchStations();
  }, []);

  const fetchStations = async () => {
    try {
      const res = await api.get('/stations');
      setStations(res.data.stations);
    } catch (err) {
      console.error('Fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleAmenityToggle = (amenity) => {
    setForm((prev) => {
      const current = prev.amenities;
      if (current.includes(amenity)) {
        return { ...prev, amenities: current.filter((a) => a !== amenity) };
      }
      return { ...prev, amenities: [...current, amenity] };
    });
  };

  // Connector management
  const addConnector = () => {
    setForm((prev) => ({
      ...prev,
      connectors: [...prev.connectors, { type: 'CCS', power: 50 }],
    }));
  };

  const removeConnector = (index) => {
    setForm((prev) => ({
      ...prev,
      connectors: prev.connectors.filter((_, i) => i !== index),
    }));
  };

  const updateConnector = (index, field, value) => {
    setForm((prev) => {
      const updated = [...prev.connectors];
      updated[index] = { ...updated[index], [field]: value };
      return { ...prev, connectors: updated };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);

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
          coordinates: [parseFloat(form.lng), parseFloat(form.lat)],
        },
        connectors: form.connectors.map((c) => ({
          type: c.type,
          power: parseFloat(c.power),
          status: 'available',
        })),
        amenities: form.amenities,
        operatingHours: {
          is24Hours: form.is24Hours,
          open: form.is24Hours ? '00:00' : form.open,
          close: form.is24Hours ? '23:59' : form.close,
        },
        pricing: {
          perKwh: parseFloat(form.perKwh),
          perMinute: parseFloat(form.perMinute) || 0,
          currency: form.currency,
        },
        energySource: form.energySource,
        maxCapacity: parseFloat(form.maxCapacity),
      };

      await api.post('/stations', payload);
      toast.success('Station created successfully!');
      setShowForm(false);
      setForm({ ...emptyStation });
      fetchStations();
    } catch (err) {
      toast.error(err.response?.data?.message || err.response?.data?.errors?.[0]?.msg || 'Failed to create station');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="loading"><div className="spinner"></div></div>;
  }

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <h1>Manage Stations</h1>
          <p>{stations.length} stations registered</p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => setShowForm(!showForm)}
        >
          {showForm ? <><FiX /> Cancel</> : <><FiPlus /> Add New Station</>}
        </button>
      </div>

      {/* Add Station Form */}
      {showForm && (
        <div className="card fade-in" style={{ marginBottom: 28, borderColor: 'var(--primary-light)', borderWidth: 2 }}>
          <h3 style={{ marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
            <FiPlus color="var(--primary)" /> New Charging Station
          </h3>

          <form onSubmit={handleSubmit}>
            {/* Basic Info */}
            <div style={{ marginBottom: 24 }}>
              <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--gray-500)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12 }}>
                Basic Information
              </p>
              <div className="form-group">
                <label>Station Name *</label>
                <input
                  type="text"
                  className="form-control"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="e.g., GreenCharge Hub - MG Road"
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
                  placeholder="Describe the station features and facilities..."
                  rows={2}
                />
              </div>
            </div>

            {/* Address */}
            <div style={{ marginBottom: 24 }}>
              <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--gray-500)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12 }}>
                <FiMapPin size={12} /> Location & Address
              </p>
              <div className="form-group">
                <label>Street Address *</label>
                <input
                  type="text"
                  className="form-control"
                  name="street"
                  value={form.street}
                  onChange={handleChange}
                  placeholder="e.g., 100 Feet Road, Indiranagar"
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
                    placeholder="Bangalore"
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
                    placeholder="Karnataka"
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
                    placeholder="560001"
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
                    name="lng"
                    value={form.lng}
                    onChange={handleChange}
                    placeholder="77.5946"
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Latitude *</label>
                  <input
                    type="number"
                    step="any"
                    className="form-control"
                    name="lat"
                    value={form.lat}
                    onChange={handleChange}
                    placeholder="12.9716"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Connectors */}
            <div style={{ marginBottom: 24 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--gray-500)', textTransform: 'uppercase', letterSpacing: 1 }}>
                  <FiZap size={12} /> Connectors ({form.connectors.length})
                </p>
                <button type="button" className="btn btn-sm btn-outline" onClick={addConnector}>
                  <FiPlus size={12} /> Add Connector
                </button>
              </div>

              {form.connectors.map((conn, i) => (
                <div
                  key={i}
                  style={{
                    display: 'flex', gap: 12, alignItems: 'center',
                    padding: 12, background: 'var(--gray-50)',
                    borderRadius: 'var(--radius)', marginBottom: 8,
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <label style={{ fontSize: 11, color: 'var(--gray-500)' }}>Type</label>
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
                  <div style={{ flex: 1 }}>
                    <label style={{ fontSize: 11, color: 'var(--gray-500)' }}>Power (kW)</label>
                    <input
                      type="number"
                      className="form-control"
                      value={conn.power}
                      onChange={(e) => updateConnector(i, 'power', e.target.value)}
                      min="1"
                    />
                  </div>
                  {form.connectors.length > 1 && (
                    <button
                      type="button"
                      style={{
                        background: 'var(--danger)', color: 'white',
                        border: 'none', borderRadius: 6, padding: '8px 10px',
                        cursor: 'pointer', marginTop: 16,
                      }}
                      onClick={() => removeConnector(i)}
                    >
                      <FiTrash2 size={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* Amenities */}
            <div style={{ marginBottom: 24 }}>
              <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--gray-500)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12 }}>
                Amenities
              </p>
              <div className="filter-group">
                {AMENITY_OPTIONS.map((amenity) => (
                  <button
                    key={amenity}
                    type="button"
                    className={`filter-chip ${form.amenities.includes(amenity) ? 'active' : ''}`}
                    onClick={() => handleAmenityToggle(amenity)}
                  >
                    {amenity.charAt(0).toUpperCase() + amenity.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            {/* Operating Hours & Energy */}
            <div style={{ marginBottom: 24 }}>
              <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--gray-500)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12 }}>
                <FiClock size={12} /> Operations
              </p>
              <div className="form-group">
                <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="checkbox"
                    name="is24Hours"
                    checked={form.is24Hours}
                    onChange={handleChange}
                    style={{ width: 16, height: 16 }}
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
              <div className="form-group">
                <label>Energy Source</label>
                <div className="filter-group">
                  {ENERGY_SOURCES.map((src) => (
                    <button
                      key={src}
                      type="button"
                      className={`filter-chip ${form.energySource === src ? 'active' : ''}`}
                      onClick={() => setForm((prev) => ({ ...prev, energySource: src }))}
                    >
                      {src === 'solar' && <FiSun size={12} />}
                      {src === 'wind' && <FiWind size={12} />}
                      {src === 'hybrid' && <FiZap size={12} />}
                      {src === 'grid' && <FiBattery size={12} />}
                      {' '}{src.charAt(0).toUpperCase() + src.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label>Max Station Capacity (kW) *</label>
                <input
                  type="number"
                  className="form-control"
                  name="maxCapacity"
                  value={form.maxCapacity}
                  onChange={handleChange}
                  placeholder="Total kW capacity (e.g., 200)"
                  required
                />
              </div>
            </div>

            {/* Pricing */}
            <div style={{ marginBottom: 24 }}>
              <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--gray-500)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12 }}>
                <FiDollarSign size={12} /> Pricing
              </p>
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
                    placeholder="12"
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
                    placeholder="0.5"
                  />
                </div>
              </div>
            </div>

            {/* Submit */}
            <div style={{ display: 'flex', gap: 12 }}>
              <button
                type="submit"
                className="btn btn-primary btn-lg"
                disabled={submitting}
              >
                <FiSave /> {submitting ? 'Creating...' : 'Create Station'}
              </button>
              <button
                type="button"
                className="btn btn-outline btn-lg"
                onClick={() => { setShowForm(false); setForm({ ...emptyStation }); }}
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Stations List */}
      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th>Station</th>
              <th>Location</th>
              <th>Connectors</th>
              <th>Energy</th>
              <th>Price</th>
              <th>Rating</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {stations.map((station) => {
              const available = station.connectors?.filter((c) => c.status === 'available').length || 0;
              const total = station.connectors?.length || 0;
              return (
                <tr key={station._id}>
                  <td>
                    <strong style={{ fontSize: 14 }}>{station.name}</strong>
                    <br />
                    <span style={{ fontSize: 12, color: 'var(--gray-500)' }}>
                      {station.description?.substring(0, 50)}...
                    </span>
                  </td>
                  <td>
                    <span style={{ fontSize: 13 }}>
                      {station.address?.street}<br />
                      <span style={{ color: 'var(--gray-500)', fontSize: 12 }}>
                        {station.address?.city}, {station.address?.state}
                      </span>
                    </span>
                  </td>
                  <td>
                    <span className={`badge badge-${available > 0 ? 'success' : 'danger'}`}>
                      {available}/{total}
                    </span>
                    <div style={{ fontSize: 11, color: 'var(--gray-500)', marginTop: 4 }}>
                      {[...new Set(station.connectors?.map((c) => c.type))].join(', ')}
                    </div>
                  </td>
                  <td>
                    <span className={`energy-tag ${station.energySource}`}>
                      {station.energySource}
                    </span>
                  </td>
                  <td style={{ fontWeight: 600, color: 'var(--primary)' }}>
                    ₹{station.pricing?.perKwh}/kWh
                  </td>
                  <td>
                    <span style={{ color: 'var(--accent)', fontWeight: 600 }}>
                      ★ {station.rating?.average?.toFixed(1)}
                    </span>
                    <span style={{ fontSize: 11, color: 'var(--gray-500)' }}>
                      {' '}({station.rating?.count})
                    </span>
                  </td>
                  <td>
                    <span className={`badge badge-${station.isActive ? 'success' : 'danger'}`}>
                      {station.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
