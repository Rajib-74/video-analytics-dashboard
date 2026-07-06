import React, { useState } from 'react';
import { BarChart3, TrendingUp, PieChart } from 'lucide-react';

export default function ProcessingCharts({ videos, getMetrics }) {
  const [hoveredBar, setHoveredBar] = useState(null); // { chartType, index, x, y, value, label }

  if (!videos || videos.length === 0) return null;

  // We limit charts to the first 12 videos to prevent overloading the visual space.
  const chartVideos = videos.slice(0, 12).reverse(); // reverse to show oldest to newest (left to right)

  // ---------------------------------------------------------
  // CHART 1: Video Duration Bar Chart
  // ---------------------------------------------------------
  const maxDuration = Math.max(...chartVideos.map(v => getMetrics(v).duration), 1);
  const durationChartHeight = 150;
  const durationChartWidth = 500;
  const barSpacing = 10;
  const numBars = chartVideos.length;
  const barWidth = Math.max(15, (durationChartWidth - 60 - (numBars - 1) * barSpacing) / numBars);

  // ---------------------------------------------------------
  // CHART 2: File Size Bar Chart
  // ---------------------------------------------------------
  const maxFileSize = Math.max(...chartVideos.map(v => getMetrics(v).fileSize), 1);

  // ---------------------------------------------------------
  // CHART 3: Processing Time Line Chart
  // ---------------------------------------------------------
  const maxProcTime = Math.max(...chartVideos.map(v => getMetrics(v).processingTime), 1);
  const linePoints = chartVideos.map((video, idx) => {
    const metrics = getMetrics(video);
    const x = 40 + idx * ((durationChartWidth - 60) / Math.max(numBars - 1, 1));
    const y = 20 + (durationChartHeight - 40) * (1 - (metrics.processingTime / maxProcTime));
    return { x, y, value: metrics.processingTime, title: video.title };
  });
  
  // Construct SVG path string for the line
  const linePath = linePoints.reduce((acc, pt, idx) => {
    return idx === 0 ? `M ${pt.x} ${pt.y}` : `${acc} L ${pt.x} ${pt.y}`;
  }, '');

  // ---------------------------------------------------------
  // CHART 4: Resolution Donut Pie Chart
  // ---------------------------------------------------------
  const resCounts = {};
  videos.forEach(v => {
    const res = getMetrics(v).resolution;
    resCounts[res] = (resCounts[res] || 0) + 1;
  });

  const resList = Object.keys(resCounts).map(res => ({
    name: res,
    count: resCounts[res],
    percentage: resCounts[res] / videos.length
  })).sort((a, b) => b.count - a.count);

  // Donut values
  const donutRadius = 40;
  const donutCircumference = 2 * Math.PI * donutRadius; // ~251.3
  const colors = ['#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ec4899'];

  let accumulatedPercent = 0;

  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: '1fr',
      gap: '1.5rem',
      marginBottom: '2rem'
    }}>
      {/* Top Row: Durations & File Sizes */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
        gap: '1.5rem'
      }}>
        {/* Card 1: Durations */}
        <div className="glass-panel" style={{ padding: '1.25rem', position: 'relative' }}>
          <h4 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem', fontSize: '0.95rem' }}>
            <BarChart3 size={16} style={{ color: '#06b6d4' }} />
            Video Durations (seconds)
          </h4>
          <div style={{ width: '100%', overflowX: 'auto' }}>
            <svg viewBox={`0 0 ${durationChartWidth} ${durationChartHeight}`} style={{ width: '100%', height: 'auto', minWidth: '300px' }}>
              {/* Horizontal Grid lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
                const y = 15 + (durationChartHeight - 35) * ratio;
                const value = Math.round(maxDuration * (1 - ratio));
                return (
                  <g key={idx}>
                    <line x1="35" y1={y} x2={durationChartWidth - 10} y2={y} stroke="rgba(255,255,255,0.05)" strokeDasharray="3,3" />
                    <text x="30" y={y + 4} fill="var(--text-muted)" fontSize="9" textAnchor="end">{value}s</text>
                  </g>
                );
              })}

              {/* Bars */}
              {chartVideos.map((video, idx) => {
                const metrics = getMetrics(video);
                const barHeight = (durationChartHeight - 35) * (metrics.duration / maxDuration);
                const x = 40 + idx * (barWidth + barSpacing);
                const y = durationChartHeight - 20 - barHeight;

                return (
                  <rect
                    key={video._id}
                    x={x}
                    y={y}
                    width={barWidth}
                    height={Math.max(barHeight, 2)}
                    rx="3"
                    fill="url(#durationGrad)"
                    style={{ cursor: 'pointer', transition: 'all 0.2s' }}
                    onMouseEnter={(e) => setHoveredBar({
                      chartType: 'duration',
                      index: idx,
                      x: x + barWidth / 2,
                      y: y - 10,
                      value: `${metrics.duration} seconds`,
                      label: video.title
                    })}
                    onMouseLeave={() => setHoveredBar(null)}
                    opacity={hoveredBar && hoveredBar.chartType === 'duration' && hoveredBar.index !== idx ? 0.4 : 1}
                  />
                );
              })}
              
              {/* Gradients */}
              <defs>
                <linearGradient id="durationGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#06b6d4" />
                  <stop offset="100%" stopColor="#0891b2" stopOpacity="0.3" />
                </linearGradient>
              </defs>
            </svg>
          </div>
        </div>

        {/* Card 2: File Sizes */}
        <div className="glass-panel" style={{ padding: '1.25rem', position: 'relative' }}>
          <h4 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem', fontSize: '0.95rem' }}>
            <BarChart3 size={16} style={{ color: 'var(--color-primary)' }} />
            File Size (MB)
          </h4>
          <div style={{ width: '100%', overflowX: 'auto' }}>
            <svg viewBox={`0 0 ${durationChartWidth} ${durationChartHeight}`} style={{ width: '100%', height: 'auto', minWidth: '300px' }}>
              {/* Horizontal Grid lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
                const y = 15 + (durationChartHeight - 35) * ratio;
                const value = Math.round(maxFileSize * (1 - ratio));
                return (
                  <g key={idx}>
                    <line x1="35" y1={y} x2={durationChartWidth - 10} y2={y} stroke="rgba(255,255,255,0.05)" strokeDasharray="3,3" />
                    <text x="30" y={y + 4} fill="var(--text-muted)" fontSize="9" textAnchor="end">{value}M</text>
                  </g>
                );
              })}

              {/* Bars */}
              {chartVideos.map((video, idx) => {
                const metrics = getMetrics(video);
                const barHeight = (durationChartHeight - 35) * (metrics.fileSize / maxFileSize);
                const x = 40 + idx * (barWidth + barSpacing);
                const y = durationChartHeight - 20 - barHeight;

                return (
                  <rect
                    key={video._id}
                    x={x}
                    y={y}
                    width={barWidth}
                    height={Math.max(barHeight, 2)}
                    rx="3"
                    fill="url(#fileGrad)"
                    style={{ cursor: 'pointer', transition: 'all 0.2s' }}
                    onMouseEnter={(e) => setHoveredBar({
                      chartType: 'fileSize',
                      index: idx,
                      x: x + barWidth / 2,
                      y: y - 10,
                      value: `${metrics.fileSize} MB`,
                      label: video.title
                    })}
                    onMouseLeave={() => setHoveredBar(null)}
                    opacity={hoveredBar && hoveredBar.chartType === 'fileSize' && hoveredBar.index !== idx ? 0.4 : 1}
                  />
                );
              })}
              
              {/* Gradients */}
              <defs>
                <linearGradient id="fileGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-primary)" />
                  <stop offset="100%" stopColor="#6d28d9" stopOpacity="0.3" />
                </linearGradient>
              </defs>
            </svg>
          </div>
        </div>
      </div>

      {/* Bottom Row: Line Chart and Pie Chart */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr',
        gap: '1.5rem'
      }}>
        {/* Grid for Bottom Cards */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
          gap: '1.5rem'
        }}>
          {/* Card 3: Processing Time Line Chart */}
          <div className="glass-panel" style={{ padding: '1.25rem' }}>
            <h4 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem', fontSize: '0.95rem' }}>
              <TrendingUp size={16} style={{ color: '#ef4444' }} />
              Simulated Processing Time (seconds)
            </h4>
            <div style={{ width: '100%', overflowX: 'auto' }}>
              <svg viewBox={`0 0 ${durationChartWidth} ${durationChartHeight}`} style={{ width: '100%', height: 'auto', minWidth: '300px' }}>
                {/* Horizontal Grid lines */}
                {[0, 0.25, 0.5, 0.75, 1].map((ratio, idx) => {
                  const y = 20 + (durationChartHeight - 40) * ratio;
                  const value = (maxProcTime * (1 - ratio)).toFixed(1);
                  return (
                    <g key={idx}>
                      <line x1="35" y1={y} x2={durationChartWidth - 10} y2={y} stroke="rgba(255,255,255,0.05)" strokeDasharray="3,3" />
                      <text x="30" y={y + 4} fill="var(--text-muted)" fontSize="9" textAnchor="end">{value}s</text>
                    </g>
                  );
                })}

                {/* Connection line path */}
                {linePoints.length > 1 && (
                  <path
                    d={linePath}
                    fill="none"
                    stroke="#ef4444"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    style={{ filter: 'drop-shadow(0px 2px 5px rgba(239, 68, 68, 0.4))' }}
                  />
                )}

                {/* Line point nodes */}
                {linePoints.map((pt, idx) => (
                  <circle
                    key={idx}
                    cx={pt.x}
                    cy={pt.y}
                    r={hoveredBar && hoveredBar.chartType === 'line' && hoveredBar.index === idx ? 6 : 4}
                    fill="#1e293b"
                    stroke="#ef4444"
                    strokeWidth="2"
                    style={{ cursor: 'pointer', transition: 'all 0.15s' }}
                    onMouseEnter={() => setHoveredBar({
                      chartType: 'line',
                      index: idx,
                      x: pt.x,
                      y: pt.y - 12,
                      value: `${pt.value.toFixed(1)} seconds`,
                      label: pt.title
                    })}
                    onMouseLeave={() => setHoveredBar(null)}
                  />
                ))}
              </svg>
            </div>
          </div>

          {/* Card 4: Donut Pie Resolution Chart */}
          <div className="glass-panel" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column' }}>
            <h4 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.25rem', fontSize: '0.95rem' }}>
              <PieChart size={16} style={{ color: 'var(--color-success)' }} />
              Resolution Distribution
            </h4>
            <div style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-around',
              flexGrow: 1,
              gap: '1rem'
            }}>
              {/* Donut SVG */}
              <svg width="160" height="160" viewBox="0 0 160 160">
                {resList.map((res, idx) => {
                  const strokeLength = res.percentage * donutCircumference;
                  const strokeOffset = donutCircumference - strokeLength;
                  const rotationAngle = (accumulatedPercent * 360) - 90;
                  accumulatedPercent += res.percentage;
                  const segmentColor = colors[idx % colors.length];

                  return (
                    <circle
                      key={res.name}
                      r={donutRadius}
                      cx="80"
                      cy="80"
                      fill="transparent"
                      stroke={segmentColor}
                      strokeWidth="15"
                      strokeDasharray={donutCircumference}
                      strokeDashoffset={strokeOffset}
                      transform={`rotate(${rotationAngle} 80 80)`}
                      style={{ transition: 'all 0.5s' }}
                    />
                  );
                })}
                {/* Text centered inside donut */}
                <text x="80" y="85" textAnchor="middle" fill="var(--text-primary)" fontSize="11" fontWeight="700" fontFamily="var(--font-heading)">
                  {videos.length} Total
                </text>
              </svg>

              {/* Legends list */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', minWidth: '120px' }}>
                {resList.map((res, idx) => {
                  const segmentColor = colors[idx % colors.length];
                  return (
                    <div key={res.name} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <div style={{
                        width: '12px',
                        height: '12px',
                        borderRadius: '3px',
                        backgroundColor: segmentColor
                      }}></div>
                      <span style={{ fontSize: '0.8rem', fontWeight: '600' }}>{res.name}</span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        ({Math.round(res.percentage * 100)}%)
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Chart Tooltip */}
      {hoveredBar && (
        <div style={{
          position: 'fixed',
          top: hoveredBar.y + 'px',
          left: hoveredBar.x + 'px',
          transform: 'translate(-50%, -100%)',
          background: 'rgba(15,23,42,0.95)',
          border: '1px solid rgba(255,255,255,0.15)',
          borderRadius: '6px',
          padding: '0.5rem 0.75rem',
          fontSize: '0.75rem',
          color: '#fff',
          boxShadow: '0 8px 16px rgba(0,0,0,0.5)',
          pointerEvents: 'none',
          zIndex: 2000,
          textAlign: 'center',
          maxWidth: '200px',
          whiteSpace: 'normal',
          backdropFilter: 'blur(4px)'
        }}>
          <p style={{ fontWeight: '700', marginBottom: '0.15rem', color: 'var(--color-primary-hover)' }}>{hoveredBar.value}</p>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.7rem' }}>{hoveredBar.label}</p>
        </div>
      )}
    </div>
  );
}
