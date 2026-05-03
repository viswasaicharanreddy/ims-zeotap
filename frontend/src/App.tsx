import React from 'react';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import IncidentDetail from './pages/IncidentDetail';

function Nav() {
  return (
    <nav style={{
      background: 'var(--bg2)', borderBottom: '1px solid var(--border)',
      padding: '0 24px', display: 'flex', alignItems: 'center',
      height: 52, position: 'sticky', top: 0, zIndex: 100,
    }}>
      <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}>
        <span style={{ fontSize: 18 }}>🛡️</span>
        <span style={{ fontWeight: 700, fontSize: 16, color: 'var(--text)' }}>IMS</span>
        <span style={{ color: 'var(--text3)', fontSize: 12 }}>Incident Management</span>
      </Link>
      <div style={{ flex: 1 }} />
      <span style={{ fontSize: 11, color: 'var(--text3)' }} className="mono">
        zeotap · SRE
      </span>
    </nav>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Nav />
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/incidents/:id" element={<IncidentDetail />} />
      </Routes>
    </BrowserRouter>
  );
}
