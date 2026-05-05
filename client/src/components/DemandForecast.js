import React from 'react';

export default function DemandForecast({ forecast }) {
  if (!forecast || forecast.length === 0) return null;

  const maxLoad = Math.max(...forecast.map((f) => f.gridLoad || 50));

  return (
    <div className="card fade-in">
      <div className="card-header">
        <h3>24-Hour Demand Forecast</h3>
        <span style={{ fontSize: 12, color: 'var(--gray-500)' }}>
          Grid load & pricing
        </span>
      </div>

      <div className="forecast-bars">
        {forecast.map((item, i) => {
          const height = Math.max(10, (item.gridLoad / maxLoad) * 100);
          return (
            <div
              key={i}
              className={`forecast-bar ${item.demandLevel}`}
              style={{ height: `${height}%` }}
            >
              <div className="bar-tooltip">
                {item.hour}:00 · ₹{item.pricePerKwh}/kWh · {item.gridLoad}% load
              </div>
              {i % 3 === 0 && (
                <span className="bar-label">{item.hour}:00</span>
              )}
            </div>
          );
        })}
      </div>

      <div className="forecast-legend">
        <div className="legend-item">
          <div className="legend-dot" style={{ background: 'var(--success)' }}></div>
          Low
        </div>
        <div className="legend-item">
          <div className="legend-dot" style={{ background: 'var(--secondary)' }}></div>
          Medium
        </div>
        <div className="legend-item">
          <div className="legend-dot" style={{ background: 'var(--warning)' }}></div>
          High
        </div>
        <div className="legend-item">
          <div className="legend-dot" style={{ background: 'var(--danger)' }}></div>
          Peak
        </div>
      </div>
    </div>
  );
}
