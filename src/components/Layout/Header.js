import React from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom'; // NavLink for active styling
import './Header.css';

function Header({ setIsAuthenticated }) {
  const navigate = useNavigate();

  const handleLogout = () => {
    if (setIsAuthenticated) {
      setIsAuthenticated(false);
    }
    navigate('/login');
  };

  return (
    <header className="app-header">
      <div className="header-content">
        <Link to="/dashboard" className="logo">
          Payments & RIsk Tool
        </Link>
        
        <div className="header-actions">
          <span className="user-greeting">Welcome, Admin</span>
          <button onClick={handleLogout} className="logout-button">
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}

export default Header;