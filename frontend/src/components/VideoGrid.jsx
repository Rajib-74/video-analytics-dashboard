import React from 'react';
import { Calendar, Trash2, Edit2, Play, AlertOctagon, HelpCircle, HardDrive } from 'lucide-react';

export default function VideoGrid({ videos, onDelete, onEdit }) {
  
  const getStatusBadge = (status) => {
    switch (status) {
      case 'pending':
        return <span className="status-badge status-pending">Pending</span>;
      case 'processing':
        return (
          <span className="status-badge status-processing">
            <span className="button-spinner" style={{ width: '10px', height: '10px', borderWidth: '1px' }}></span>
            Processing
          </span>
        );
      case 'completed':
        return <span className="status-badge status-completed">Ready</span>;
      case 'failed':
        return <span className="status-badge status-failed">Failed</span>;
      default:
        return <span className="status-badge">{status}</span>;
    }
  };

  if (!videos || videos.length === 0) {
    return (
      <div className="glass-panel empty-state">
        <HelpCircle size={48} className="empty-icon" />
        <h3 className="empty-title">No Video Lectures Published</h3>
        <p className="empty-desc">
          Get started by uploading your first course lecture using the publisher panel above.
          You can provide tags, descriptions, and view processing statuses in real-time.
        </p>
      </div>
    );
  }

  return (
    <div className="video-grid">
      {videos.map((video) => (
        <div key={video._id} className="glass-panel video-card">
          {/* Card Media Section */}
          <div className="card-media-wrapper">
            {video.status === 'completed' ? (
              <video
                src={video.s3Url}
                controls
                preload="metadata"
                className="card-video"
                poster={video.metadata?.thumbnailUrl || ""}
              />
            ) : video.status === 'processing' || video.status === 'pending' ? (
              <div className="card-placeholder-bg">
                <div className="pulse-spinner"></div>
                <p style={{ fontWeight: '600', color: 'var(--text-primary)', fontSize: '0.9rem' }}>
                  Processing Video Assets
                </p>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '0.25rem' }}>
                  Applying HLS Transcoding & Thumbnailing...
                </p>
              </div>
            ) : (
              <div className="card-placeholder-bg" style={{ background: 'rgba(239, 68, 68, 0.05)' }}>
                <AlertOctagon size={36} style={{ color: 'var(--color-danger)', marginBottom: '0.5rem' }} />
                <p style={{ fontWeight: '600', color: 'var(--color-danger)', fontSize: '0.9rem' }}>
                  Processing Failed
                </p>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: '0.25rem' }}>
                  File might be corrupted or incompatible.
                </p>
              </div>
            )}
          </div>

          {/* Card Context Body */}
          <div className="card-content">
            <div className="card-header-row">
              <h4 className="video-title" title={video.title}>{video.title}</h4>
              {getStatusBadge(video.status)}
            </div>

            <p className="video-desc">
              {video.description || (
                <span style={{ fontStyle: 'italic', color: 'var(--text-muted)' }}>
                  No description provided.
                </span>
              )}
            </p>

            {/* Details Row */}
            <div className="card-details-footer">
              <div className="detail-item">
                <Calendar size={12} />
                <span>Upload Date: {video.uploadDate}</span>
              </div>
              
              {video.status === 'completed' && video.metadata?.duration && (
                <div className="detail-item">
                  <Play size={10} />
                  <span>Duration: {video.metadata.duration}s</span>
                </div>
              )}
              
              <div className="detail-item" title={`Key: ${video.s3Key}`}>
                <HardDrive size={12} />
                <span>{video.storageType === 'local' ? 'Local File' : 'AWS S3'}</span>
              </div>
            </div>

            {/* Actions Control Row */}
            <div className="card-actions-row">
              <button
                className="btn btn-edit-outline"
                style={{ flex: 1 }}
                onClick={() => onEdit(video)}
              >
                <Edit2 size={12} />
                Edit Info
              </button>
              
              <button
                className="btn btn-danger-outline"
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
          </div>
        </div>
      ))}
    </div>
  );
}
