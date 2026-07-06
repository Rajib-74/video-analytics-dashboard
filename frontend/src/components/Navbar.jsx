import React from 'react';
import { Play, Database, Cloud } from 'lucide-react';

export default function Navbar({ health }) {
  const isOnline = health && health.status === 'healthy';
  const isLocalOnly = health && health.status === 'healthy' && !health.s3_storage_active;
  const isDbConnected = health && health.database_connected;

  return (
    <nav className="navbar">
      <div className="navbar-container">
        <a href="/" className="brand">
          <div className="brand-icon">
            <Play size={20} fill="currentColor" />
          </div>
          <span className="brand-name">Video Insight Analytics System</span>
        </a>

        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          {/* Database Connectivity Indicator */}
          <div className={`connection-status ${isDbConnected ? '' : 'offline'}`}>
            <Database size={14} />
            <span>{isDbConnected ? 'Atlas Connected' : 'Local Mock DB'}</span>
            <span className="pulse-dot"></span>
          </div>

          {/* S3 Storage Connectivity Indicator */}
          <div className={`connection-status ${health?.s3_storage_active ? '' : 'offline'}`}>
            <Cloud size={14} />
            <span>{health?.s3_storage_active ? 'S3 Storage Active' : 'Local Storage Fallback'}</span>
            <span className="pulse-dot"></span>
          </div>
        </div>
      </div>
    </nav>
  );
}
