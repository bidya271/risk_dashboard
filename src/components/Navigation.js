// src/components/Navigation.js
import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import './Navigation.css';

const Navigation = () => {
  const location = useLocation();

  const navItems = [
    { path: '/', label: 'Risk Dashboard', icon: '📊' },
    { path: '/case-management', label: 'Case Management', icon: '📋' },
  ];

  return (
    <nav className="main-navigation">
      <div className="nav-brand">
        <h2>💳 Payments Backoffice</h2>
      </div>
      <div className="nav-items">
        {navItems.map(item => (
          <Link
            key={item.path}
            to={item.path}
            className={`nav-item ${location.pathname === item.path ? 'active' : ''}`}
          >
            <span className="nav-icon">{item.icon}</span>
            <span className="nav-label">{item.label}</span>
          </Link>
        ))}
      </div>
      <div className="nav-user">
        <span>👤 Payments Team</span>
      </div>
    </nav>
  );
};

export default Navigation;
