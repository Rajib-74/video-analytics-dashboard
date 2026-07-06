import React, { useState, useEffect, useRef } from 'react';
import Navbar from './components/Navbar';
import VideoForm from './components/VideoForm';
import DateFilter from './components/DateFilter';
import MetricCards from './components/MetricCards';
import ProcessingCharts from './components/ProcessingCharts';
import ProcessedVideosTable from './components/ProcessedVideosTable';
import { videoApi } from './services/api';
import { AlertCircle, Film, CheckCircle2, X, Cpu } from 'lucide-react';

export default function App() {
  const [videos, setVideos] = useState([]);
  const [backendHealth, setBackendHealth] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  
  // Simulated processing dashboard states
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingProgress, setProcessingProgress] = useState(0);
  const [processingStepText, setProcessingStepText] = useState('');
  
  // Toast notifications state
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' });
  const toastTimeoutRef = useRef(null);

  // Edit Modal state
  const [editingVideo, setEditingVideo] = useState(null);
  const [editTitle, setEditTitle] = useState('');
  const [editUploadDate, setEditUploadDate] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editErrors, setEditErrors] = useState({});
  const [isUpdating, setIsUpdating] = useState(false);

  // Date range state tracker
  const [activeRange, setActiveRange] = useState({ startDate: '', endDate: '' });

  // ---------------------------------------------------------
  // DETERMINISTIC DUMMY METRICS GENERATOR
  // Generates consistent video analytics based on the video ID.
  // ---------------------------------------------------------
  const getMockMetrics = (video) => {
    // Generate a numerical seed from the video ID string
    let seed = 0;
    const idStr = video._id || '';
    for (let i = 0; i < idStr.length; i++) {
      seed += idStr.charCodeAt(i);
    }

    // Pseudo-random helper based on sine wave seed
    const random = (min, max, offset = 1) => {
      const x = Math.sin(seed + offset) * 10000;
      const r = x - Math.floor(x);
      return Math.floor(r * (max - min + 1)) + min;
    };

    const resolutions = ['1280×720', '1920×1080', '2560×1440', '3840×2160'];
    const resIndex = random(0, resolutions.length - 1, 3);
    
    // =========================================================================================
    // TODO: Implement actual video processing logic here
    // Extract duration, fps, resolution, frame count and file size
    // Replace dummy values with real analytics generated from the video
    // =========================================================================================
    return {
      duration: random(60, 1800, 1),      // between 60 and 1800 seconds
      fps: random(24, 60, 2),             // between 24 and 60
      resolution: resolutions[resIndex],  // choose from resolutions array
      fileSize: random(20, 500, 4),       // between 20 MB and 500 MB
      processingTime: random(1, 15, 5)    // between 1 and 15 seconds
    };
  };

  // Compute aggregate dashboard stats
  const getAggregateMetrics = (videoList) => {
    if (videoList.length === 0) {
      return {
        totalVideos: 0,
        avgDuration: 0,
        avgFps: 0,
        commonResolution: 'N/A',
        totalStorage: 0,
        avgProcessingTime: 0
      };
    }

    let totalDuration = 0;
    let totalFps = 0;
    let totalStorage = 0;
    let totalProcessingTime = 0;
    const resolutions = {};

    videoList.forEach((v) => {
      const mock = getMockMetrics(v);
      totalDuration += mock.duration;
      totalFps += mock.fps;
      totalStorage += mock.fileSize;
      totalProcessingTime += mock.processingTime;
      resolutions[mock.resolution] = (resolutions[mock.resolution] || 0) + 1;
    });

    let commonResolution = 'N/A';
    let maxCount = -1;
    Object.keys(resolutions).forEach((res) => {
      if (resolutions[res] > maxCount) {
        maxCount = resolutions[res];
        commonResolution = res;
      }
    });

    return {
      totalVideos: videoList.length,
      avgDuration: totalDuration / videoList.length,
      avgFps: totalFps / videoList.length,
      commonResolution,
      totalStorage,
      avgProcessingTime: totalProcessingTime / videoList.length
    };
  };

  // ---------------------------------------------------------
  // SIMULATED PROCESSING ANIMATION
  // ---------------------------------------------------------
  const runProcessingSimulation = () => {
    setIsProcessing(true);
    setProcessingProgress(0);
    setProcessingStepText('Initializing video pipeline...');

    const steps = [
      { progress: 20, text: 'Scanning directory dates...' },
      { progress: 40, text: 'Loading video metadata from storage...' },
      { progress: 65, text: 'Running frame analysis and codecs...' },
      { progress: 85, text: 'Generating chart plots...' },
      { progress: 100, text: 'Dashboard loaded.' }
    ];

    let currentStep = 0;
    const timer = setInterval(() => {
      if (currentStep < steps.length) {
        setProcessingProgress(steps[currentStep].progress);
        setProcessingStepText(steps[currentStep].text);
        currentStep++;
      } else {
        clearInterval(timer);
        setTimeout(() => {
          setIsProcessing(false);
        }, 300);
      }
    }, 250);
  };

  // 1. Show dynamic Toast notification
  const showToast = (message, type = 'success') => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    
    setToast({ show: true, message, type });
    
    toastTimeoutRef.current = setTimeout(() => {
      setToast((prev) => ({ ...prev, show: false }));
    }, 4000);
  };

  // 2. Fetch Video Listings (supports date filters)
  const loadVideos = async (start = '', end = '', silent = false) => {
    if (!silent) setIsLoading(true);
    try {
      const data = await videoApi.fetchVideos(start, end);
      setVideos(data);
    } catch (err) {
      console.error("Failed to load video list:", err);
      showToast(err.message || "Failed to retrieve video records.", "error");
    } finally {
      if (!silent) setIsLoading(false);
    }
  };

  // 3. Check Backend Connectivity
  const checkSystemHealth = async () => {
    const health = await videoApi.checkHealth();
    setBackendHealth(health);
  };

  // 4. CRUD: Handle New Upload Submission
  const handleUploadVideo = async (formData) => {
    try {
      const result = await videoApi.uploadVideo(formData);
      showToast(result.message || "Video published and processing initiated!", "success");
      // Reload video lists
      await loadVideos(activeRange.startDate, activeRange.endDate, true);
      // Run the processing animation to simulate indexing the new upload
      runProcessingSimulation();
    } catch (err) {
      throw err;
    }
  };

  // 5. CRUD: Handle Update Metadata Submission
  const handleUpdateMetadata = async (e) => {
    e.preventDefault();
    setEditErrors({});

    const tempErrors = {};
    if (!editTitle.trim()) {
      tempErrors.title = 'Title is required.';
    } else if (editTitle.trim().length < 3) {
      tempErrors.title = 'Title must be at least 3 characters.';
    }
    
    if (!editUploadDate) {
      tempErrors.uploadDate = 'Upload date is required.';
    }

    if (tempErrors.title || tempErrors.uploadDate) {
      setEditErrors(tempErrors);
      return;
    }

    setIsUpdating(true);
    try {
      const payload = {
        title: editTitle.trim(),
        uploadDate: editUploadDate,
        description: editDescription.trim()
      };
      
      const result = await videoApi.updateVideo(editingVideo._id, payload);
      showToast(result.message || "Metadata updated successfully!", "success");
      
      setVideos((prevVideos) =>
        prevVideos.map((v) => (v._id === editingVideo._id ? { ...v, ...payload } : v))
      );
      
      setEditingVideo(null);
    } catch (err) {
      console.error(err);
      if (err.validationErrors) {
        setEditErrors(err.validationErrors);
      } else {
        showToast(err.message || "Failed to update video info.", "error");
      }
    } finally {
      setIsUpdating(false);
    }
  };

  // 6. CRUD: Handle Deletion
  const handleDeleteVideo = async (id) => {
    try {
      const result = await videoApi.deleteVideo(id);
      showToast(result.message || "Video asset removed successfully.", "success");
      setVideos((prevVideos) => prevVideos.filter((v) => v._id !== id));
    } catch (err) {
      console.error(err);
      showToast(err.message || "Failed to delete video.", "error");
    }
  };

  // 7. Date Range Filter & Process Handlers
  const handleDateFilter = (startDate, endDate) => {
    setActiveRange({ startDate, endDate });
    loadVideos(startDate, endDate);
    // Run simulated processing steps
    runProcessingSimulation();
    showToast(`Simulating video metrics generation for range: ${startDate || 'Any'} to ${endDate || 'Any'}`);
  };

  const handleClearFilters = () => {
    setActiveRange({ startDate: '', endDate: '' });
    loadVideos('', '');
    runProcessingSimulation();
    showToast("Filters reset. Analyzing complete video archives.");
  };

  // Open Edit Modal Portal
  const openEditModal = (video) => {
    setEditingVideo(video);
    setEditTitle(video.title);
    setEditUploadDate(video.uploadDate);
    setEditDescription(video.description || '');
    setEditErrors({});
  };

  // INITIAL SETUP
  useEffect(() => {
    checkSystemHealth();
    loadVideos().then(() => {
      // Run initial load animation
      runProcessingSimulation();
    });
    
    const healthInterval = setInterval(checkSystemHealth, 15000);
    return () => clearInterval(healthInterval);
  }, []);

  // Background Poller for real-time status updates
  useEffect(() => {
    const hasUnfinishedAssets = videos.some(
      (v) => v.status === 'pending' || v.status === 'processing'
    );

    if (hasUnfinishedAssets) {
      const poller = setInterval(() => {
        loadVideos(activeRange.startDate, activeRange.endDate, true);
      }, 4000);
      
      return () => clearInterval(poller);
    }
  }, [videos, activeRange]);

  const dashboardMetrics = getAggregateMetrics(videos);

  return (
    <div>
      {/* Premium Top Navigation */}
      <Navbar health={backendHealth} />

      <main className="app-container">
        
        {/* Core Hero Dashboard Title */}
        <div className="glass-panel hero-card">
          <h1 className="hero-title">Video Processing Metrics Dashboard</h1>
          <p className="hero-desc">
            Analyze uploaded videos and visualize processing insights through interactive metrics and charts.
          </p>
        </div>

        {/* Control Center: Forms & Date Range Search */}
        <div className="controls-wrapper">
          <div>
            <VideoForm onUploadSuccess={handleUploadVideo} />
          </div>
          <div>
            <DateFilter onFilter={handleDateFilter} onClear={handleClearFilters} />
          </div>
        </div>

        {/* Dashboard Content Display */}
        {isLoading ? (
          <div style={{ textAlign: 'center', padding: '5rem 0' }}>
            <div className="pulse-spinner" style={{ margin: '0 auto 1rem auto' }}></div>
            <p style={{ color: 'var(--text-secondary)' }}>Loading catalog archives...</p>
          </div>
        ) : isProcessing ? (
          /* High Fidelity Glassmorphic Processing Simulation Loading Bar */
          <div className="glass-panel" style={{
            padding: '3rem 2rem',
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '1.5rem',
            marginTop: '2rem'
          }}>
            <div style={{
              width: '80px',
              height: '80px',
              borderRadius: '50%',
              background: 'rgba(139, 92, 246, 0.1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--color-primary-hover)',
              animation: 'spin 2s infinite linear'
            }}>
              <Cpu size={32} />
            </div>
            
            <div style={{ width: '100%', maxWidth: '500px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '0.5rem', color: 'var(--text-secondary)' }}>
                <span>{processingStepText}</span>
                <span style={{ fontWeight: '700' }}>{processingProgress}%</span>
              </div>
              <div style={{
                width: '100%',
                height: '8px',
                background: 'rgba(255,255,255,0.05)',
                borderRadius: '10px',
                overflow: 'hidden',
                border: '1px solid var(--border-color)'
              }}>
                <div style={{
                  width: `${processingProgress}%`,
                  height: '100%',
                  background: 'linear-gradient(90deg, var(--color-primary) 0%, #06b6d4 100%)',
                  borderRadius: '10px',
                  transition: 'width 0.25s ease-out',
                  boxShadow: '0 0 10px rgba(139, 92, 246, 0.5)'
                }}></div>
              </div>
            </div>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
              Simulating video processing metrics generation...
            </p>
          </div>
        ) : (
          /* Loaded Dashboard View */
          <div style={{ marginTop: '2rem' }}>
            {/* KPI Cards Row */}
            <MetricCards metrics={dashboardMetrics} />

            {/* Visualizations Grid */}
            <ProcessingCharts videos={videos} getMetrics={getMockMetrics} />

            {/* Processed Videos Table */}
            <ProcessedVideosTable
              videos={videos}
              getMetrics={getMockMetrics}
              onPlay={() => {}} // Local playback handoff handled inside component
              onEdit={openEditModal}
              onDelete={handleDeleteVideo}
            />
          </div>
        )}
      </main>

      {/* PORTAL GLASS METADATA EDIT MODAL */}
      {editingVideo && (
        <div className="modal-overlay" onClick={() => setEditingVideo(null)}>
          <div className="glass-panel modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-title">
              <Film size={20} className="text-primary" />
              <span>Edit Asset Metadata</span>
              <button 
                onClick={() => setEditingVideo(null)} 
                style={{ 
                  marginLeft: 'auto', 
                  background: 'transparent', 
                  border: 'none', 
                  color: 'var(--text-secondary)',
                  cursor: 'pointer' 
                }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleUpdateMetadata}>
              <div className="form-group">
                <label className="form-label" htmlFor="editTitle">Video Title</label>
                <input
                  type="text"
                  id="editTitle"
                  className="form-input"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                />
                {editErrors.title && (
                  <div className="error-text">
                    <AlertCircle size={12} />
                    {editErrors.title}
                  </div>
                )}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="editUploadDate">Upload Date</label>
                <input
                  type="date"
                  id="editUploadDate"
                  className="form-input"
                  value={editUploadDate}
                  onChange={(e) => setEditUploadDate(e.target.value)}
                />
                {editErrors.uploadDate && (
                  <div className="error-text">
                    <AlertCircle size={12} />
                    {editErrors.uploadDate}
                  </div>
                )}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="editDescription">Description</label>
                <textarea
                  id="editDescription"
                  className="form-textarea"
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                />
                {editErrors.description && (
                  <div className="error-text">
                    <AlertCircle size={12} />
                    {editErrors.description}
                  </div>
                )}
              </div>

              <div style={{ display: 'flex', gap: '1rem', marginTop: '1.5rem' }}>
                <button
                  type="button"
                  className="btn btn-secondary"
                  style={{ width: 'auto' }}
                  onClick={() => setEditingVideo(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ flex: 1 }}
                  disabled={isUpdating}
                >
                  {isUpdating ? (
                    <>
                      <span className="button-spinner"></span>
                      Saving...
                    </>
                  ) : (
                    'Save Metadata Changes'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* FLOATING ACTION TOAST ALERTS */}
      <div className={`toast ${toast.show ? 'show' : ''} ${toast.type === 'error' ? 'toast-error' : 'toast-success'}`}>
        {toast.type === 'error' ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
        <span>{toast.message}</span>
      </div>
    </div>
  );
}
