import React from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { FiNavigation } from 'react-icons/fi';

// Fix default marker icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

const availableIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const busyIcon = new L.Icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

export default function StationMap({ stations, center, onStationClick }) {
  const mapCenter = center || [12.9716, 77.5946]; // Default: Bangalore

  return (
    <div className="map-container">
      <MapContainer center={mapCenter} zoom={12} scrollWheelZoom={true}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {stations.map((station) => {
          const hasAvailable = station.connectors?.some(
            (c) => c.status === 'available'
          );
          return (
            <Marker
              key={station._id}
              position={[
                station.location.coordinates[1],
                station.location.coordinates[0],
              ]}
              icon={hasAvailable ? availableIcon : busyIcon}
              eventHandlers={{
                click: () => onStationClick && onStationClick(station),
              }}
            >
              <Popup>
                <div style={{ minWidth: 200 }}>
                  <strong style={{ fontSize: 14 }}>{station.name}</strong>
                  <p style={{ fontSize: 12, color: '#666', margin: '4px 0' }}>
                    {station.address?.street}, {station.address?.city}
                  </p>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8 }}>
                    <span style={{ fontSize: 12, color: hasAvailable ? '#22c55e' : '#ef4444', fontWeight: 600 }}>
                      {hasAvailable ? '● Available' : '● Busy'}
                    </span>
                    <span style={{ fontSize: 12, fontWeight: 600, color: '#10b981' }}>
                      ₹{station.pricing?.perKwh}/kWh
                    </span>
                  </div>
                  {station.distance && (
                    <p style={{ fontSize: 11, color: '#888', marginTop: 4, display: 'flex', alignItems: 'center', gap: 4 }}>
                      <FiNavigation size={10} /> {station.distance} km away
                    </p>
                  )}
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
