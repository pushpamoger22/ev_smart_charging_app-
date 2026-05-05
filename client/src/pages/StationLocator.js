import React, { useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import StationCard from '../components/StationCard';
import StationMap from '../components/StationMap';
import { FiSearch, FiMap, FiList, FiFilter } from 'react-icons/fi';

const CONNECTOR_TYPES = ['CCS', 'CHAdeMO', 'Type2', 'Tesla', 'J1772'];
const ENERGY_SOURCES = ['solar', 'wind', 'hybrid', 'grid'];

export default function StationLocator() {
  const [stations, setStations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState('grid');
  const [search, setSearch] = useState('');
  const [filters, setFilters] = useState({
    connectorType: '',
    energySource: '',
    available: false,
  });
  const [userLocation, setUserLocation] = useState(null);

  useEffect(() => {
    // Get user location
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setUserLocation({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
          });
        },
        () => {
          // Default to Bangalore
          setUserLocation({ lat: 12.9716, lng: 77.5946 });
        }
      );
    }
  }, []);

  const fetchStations = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (userLocation) {
        params.lat = userLocation.lat;
        params.lng = userLocation.lng;
        params.radius = 50;
      }
      if (filters.connectorType) params.connectorType = filters.connectorType;
      if (filters.energySource) params.energySource = filters.energySource;
      if (filters.available) params.available = 'true';

      const res = await api.get('/stations', { params });
      setStations(res.data.stations);
    } catch (err) {
      console.error('Fetch stations error:', err);
    } finally {
      setLoading(false);
    }
  }, [userLocation, filters]);

  useEffect(() => {
    fetchStations();
  }, [fetchStations]);

  const filteredStations = stations.filter((station) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      station.name.toLowerCase().includes(q) ||
      station.address?.city?.toLowerCase().includes(q) ||
      station.address?.street?.toLowerCase().includes(q)
    );
  });

  const toggleFilter = (key, value) => {
    setFilters((prev) => ({
      ...prev,
      [key]: prev[key] === value ? '' : value,
    }));
  };

  return (
    <div className="fade-in">
      <div className="page-header">
        <div>
          <h1>Find Charging Stations</h1>
          <p>{filteredStations.length} stations found nearby</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            className={`btn btn-sm ${viewMode === 'grid' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setViewMode('grid')}
          >
            <FiList /> List
          </button>
          <button
            className={`btn btn-sm ${viewMode === 'map' ? 'btn-primary' : 'btn-outline'}`}
            onClick={() => setViewMode('map')}
          >
            <FiMap /> Map
          </button>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="search-bar">
        <div className="search-input-wrapper">
          <FiSearch className="search-icon" />
          <input
            type="text"
            placeholder="Search stations by name, city, or area..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div style={{ marginBottom: 24 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <FiFilter size={14} color="var(--gray-500)" />
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--gray-500)', textTransform: 'uppercase' }}>
            Filters
          </span>
        </div>
        <div className="filter-group">
          <button
            className={`filter-chip ${filters.available ? 'active' : ''}`}
            onClick={() => setFilters((p) => ({ ...p, available: !p.available }))}
          >
            Available Now
          </button>
          {CONNECTOR_TYPES.map((type) => (
            <button
              key={type}
              className={`filter-chip ${filters.connectorType === type ? 'active' : ''}`}
              onClick={() => toggleFilter('connectorType', type)}
            >
              {type}
            </button>
          ))}
          {ENERGY_SOURCES.map((src) => (
            <button
              key={src}
              className={`filter-chip ${filters.energySource === src ? 'active' : ''}`}
              onClick={() => toggleFilter('energySource', src)}
            >
              {src.charAt(0).toUpperCase() + src.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="loading"><div className="spinner"></div></div>
      ) : viewMode === 'map' ? (
        <StationMap
          stations={filteredStations}
          center={userLocation ? [userLocation.lat, userLocation.lng] : undefined}
        />
      ) : filteredStations.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">🔍</div>
          <h3>No Stations Found</h3>
          <p>Try adjusting your filters or search area</p>
        </div>
      ) : (
        <div className="stations-grid">
          {filteredStations.map((station) => (
            <StationCard key={station._id} station={station} />
          ))}
        </div>
      )}
    </div>
  );
}
