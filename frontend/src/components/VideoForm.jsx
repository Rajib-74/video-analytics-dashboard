import React, { useState, useRef } from 'react';
import { UploadCloud, FileVideo, AlertCircle, Sparkles } from 'lucide-react';

export default function VideoForm({ onUploadSuccess }) {
  const [title, setTitle] = useState('');
  const [uploadDate, setUploadDate] = useState(new Date().toISOString().split('T')[0]); // defaults to today
  const [description, setDescription] = useState('');
  const [file, setFile] = useState(null);
  
  // Validation and status states
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');
  const [dragActive, setDragActive] = useState(false);
  
  const fileInputRef = useRef(null);

  // File size limit: 100 MB
  const MAX_FILE_SIZE = 100 * 1024 * 1024;
  const ALLOWED_EXTENSIONS = ['mp4', 'avi', 'mov', 'mkv', 'webm'];

  const validateForm = () => {
    const tempErrors = {};
    if (!title.trim()) {
      tempErrors.title = 'Video title is required.';
    } else if (title.trim().length < 3) {
      tempErrors.title = 'Title must be at least 3 characters.';
    } else if (title.trim().length > 100) {
      tempErrors.title = 'Title cannot exceed 100 characters.';
    }

    if (!uploadDate) {
      tempErrors.uploadDate = 'Upload date is required.';
    }

    if (!file) {
      tempErrors.file = 'Please select or drop a video file.';
    }

    if (description && description.length > 500) {
      tempErrors.description = 'Description cannot exceed 500 characters.';
    }

    setErrors(tempErrors);
    return Object.keys(tempErrors).length === 0;
  };

  const handleFileChange = (selectedFile) => {
    if (!selectedFile) return;

    const extension = selectedFile.name.split('.').pop().toLowerCase();
    const tempErrors = { ...errors };

    // Validate extension
    if (!ALLOWED_EXTENSIONS.includes(extension)) {
      tempErrors.file = 'Unsupported format. Please upload MP4, AVI, MOV, MKV, or WEBM.';
      setErrors(tempErrors);
      setFile(null);
      return;
    }

    // Validate file size
    if (selectedFile.size > MAX_FILE_SIZE) {
      tempErrors.file = 'File size exceeds maximum permitted limit of 100 MB.';
      setErrors(tempErrors);
      setFile(null);
      return;
    }

    // Auto-fill title from filename if empty
    if (!title) {
      const fileNameWithoutExtension = selectedFile.name.substring(0, selectedFile.name.lastIndexOf('.'));
      // Clean up filename (replace hyphens/underscores with spaces)
      setTitle(fileNameWithoutExtension.replace(/[-_]/g, ' ').substring(0, 100));
    }

    // Clear file error and set file
    delete tempErrors.file;
    setErrors(tempErrors);
    setFile(selectedFile);
  };

  // Drag & Drop handlers
  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileChange(e.dataTransfer.files[0]);
    }
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setServerError('');

    if (!validateForm()) return;

    setIsSubmitting(true);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('title', title.trim());
    formData.append('uploadDate', uploadDate);
    formData.append('description', description.trim());

    try {
      await onUploadSuccess(formData);
      
      // Reset Form State
      setTitle('');
      setUploadDate(new Date().toISOString().split('T')[0]);
      setDescription('');
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
    } catch (err) {
      console.error(err);
      if (err.validationErrors) {
        setErrors(err.validationErrors);
      } else {
        setServerError(err.message || 'Failed to upload video asset.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="glass-panel control-panel" style={{ height: '100%' }}>
      <h3 style={{ marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <Sparkles size={18} className="text-primary" />
         Upload Video for Processing
      </h3>

      {serverError && (
        <div style={{
          background: 'rgba(239,68,68,0.1)',
          border: '1px solid rgba(239,68,68,0.2)',
          color: '#f87171',
          padding: '0.75rem',
          borderRadius: '8px',
          marginBottom: '1rem',
          fontSize: '0.875rem',
          display: 'flex',
          gap: '0.5rem',
          alignItems: 'center'
        }}>
          <AlertCircle size={16} />
          {serverError}
        </div>
      )}

      <form onSubmit={handleFormSubmit}>
        {/* Title Input */}
        <div className="form-group">
          <label className="form-label" htmlFor="title">Video Title</label>
          <input
            type="text"
            id="title"
            placeholder="e.g. Introduction to React Context API"
            className="form-input"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (errors.title) setErrors({ ...errors, title: null });
            }}
          />
          {errors.title && (
            <div className="error-text">
              <AlertCircle size={12} />
              {errors.title}
            </div>
          )}
        </div>

        {/* Upload Date Input */}
        <div className="form-group">
          <label className="form-label" htmlFor="uploadDate">Upload Date</label>
          <input
            type="date"
            id="uploadDate"
            className="form-input"
            value={uploadDate}
            onChange={(e) => {
              setUploadDate(e.target.value);
              if (errors.uploadDate) setErrors({ ...errors, uploadDate: null });
            }}
          />
          {errors.uploadDate && (
            <div className="error-text">
              <AlertCircle size={12} />
              {errors.uploadDate}
            </div>
          )}
        </div>

        {/* Description Textarea */}
        <div className="form-group">
          <label className="form-label" htmlFor="description">Description (Optional)</label>
          <textarea
            id="description"
            placeholder="Provide a detailed outline or notes for this video lecture..."
            className="form-textarea"
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              if (errors.description) setErrors({ ...errors, description: null });
            }}
          />
          {errors.description && (
            <div className="error-text">
              <AlertCircle size={12} />
              {errors.description}
            </div>
          )}
        </div>

        {/* Drag & Drop Zone */}
        <div className="form-group">
          <label className="form-label">Video File (Max 100MB)</label>
          <div
            className={`upload-dropzone ${dragActive ? 'active' : ''}`}
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current && fileInputRef.current.click()}
          >
            <input
              type="file"
              ref={fileInputRef}
              style={{ display: 'none' }}
              accept="video/mp4,video/avi,video/mov,video/mkv,video/webm"
              onChange={(e) => e.target.files && handleFileChange(e.target.files[0])}
            />
            
            <div className="upload-icon-container">
              <UploadCloud size={24} />
            </div>

            <p style={{ fontWeight: '600', fontSize: '0.95rem', marginBottom: '0.25rem' }}>
              Drag & drop video here or <span className="text-primary-hover" style={{ textDecoration: 'underline' }}>browse</span>
            </p>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem' }}>
              Supports MP4, AVI, MOV, MKV, WEBM
            </p>

            {file && (
              <div className="upload-file-info">
                <FileVideo size={14} />
                <span style={{ fontWeight: '500' }}>{file.name}</span>
                <span style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>
                  ({(file.size / (1024 * 1024)).toFixed(1)} MB)
                </span>
              </div>
            )}
          </div>
          {errors.file && (
            <div className="error-text">
              <AlertCircle size={12} />
              {errors.file}
            </div>
          )}
        </div>

        {/* Upload Submit Button */}
        <button
          type="submit"
          className="btn btn-primary"
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <>
              <span className="button-spinner"></span>
              Uploading Asset...
            </>
          ) : (
            <>
              <UploadCloud size={16} />
              Publish Video Lecture
            </>
          )}
        </button>
      </form>
    </div>
  );
}
