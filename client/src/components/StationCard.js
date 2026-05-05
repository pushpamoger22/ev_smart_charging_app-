import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  FiMapPin, FiStar, FiZap, FiBattery, FiWifi,
  FiCoffee, FiSun, FiWind
} from 'react-icons/fi';

const amenityIcons = {
  wifi: <FiWifi />,
  cafe: <FiCoffee />,
  restroom: '🚻',
  parking: '🅿️',
  shopping: '🛒',
  restaurant: '🍽️',
  lounge: '🛋️',
  valet: '🚗',
};

const energyIcons = {
  solar: <FiSun />,
  wind: <FiWind />,
  hybrid: <FiZap />,
  grid: <FiBattery />,
};

export default function StationCard({ station }) {
  const navigate = useNavigate();

  const availableCount = station.connectors?.filter(
    (c) => c.status === 'available'
  ).length || 0;
  const totalCount = station.connectors?.length || 0;
  const availabilityRatio = totalCount > 0 ? availableCount / totalCount : 0;

  const getAvailabilityColor = () => {
    if (availabilityRatio > 0.5) return 'green';
    if (availabilityRatio > 0) return 'amber';
    return 'red';
  };

  const getAvailabilityText = () => {
    if (availableCount === 0) return 'All Busy';
    return `${availableCount}/${totalCount} Available`;
  };

  return (
    <div className="station-card fade-in" onClick={() => navigate(`/stations/${station._id}`)}>
      <div className="station-card-header">
        <div>
          <h3>{station.name}</h3>
          <div className="station-address">
            <FiMapPin size={14} />
            {station.address?.street}, {station.address?.city}
          </div>
        </div>
        <div className="station-rating">
          <FiStar size={13} />
          {station.rating?.average?.toFixed(1) || '0.0'}
        </div>
      </div>

      <div className="station-card-body">
        <div className="station-meta">
          <div className="station-meta-item">
            <span className="meta-icon"><FiZap /></span>
            {Math.max(...(station.connectors?.map((c) => c.power) || [0]))} kW max
          </div>
          <span className={`energy-tag ${station.energySource}`}>
            {energyIcons[station.energySource]} {station.energySource}
          </span>
          {station.distance && (
            <div className="station-meta-item">
              <FiMapPin size={14} />
              {station.distance} km
            </div>
          )}
        </div>

        <div className="station-connectors">
          {station.connectors?.map((conn, i) => (
            <span key={i} className={`connector-badge ${conn.status}`}>
              {conn.type} · {conn.power}kW
            </span>
          ))}
        </div>

        <div className="amenities-row">
          {station.amenities?.slice(0, 6).map((amenity, i) => (
            <div key={i} className="amenity-icon" title={amenity}>
              {amenityIcons[amenity] || amenity}
            </div>
          ))}
        </div>
      </div>

      <div className="station-footer">
        <div className="station-price">
          ₹{station.pricing?.perKwh} <span>/kWh</span>
        </div>
        <div className="station-availability">
          <span className={`dot ${getAvailabilityColor()}`}></span>
          {getAvailabilityText()}
        </div>
      </div>
    </div>
  );
}
