import React, { useState } from 'react';
import { Play, Edit2, Trash2, Calendar, HardDrive, Cpu, Film, Minimize2 } from 'lucide-react';

export default function ProcessedVideosTable({ videos, getMetrics, onPlay, onEdit, onDelete }) {
  const [activePlayerVideo, setActivePlayerVideo] = useState(null);

  const handlePlayVideo = (video) => {
    setActivePlayerVideo(video);
    onPlay && onPlay(video);
  };

  return (
    <div className="glass-panel" style={{ padding: '1.25rem', marginTop: '2rem' }}>
      <h3 style={{
        fontSize: '1.15rem',
        marginBottom: '1rem',
        borderBottom: '1px solid var(--border-color)',
        paddingBottom: '0.75rem',
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem'
      }}>
        <Film size={18} className="text-primary" />
        Detailed Video Analytics & Catalog
      </h3>

      {/* Floating/Inline HTML5 Video Player Container if playing */}
      {activePlayerVideo && (
        <div className="glass-panel" style={{
          padding: '1rem',
          marginBottom: '1.5rem',
          border: '1px solid var(--border-glow)',
          background: 'rgba(11, 15, 25, 0.9)',
          position: 'relative'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
            <span style={{ fontSize: '0.9rem', fontWeight: '700', color: 'var(--color-primary-hover)' }}>
              Now Playing: {activePlayerVideo.title}
            </span>
            <button
              onClick={() => setActivePlayerVideo(null)}
              className="btn btn-secondary"
              style={{ padding: '0.25rem 0.5rem', width: 'auto', display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.8rem' }}
            >
              <Minimize2 size={12} />
              Close Player
            </button>
          </div>
          <video
            src={activePlayerVideo.s3Url}
            controls
            autoPlay
            style={{
              width: '100%',
              maxHeight: '400px',
              borderRadius: '8px',
              background: '#000'
            }}
          />
        </div>
      )}

      {/* Responsive Table Wrapper */}
      <div style={{ width: '100%', overflowX: 'auto' }}>
        <table style={{
          width: '100%',
          borderCollapse: 'collapse',
          textAlign: 'left',
          fontSize: '0.875rem'
        }}>
          <thead>
            <tr style={{
              borderBottom: '2px solid var(--border-color)',
              color: 'var(--text-secondary)'
            }}>
              <th style={{ padding: '0.75rem 0.5rem', fontWeight: '700' }}>Video Detail</th>
              <th style={{ padding: '0.75rem 0.5rem', fontWeight: '700' }}>Resolution</th>
              <th style={{ padding: '0.75rem 0.5rem', fontWeight: '700' }}>FPS</th>
              <th style={{ padding: '0.75rem 0.5rem', fontWeight: '700' }}>Duration</th>
              <th style={{ padding: '0.75rem 0.5rem', fontWeight: '700' }}>File Size</th>
              <th style={{ padding: '0.75rem 0.5rem', fontWeight: '700' }}>Proc. Time</th>
              <th style={{ padding: '0.75rem 0.5rem', fontWeight: '700' }}>Storage</th>
              <th style={{ padding: '0.75rem 0.5rem', fontWeight: '700', textAlign: 'center' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {videos.map((video) => {
              const metrics = getMetrics(video);
              return (
                <tr
                  key={video._id}
                  style={{
                    borderBottom: '1px solid var(--border-color)',
                    transition: 'background 0.2s'
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.02)'}
                  onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                >
                  {/* Title & Date */}
                  <td style={{ padding: '1rem 0.5rem' }}>
                    <div style={{ fontWeight: '600', color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
                      {video.title}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      <Calendar size={10} />
                      {video.uploadDate}
                    </div>
                  </td>
                  {/* Resolution */}
                  <td style={{ padding: '1rem 0.5rem' }}>{metrics.resolution}</td>
                  {/* FPS */}
                  <td style={{ padding: '1rem 0.5rem' }}>{metrics.fps} FPS</td>
                  {/* Duration */}
                  <td style={{ padding: '1rem 0.5rem' }}>{metrics.duration}s</td>
                  {/* File Size */}
                  <td style={{ padding: '1rem 0.5rem' }}>{metrics.fileSize} MB</td>
                  {/* Processing Time */}
                  <td style={{ padding: '1rem 0.5rem', color: '#f87171', fontWeight: '600' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <Cpu size={12} />
                      {metrics.processingTime.toFixed(1)}s
                    </div>
                  </td>
                  {/* Storage Indicator */}
                  <td style={{ padding: '1rem 0.5rem' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.75rem', background: 'rgba(255,255,255,0.03)', padding: '0.2rem 0.4rem', borderRadius: '4px', border: '1px solid var(--border-color)' }}>
                      <HardDrive size={10} />
                      {video.storageType === 'local' ? 'Local' : 'S3 Bucket'}
                    </div>
                  </td>
                  {/* Actions Column */}
                  <td style={{ padding: '1rem 0.5rem', textAlign: 'center' }}>
                    <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'center' }}>
                      {video.status === 'completed' || video.status === 'processing' ? (
                        <button
                          className="btn btn-edit-outline"
                          style={{ padding: '0.35rem 0.6rem', fontSize: '0.75rem', width: 'auto' }}
                          onClick={() => handlePlayVideo(video)}
                          title="Stream Video"
                        >
                          <Play size={12} fill="currentColor" />
                          Play
                        </button>
                      ) : null}
                      <button
                        className="btn btn-secondary"
                        style={{ padding: '0.35rem 0.6rem', fontSize: '0.75rem', width: 'auto', border: '1px solid rgba(255,255,255,0.08)' }}
                        onClick={() => onEdit(video)}
                        title="Edit Info"
                      >
                        <Edit2 size={12} />
                      </button>
                      <button
                        className="btn btn-danger-outline"
                        style={{ padding: '0.35rem 0.6rem', fontSize: '0.75rem', width: 'auto' }}
                        onClick={() => {
                          if (confirm(`Are you sure you want to permanently delete the video "${video.title}"?`)) {
                            onDelete(video._id);
                          }
                        }}
                        title="Delete Lecture"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
