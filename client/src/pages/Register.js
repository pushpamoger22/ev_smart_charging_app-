import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { toast } from 'react-toastify';
import { FiZap, FiUser, FiMail, FiLock, FiPhone } from 'react-icons/fi';

export default function Register() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    vehicleMake: '',
    vehicleModel: '',
    batteryCapacity: '',
  });
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    setLoading(true);
    try {
      await register({
        name: form.name,
        email: form.email,
        password: form.password,
        phone: form.phone,
        vehicle: {
          make: form.vehicleMake,
          model: form.vehicleModel,
          batteryCapacity: form.batteryCapacity ? parseInt(form.batteryCapacity) : undefined,
        },
      });
      toast.success('Account created successfully!');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-container" style={{ maxWidth: 500 }}>
        <div className="auth-card fade-in">
          <div className="auth-header">
            <div className="auth-logo">
              <FiZap color="white" />
            </div>
            <h1>Create Account</h1>
            <p>Join EV Smart Charging today</p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="form-row">
              <div className="form-group">
                <label><FiUser size={12} /> Full Name</label>
                <input
                  type="text"
                  className="form-control"
                  name="name"
                  placeholder="John Doe"
                  value={form.name}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="form-group">
                <label><FiPhone size={12} /> Phone</label>
                <input
                  type="tel"
                  className="form-control"
                  name="phone"
                  placeholder="+91-9876543210"
                  value={form.phone}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="form-group">
              <label><FiMail size={12} /> Email Address</label>
              <input
                type="email"
                className="form-control"
                name="email"
                placeholder="your@email.com"
                value={form.email}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label><FiLock size={12} /> Password</label>
                <input
                  type="password"
                  className="form-control"
                  name="password"
                  placeholder="Min 6 characters"
                  value={form.password}
                  onChange={handleChange}
                  required
                  minLength={6}
                />
              </div>
              <div className="form-group">
                <label><FiLock size={12} /> Confirm Password</label>
                <input
                  type="password"
                  className="form-control"
                  name="confirmPassword"
                  placeholder="Repeat password"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <p style={{ fontSize: 12, color: 'var(--gray-500)', margin: '12px 0 8px', fontWeight: 600 }}>
              Vehicle Details (Optional)
            </p>

            <div className="form-row">
              <div className="form-group">
                <label>Vehicle Make</label>
                <input
                  type="text"
                  className="form-control"
                  name="vehicleMake"
                  placeholder="e.g., Tata"
                  value={form.vehicleMake}
                  onChange={handleChange}
                />
              </div>
              <div className="form-group">
                <label>Vehicle Model</label>
                <input
                  type="text"
                  className="form-control"
                  name="vehicleModel"
                  placeholder="e.g., Nexon EV"
                  value={form.vehicleModel}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="form-group">
              <label>Battery Capacity (kWh)</label>
              <input
                type="number"
                className="form-control"
                name="batteryCapacity"
                placeholder="e.g., 40"
                value={form.batteryCapacity}
                onChange={handleChange}
              />
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-block btn-lg"
              disabled={loading}
            >
              {loading ? 'Creating Account...' : 'Create Account'}
            </button>
          </form>

          <div className="auth-footer">
            Already have an account?{' '}
            <Link to="/login">Sign In</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
