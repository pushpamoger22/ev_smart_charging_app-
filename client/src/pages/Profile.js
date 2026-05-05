import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import { FiUser, FiMail, FiPhone, FiSave, FiBattery, FiSettings } from 'react-icons/fi';

export default function Profile() {
  const { user, updateProfile } = useAuth();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    vehicleMake: user?.vehicle?.make || '',
    vehicleModel: user?.vehicle?.model || '',
    vehicleYear: user?.vehicle?.year || '',
    batteryCapacity: user?.vehicle?.batteryCapacity || '',
    currentCharge: user?.vehicle?.currentCharge || '',
    maxChargingCost: user?.preferences?.maxChargingCost || '',
    preferredChargingTime: user?.preferences?.preferredChargingTime || '',
    notificationsEnabled: user?.preferences?.notificationsEnabled ?? true,
  });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await updateProfile({
        name: form.name,
        phone: form.phone,
        vehicle: {
          make: form.vehicleMake,
          model: form.vehicleModel,
          year: form.vehicleYear ? parseInt(form.vehicleYear) : undefined,
          batteryCapacity: form.batteryCapacity ? parseFloat(form.batteryCapacity) : undefined,
          currentCharge: form.currentCharge ? parseInt(form.currentCharge) : undefined,
        },
        preferences: {
          maxChargingCost: form.maxChargingCost ? parseFloat(form.maxChargingCost) : undefined,
          preferredChargingTime: form.preferredChargingTime || undefined,
          notificationsEnabled: form.notificationsEnabled,
        },
      });
      toast.success('Profile updated successfully!');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <h1>My Profile</h1>
          <p>Manage your account and vehicle settings</p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        {/* Personal Info */}
        <div className="profile-section">
          <h3><FiUser size={16} /> Personal Information</h3>
          <div className="form-row">
            <div className="form-group">
              <label><FiUser size={12} /> Full Name</label>
              <input
                type="text"
                className="form-control"
                name="name"
                value={form.name}
                onChange={handleChange}
                required
              />
            </div>
            <div className="form-group">
              <label><FiMail size={12} /> Email</label>
              <input
                type="email"
                className="form-control"
                value={user?.email || ''}
                disabled
                style={{ opacity: 0.6 }}
              />
            </div>
          </div>
          <div className="form-group">
            <label><FiPhone size={12} /> Phone</label>
            <input
              type="tel"
              className="form-control"
              name="phone"
              value={form.phone}
              onChange={handleChange}
              placeholder="+91-9876543210"
            />
          </div>
        </div>

        {/* Vehicle Info */}
        <div className="profile-section">
          <h3><FiBattery size={16} /> Vehicle Information</h3>
          <div className="form-row">
            <div className="form-group">
              <label>Vehicle Make</label>
              <input
                type="text"
                className="form-control"
                name="vehicleMake"
                value={form.vehicleMake}
                onChange={handleChange}
                placeholder="e.g., Tata"
              />
            </div>
            <div className="form-group">
              <label>Vehicle Model</label>
              <input
                type="text"
                className="form-control"
                name="vehicleModel"
                value={form.vehicleModel}
                onChange={handleChange}
                placeholder="e.g., Nexon EV"
              />
            </div>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Year</label>
              <input
                type="number"
                className="form-control"
                name="vehicleYear"
                value={form.vehicleYear}
                onChange={handleChange}
                placeholder="2024"
              />
            </div>
            <div className="form-group">
              <label>Battery Capacity (kWh)</label>
              <input
                type="number"
                className="form-control"
                name="batteryCapacity"
                value={form.batteryCapacity}
                onChange={handleChange}
                placeholder="40"
              />
            </div>
          </div>
          <div className="form-group">
            <label>Current Battery Level (%)</label>
            <input
              type="range"
              name="currentCharge"
              min="0"
              max="100"
              value={form.currentCharge || 50}
              onChange={handleChange}
              style={{ width: '100%' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--gray-500)' }}>
              <span>0%</span>
              <span style={{ fontWeight: 700, color: 'var(--primary)', fontSize: 16 }}>
                {form.currentCharge || 50}%
              </span>
              <span>100%</span>
            </div>
          </div>
        </div>

        {/* Preferences */}
        <div className="profile-section">
          <h3><FiSettings size={16} /> Charging Preferences</h3>
          <div className="form-row">
            <div className="form-group">
              <label>Max Charging Cost (₹/session)</label>
              <input
                type="number"
                className="form-control"
                name="maxChargingCost"
                value={form.maxChargingCost}
                onChange={handleChange}
                placeholder="500"
              />
            </div>
            <div className="form-group">
              <label>Preferred Charging Time</label>
              <select
                className="form-control"
                name="preferredChargingTime"
                value={form.preferredChargingTime}
                onChange={handleChange}
              >
                <option value="">No preference</option>
                <option value="morning">Morning (6 AM - 12 PM)</option>
                <option value="afternoon">Afternoon (12 PM - 5 PM)</option>
                <option value="evening">Evening (5 PM - 9 PM)</option>
                <option value="night">Night (9 PM - 6 AM)</option>
              </select>
            </div>
          </div>
          <div className="form-group">
            <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <input
                type="checkbox"
                name="notificationsEnabled"
                checked={form.notificationsEnabled}
                onChange={handleChange}
                style={{ width: 18, height: 18 }}
              />
              Enable push notifications for booking reminders and smart charging tips
            </label>
          </div>
        </div>

        <button
          type="submit"
          className="btn btn-primary btn-lg"
          disabled={loading}
        >
          <FiSave /> {loading ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
}
