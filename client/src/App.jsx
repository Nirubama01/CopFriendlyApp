import React, { useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import CitizenAuth from './pages/citizen/CitizenAuth.jsx';
import CitizenDashboard from './pages/citizen/CitizenDashboard.jsx';
import PoliceAuth from './pages/police/PoliceAuth.jsx';
import PoliceDashboard from './pages/police/PoliceDashboard.jsx';
import AdminAuth from './pages/admin/AdminAuth.jsx';
import AdminDashboard from './pages/admin/AdminDashboard.jsx';

function App() {
  const [theme, setTheme] = useState('light');

  const toggleTheme = () => {
    setTheme((t) => (t === 'light' ? 'dark' : 'light'));
    document.documentElement.setAttribute(
      'data-theme',
      theme === 'light' ? 'dark' : 'light'
    );
  };

  return (
    <div className={`app app-${theme}`}>
      <Navbar onToggleTheme={toggleTheme} />
      <main className="app-main">
        <Routes>
          <Route path="/" element={<Navigate to="/citizen/login" />} />
          <Route path="/citizen/login" element={<CitizenAuth mode="login" />} />
          <Route path="/citizen/register" element={<CitizenAuth mode="register" />} />
          <Route path="/citizen/dashboard" element={<CitizenDashboard />} />

          <Route path="/police/login" element={<PoliceAuth />} />
          <Route path="/police/dashboard" element={<PoliceDashboard />} />

          <Route path="/admin/login" element={<AdminAuth />} />
          <Route path="/admin/dashboard" element={<AdminDashboard />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;

