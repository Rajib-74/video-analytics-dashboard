import React, { useState } from 'react';
import { Cpu, RotateCcw } from 'lucide-react';

export default function DateFilter({ onFilter, onClear }) {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    onFilter(startDate, endDate);
  };

  const handleClear = () => {
    setStartDate('');
    setEndDate('');
    onClear();
  };

  return (
    <div className="glass-panel control-panel">
      <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <Cpu size={18} className="text-primary" />
        Video Processing Controller
      </h3>
      <form onSubmit={handleSubmit}>
        <div className="date-filter-grid">
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" htmlFor="startDate">Start Date</label>
            <input
              type="date"
              id="startDate"
              className="form-input"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" htmlFor="endDate">End Date</label>
            <input
              type="date"
              id="endDate"
              className="form-input"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>
        </div>
        <div className="date-actions">
          <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
            <Cpu size={16} />
            Process Videos
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleClear}
            style={{ width: 'auto' }}
            title="Reset Filters"
          >
            <RotateCcw size={16} />
            Reset
          </button>
        </div>
      </form>
    </div>
  );
}
