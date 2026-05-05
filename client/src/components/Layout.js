import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  FiGrid, FiMapPin, FiClock, FiCalendar, FiUser,
  FiLogOut, FiMenu, FiX, FiZap, FiPlusCircle
} from 'react-icons/fi';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { path: '/dashboard', icon: <FiGrid />, label: 'Dashboard' },
    { path: '/stations', icon: <FiMapPin />, label: 'Find Stations' },
    { path: '/scheduling', icon: <FiClock />, label: 'Smart Scheduling' },
    { path: '/bookings', icon: <FiCalendar />, label: 'My Bookings' },
    { path: '/profile', icon: <FiUser />, label: 'Profile' },
  ];

  const adminItems = [
    { path: '/add-station', icon: <FiPlusCircle />, label: 'Add Station' },
  ];

  return (
    <div className="app-layout">
      <button className="mobile-toggle" onClick={() => setSidebarOpen(!sidebarOpen)}>
        {sidebarOpen ? <FiX /> : <FiMenu />}
      </button>

      {sidebarOpen && (
        <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />
      )}

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-icon">
            <FiZap />
          </div>
          <div>
            <h2>EV Charge</h2>
            <span>Smart Charging</span>
          </div>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section-title">Main Menu</div>
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) => (isActive ? 'active' : '')}
              onClick={() => setSidebarOpen(false)}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}

          {(user?.role === 'admin' || user?.role === 'station_owner') && (
            <>
              <div className="nav-section-title" style={{ marginTop: 20 }}>Admin</div>
              {adminItems.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) => (isActive ? 'active' : '')}
                  onClick={() => setSidebarOpen(false)}
                >
                  <span className="nav-icon">{item.icon}</span>
                  {item.label}
                </NavLink>
              ))}
            </>
          )}

          <div className="nav-section-title" style={{ marginTop: 20 }}>Account</div>
          <a href="#logout" onClick={(e) => { e.preventDefault(); handleLogout(); }}>
            <span className="nav-icon"><FiLogOut /></span>
            Logout
          </a>
        </nav>

        <div className="sidebar-user">
          <div className="user-avatar">
            {user?.name?.charAt(0)?.toUpperCase()}
          </div>
          <div className="user-info">
            <p>{user?.name}</p>
            <span>{user?.email}</span>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <Outlet />
      </main>
    </div>
  );
}
