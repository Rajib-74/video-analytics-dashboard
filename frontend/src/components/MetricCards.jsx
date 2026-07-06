import React from 'react';
import { Film, Clock, Activity, Tv, HardDrive, Cpu } from 'lucide-react';

export default function MetricCards({ metrics }) {
  const cards = [
    {
      title: 'Total Videos Processed',
      value: metrics.totalVideos,
      unit: 'videos',
      icon: <Film size={22} />,
      color: 'var(--color-primary)',
      bg: 'rgba(139, 92, 246, 0.1)'
    },
    {
      title: 'Average Duration',
      value: metrics.avgDuration.toFixed(1),
      unit: 'seconds',
      icon: <Clock size={22} />,
      color: '#06b6d4', // Cyan
      bg: 'rgba(6, 182, 212, 0.1)'
    },
    {
      title: 'Average Frame Rate',
      value: metrics.avgFps.toFixed(1),
      unit: 'FPS',
      icon: <Activity size={22} />,
      color: 'var(--color-success)',
      bg: 'rgba(16, 185, 129, 0.1)'
    },
    {
      title: 'Common Resolution',
      value: metrics.commonResolution,
      unit: 'pixels',
      icon: <Tv size={22} />,
      color: '#ec4899', // Pink
      bg: 'rgba(236, 72, 153, 0.1)'
    },
    {
      title: 'Total Storage Used',
      value: metrics.totalStorage > 1024 
        ? (metrics.totalStorage / 1024).toFixed(2) 
        : metrics.totalStorage.toFixed(0),
      unit: metrics.totalStorage > 1024 ? 'GB' : 'MB',
      icon: <HardDrive size={22} />,
      color: 'var(--color-warning)',
      bg: 'rgba(245, 158, 11, 0.1)'
    },
    {
      title: 'Average Processing Time',
      value: metrics.avgProcessingTime.toFixed(1),
      unit: 'seconds',
      icon: <Cpu size={22} />,
      color: '#ef4444', // Rose/Red
      bg: 'rgba(239, 68, 68, 0.1)'
    }
  ];

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
      gap: '1.25rem',
      marginBottom: '2rem'
    }}>
      {cards.map((card, idx) => (
        <div key={idx} className="glass-panel" style={{
          padding: '1.25rem',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          position: 'relative',
          overflow: 'hidden'
        }}>
          {/* Subtle glowing spot behind the icon */}
          <div style={{
            position: 'absolute',
            top: '-20px',
            right: '-20px',
            width: '80px',
            height: '80px',
            borderRadius: '50%',
            background: card.bg,
            filter: 'blur(20px)',
            pointerEvents: 'none'
          }}></div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
            <span style={{
              fontSize: '0.85rem',
              color: 'var(--text-secondary)',
              fontWeight: '600',
              lineHeight: '1.3',
              maxWidth: '80%'
            }}>
              {card.title}
            </span>
            <div style={{
              background: card.bg,
              color: card.color,
              padding: '0.5rem',
              borderRadius: '8px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}>
              {card.icon}
            </div>
          </div>

          <div>
            <h3 style={{
              fontSize: '1.75rem',
              fontWeight: '800',
              marginBottom: '0.15rem',
              fontFamily: 'var(--font-heading)'
            }}>
              {card.value}
            </h3>
            <span style={{
              fontSize: '0.75rem',
              color: 'var(--text-muted)',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
              fontWeight: '700'
            }}>
              {card.unit}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}
