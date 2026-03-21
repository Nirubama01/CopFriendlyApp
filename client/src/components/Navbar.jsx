import React from 'react';
import { Link, useLocation } from 'react-router-dom';

function Navbar({ onToggleTheme }) {
  const location = useLocation();

  return (
    <header className="navbar glass-card">
      <div className="navbar-left">
        <span className="logo-badge">🚔</span>
        <div>
          <h1 className="navbar-title">Cop Friendly App</h1>
          <p className="navbar-subtitle">E-Seva for Citizens & Police</p>
        </div>
      </div>
      <nav className="navbar-links">
        <Link className={location.pathname.startsWith('/citizen') ? 'active' : ''} to="/citizen/login">
          Citizen
        </Link>
        <Link className={location.pathname.startsWith('/police') ? 'active' : ''} to="/police/login">
          Police
        </Link>
        <Link className={location.pathname.startsWith('/admin') ? 'active' : ''} to="/admin/login">
          Admin
        </Link>
      </nav>
      <button className="theme-toggle" onClick={onToggleTheme}>
        ☾
      </button>
    </header>
  );
}

export default Navbar;

