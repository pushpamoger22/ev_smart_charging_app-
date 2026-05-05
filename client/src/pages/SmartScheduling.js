import React, { useState, useEffect } from 'react';
import api from '../services/api';
import DemandForecast from '../components/DemandForecast';
import { toast } from 'react-toastify';
import {
  FiZap, FiClock, FiTrendingDown, FiActivity,
  FiDollarSign, FiCalendar, FiBattery
} from 'react-icons/fi';

export default function SmartScheduling() {
  const [stations, setStations] = useState([]);
  const [forecast, setForecast] = useState([]);
  const [demand, setDemand] = useState(null);
  const [loading, setLoading] = useState(true);
  const [optimizing, setOptimizing] = useState(false);
  const [result, setResult] = useState(null);

  const [form, setForm] = useState({
    stationId: '',
    connectorIndex: 0,
    batteryCapacity: 40,
    currentCharge: 25,
    targetCharge: 80,
    preferredStart: '',
    deadline: '',
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [stationsRes, forecastRes, demandRes] = await Promise.all([
        api.get('/stations'),
        api.get('/scheduling/forecast'),
        api.get('/scheduling/current-demand'),
      ]);
      setStations(stationsRes.data.stations);
      setForecast(forecastRes.data.forecast);
      setDemand(demandRes.data.demand);
    } catch (err) {
      console.error('Fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleOptimize = async (e) => {
    e.preventDefault();
    if (!form.stationId || !form.preferredStart || !form.deadline) {
      toast.error('Please fill all required fields');
      return;
    }
    setOptimizing(true);
    setResult(null);
    try {
      const res = await api.post('/scheduling/optimize', form);
      setResult(res.data.schedule);
      toast.success('Optimal schedule calculated!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Optimization failed');
    } finally {
      setOptimizing(false);
    }
  };

  const handleBookOptimized = async () => {
    if (!result) return;
    try {
      await api.post('/bookings', {
        stationId: form.stationId,
        connectorIndex: parseInt(form.connectorIndex),
        scheduledStart: result.recommendedStart,
        scheduledEnd: result.recommendedEnd,
        vehicleInfo: {
          batteryCapacity: form.batteryCapacity,
          initialCharge: form.currentCharge,
          targetCharge: form.targetCharge,
        },
        isSmartScheduled: true,
        smartScheduleDetails: {
          originalRequestedTime: form.preferredStart,
          optimizedTime: result.recommendedStart,
          savingsPercent: result.savings?.percent || 0,
          reason: result.reason,
        },
      });
      toast.success('Smart booking created!');
      setResult(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Booking failed');
    }
  };

  const selectedStation = stations.find((s) => s._id === form.stationId);

  if (loading) {
    return <div className="loading"><div className="spinner"></div></div>;
  }

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <h1>Smart Charging Scheduler</h1>
          <p>Optimize your charging schedule to save money and reduce grid load</p>
        </div>
      </div>

      {/* Current Demand */}
      {demand && (
        <div className={`demand-indicator demand-${demand.level}`} style={{ marginBottom: 24 }}>
          <FiActivity size={20} />
          <div>
            <strong>Grid Demand: {demand.level.toUpperCase()}</strong>
            <span style={{ marginLeft: 8, opacity: 0.8 }}>({demand.priceMultiplier}x pricing)</span>
            <p style={{ fontSize: 13, marginTop: 2 }}>{demand.recommendation}</p>
          </div>
        </div>
      )}

      <div className="two-column">
        {/* Optimizer Form */}
        <div>
          <div className="optimizer-card">
            <h3><FiZap /> Schedule Optimizer</h3>
            <p className="subtitle">
              Our AI analyzes grid demand, energy prices, and station availability to find the best time for your charge.
            </p>

            <form onSubmit={handleOptimize}>
              <div className="form-group">
                <label>Select Station</label>
                <select
                  className="form-control"
                  name="stationId"
                  value={form.stationId}
                  onChange={handleChange}
                  required
                >
                  <option value="">Choose a station...</option>
                  {stations.map((s) => (
                    <option key={s._id} value={s._id}>
                      {s.name} - {s.address?.city} (₹{s.pricing?.perKwh}/kWh)
                    </option>
                  ))}
                </select>
              </div>

              {selectedStation && (
                <div className="form-group">
                  <label>Select Connector</label>
                  <select
                    className="form-control"
                    name="connectorIndex"
                    value={form.connectorIndex}
                    onChange={handleChange}
                  >
                    {selectedStation.connectors?.map((conn, i) => (
                      <option key={i} value={i}>
                        {conn.type} · {conn.power}kW ({conn.status})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="form-row">
                <div className="form-group">
                  <label><FiBattery size={12} /> Battery Capacity (kWh)</label>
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
                <div style={{ marginTop: 6, height: 8, background: 'var(--gray-200)', borderRadius: 4, overflow: 'hidden' }}>
                  <div style={{
                    width: `${form.currentCharge}%`,
                    height: '100%',
                    background: 'var(--accent)',
                    borderRadius: 4,
                    position: 'relative',
                  }}>
                    <div style={{
                      position: 'absolute',
                      right: `-${form.targetCharge - form.currentCharge}%`,
                      width: `${form.targetCharge - form.currentCharge}%`,
                      height: '100%',
                      background: 'var(--primary)',
                      opacity: 0.3,
                    }} />
                  </div>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--gray-500)', marginTop: 4 }}>
                  <span>{form.currentCharge}% current</span>
                  <span>{form.targetCharge}% target</span>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label><FiCalendar size={12} /> Earliest Start</label>
                  <input
                    type="datetime-local"
                    className="form-control"
                    name="preferredStart"
                    value={form.preferredStart}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="form-group">
                  <label><FiClock size={12} /> Deadline (Must finish by)</label>
                  <input
                    type="datetime-local"
                    className="form-control"
                    name="deadline"
                    value={form.deadline}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn btn-primary btn-block btn-lg"
                disabled={optimizing}
              >
                {optimizing ? 'Analyzing...' : '⚡ Find Optimal Schedule'}
              </button>
            </form>
          </div>

          {/* Result */}
          {result && (
            <div className="optimizer-result fade-in" style={{ marginBottom: 24 }}>
              <div className="savings-highlight">
                {result.savings?.percent > 0 ? (
                  <>
                    <div className="amount">Save {result.savings.percent}%</div>
                    <div className="label">
                      ₹{result.savings.originalCost} → ₹{result.savings.optimizedCost}
                    </div>
                  </>
                ) : (
                  <>
                    <div className="amount">✓ Optimal Time Found</div>
                    <div className="label">Your preferred time is already optimal!</div>
                  </>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, margin: '16px 0' }}>
                <div style={{ textAlign: 'center', padding: 12, background: 'var(--gray-50)', borderRadius: 'var(--radius)' }}>
                  <FiClock size={18} color="var(--primary)" />
                  <p style={{ fontSize: 16, fontWeight: 700, marginTop: 4 }}>
                    {result.chargingDuration?.toFixed(1)}h
                  </p>
                  <p style={{ fontSize: 11, color: 'var(--gray-500)' }}>Duration</p>
                </div>
                <div style={{ textAlign: 'center', padding: 12, background: 'var(--gray-50)', borderRadius: 'var(--radius)' }}>
                  <FiZap size={18} color="var(--primary)" />
                  <p style={{ fontSize: 16, fontWeight: 700, marginTop: 4 }}>
                    {result.energyNeeded?.toFixed(1)} kWh
                  </p>
                  <p style={{ fontSize: 11, color: 'var(--gray-500)' }}>Energy</p>
                </div>
                <div style={{ textAlign: 'center', padding: 12, background: 'var(--gray-50)', borderRadius: 'var(--radius)' }}>
                  <FiDollarSign size={18} color="var(--primary)" />
                  <p style={{ fontSize: 16, fontWeight: 700, marginTop: 4 }}>
                    ₹{result.estimatedCost}/kWh
                  </p>
                  <p style={{ fontSize: 11, color: 'var(--gray-500)' }}>Rate</p>
                </div>
              </div>

              <div className="schedule-comparison">
                <div className="schedule-option original">
                  <h5>Your Preferred Time</h5>
                  <p style={{ fontSize: 14, fontWeight: 600 }}>
                    {new Date(form.preferredStart).toLocaleString()}
                  </p>
                </div>
                <div className="schedule-option optimized">
                  <h5>⚡ Recommended Time</h5>
                  <p style={{ fontSize: 14, fontWeight: 600 }}>
                    {new Date(result.recommendedStart).toLocaleString()}
                  </p>
                  <span className={`badge badge-${
                    result.demandLevel === 'low' ? 'success' :
                    result.demandLevel === 'medium' ? 'info' : 'warning'
                  }`}>
                    {result.demandLevel} demand
                  </span>
                </div>
              </div>

              <div style={{ padding: '12px 0', fontSize: 13, color: 'var(--gray-600)' }}>
                💡 {result.reason}
              </div>

              {/* Score Breakdown */}
              <div style={{ background: 'var(--gray-50)', padding: 14, borderRadius: 'var(--radius)', marginBottom: 16 }}>
                <p style={{ fontSize: 12, fontWeight: 600, marginBottom: 8, color: 'var(--gray-500)' }}>OPTIMIZATION SCORE</p>
                {['priceScore', 'demandScore', 'loadScore', 'convenienceScore'].map((key) => {
                  const labels = {
                    priceScore: 'Price',
                    demandScore: 'Grid Demand',
                    loadScore: 'Station Load',
                    convenienceScore: 'Convenience',
                  };
                  const val = result.score?.[key] || 0;
                  return (
                    <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                      <span style={{ fontSize: 12, width: 90, color: 'var(--gray-600)' }}>{labels[key]}</span>
                      <div style={{ flex: 1, height: 6, background: 'var(--gray-200)', borderRadius: 3 }}>
                        <div style={{
                          width: `${val * 100}%`,
                          height: '100%',
                          background: val > 0.7 ? 'var(--success)' : val > 0.4 ? 'var(--accent)' : 'var(--danger)',
                          borderRadius: 3,
                        }} />
                      </div>
                      <span style={{ fontSize: 12, fontWeight: 600, width: 30, textAlign: 'right' }}>
                        {Math.round(val * 100)}%
                      </span>
                    </div>
                  );
                })}
                <div style={{ marginTop: 8, textAlign: 'center' }}>
                  <span style={{ fontSize: 18, fontWeight: 800, color: 'var(--primary)' }}>
                    {Math.round((result.score?.total || 0) * 100)}%
                  </span>
                  <span style={{ fontSize: 12, color: 'var(--gray-500)', marginLeft: 4 }}>overall</span>
                </div>
              </div>

              <button
                className="btn btn-primary btn-block btn-lg"
                onClick={handleBookOptimized}
              >
                <FiZap /> Book Optimized Time
              </button>
            </div>
          )}
        </div>

        {/* Right Column - Forecast */}
        <div>
          <DemandForecast forecast={forecast} />

          {/* Tips */}
          <div className="card" style={{ marginTop: 24 }}>
            <div className="card-header">
              <h3><FiTrendingDown size={16} /> Smart Charging Tips</h3>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {[
                { icon: '🌙', title: 'Charge at Night', desc: 'Energy rates are lowest between 12 AM - 6 AM' },
                { icon: '⚡', title: 'Avoid Peak Hours', desc: 'Skip 9-11 AM and 5-7 PM for cheaper rates' },
                { icon: '🔋', title: 'Charge to 80%', desc: 'Optimal for battery health and faster charging' },
                { icon: '📊', title: 'Use Smart Scheduling', desc: 'Our algorithm finds the cheapest time window' },
                { icon: '🌿', title: 'Choose Green Stations', desc: 'Solar/wind stations have lower environmental impact' },
              ].map((tip, i) => (
                <div key={i} style={{
                  display: 'flex', gap: 12, padding: '10px 0',
                  borderBottom: i < 4 ? '1px solid var(--gray-100)' : 'none'
                }}>
                  <span style={{ fontSize: 20 }}>{tip.icon}</span>
                  <div>
                    <p style={{ fontSize: 13, fontWeight: 600 }}>{tip.title}</p>
                    <p style={{ fontSize: 12, color: 'var(--gray-500)' }}>{tip.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
