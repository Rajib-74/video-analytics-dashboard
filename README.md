# VideoVault: Production-Ready Video Analytics & Metrics Dashboard

Welcome to **VideoVault**! This is a complete, production-ready, industry-standard web application designed to analyze uploaded course video assets and present processing metrics. It features a modern **React.js** frontend and a robust **Flask (Python)** backend, integrated with **MongoDB Atlas** for database persistence and **AWS S3** for secure, high-capacity file hosting.

To ensure a seamless development experience, the application is engineered with an **automatic offline fallback**. If S3 or MongoDB Atlas credentials are not configured, the backend automatically saves files to your local hard drive and runs an in-memory database, allowing the entire suite (including video streaming, simulated background analysis, and date-range filters) to work **100% out of the box**!

---

## 1. Project Architecture & Extensible Design

This project uses a modern, decoupled client-server architecture:

```
┌─────────────────────────────────┐
│        React Frontend           │
│    (Port 5173 - Client UI)      │
└────────────────┬────────────────┘
                 │
                 │ HTTP REST API Requests (CORS Enabled)
                 ▼
┌─────────────────────────────────┐
│         Flask Backend           │
│    (Port 5000 - API Server)     │
└────────┬───────────────┬────────┘
         │               │
         │ Save Metadata │ Stream / Upload Video File
         ▼               ▼
┌────────────────┐     ┌────────────────────────────────────────────────────────┐
│ MongoDB Atlas  │     │                      AWS S3 Bucket                     │
│ (Cloud NoSQL)  │     │ (Cloud File Storage - falls back to local /uploads/ )  │
└────────────────┘     └────────────────────────────────────────────────────────┘
```

### Video Processing Metrics Dashboard
The main feature is the **Video Processing Metrics Dashboard**, which provides real-time processing analytics and visual insights:
1. **Interactive KPI Metrics Cards**:
   - **Total Videos Processed**: Total videos retrieved within the selected date range.
   - **Average Duration**: Mean duration in seconds.
   - **Average FPS**: Mean frames per second of the filtered videos.
   - **Common Resolution**: The resolution configuration found most frequently.
   - **Total Storage Used**: Total files size aggregated in Megabytes (MB) or Gigabytes (GB).
   - **Average Processing Time**: Average transcoding execution time in seconds.
2. **Interactive SVG Visualization Charts**:
   - **Bar Chart (Video Durations)**: Displays duration in seconds for each video.
   - **Bar Chart (File Size)**: Displays the file size of each video in MB.
   - **Line Chart (Processing Time)**: Shows processing speeds per video.
   - **Pie Chart (Resolution Distribution)**: Color-coded donut chart highlighting proportions of formats (`720p`, `1080p`, `1440p`, `2160p`).
3. **Simulated Processing Pipeline**:
   - Clicking **Process Videos** launches a loading sequence with a progress bar, simulating codec extraction, video index scanning, and chart plotting before displaying the updated analytics dashboard.

---

## 2. Developer Extensibility: Future Real Video Processing

To implement real, non-simulated video processing (e.g. using `ffmpeg` or `opencv` to extract duration, fps, resolution, and frame counts):

### A. React Frontend Hook (`frontend/src/App.jsx`)
In `App.jsx`, look for the `TODO` marker in the `getMockMetrics` function:
```javascript
// =========================================================================================
// TODO: Implement actual video processing logic here
// Extract duration, fps, resolution, frame count and file size
// Replace dummy values with real analytics generated from the video
// =========================================================================================
```
When real metadata extraction is implemented in the backend database schema, another developer can simply hook the values directly from `video.metadata.duration`, `video.metadata.fps`, and `video.metadata.resolution` instead of invoking the deterministic random generator.

### B. Flask Backend Hook (`backend/app/services/video_processor.py`)
In `video_processor.py`, replace the `time.sleep(5)` simulation block with actual `ffmpeg` subprocess operations:
```python
import subprocess
import json

def get_real_video_metadata(filepath):
    # Probes video files using ffprobe
    cmd = f"ffprobe -v error -select_streams v:0 -show_entries stream=width,height,avg_frame_rate,duration -of json {filepath}"
    result = subprocess.run(cmd, shell=True, capture_output=True, text=True)
    metadata = json.loads(result.stdout)
    # Parse width, height, FPS, and duration
    ...
```

---

## 3. Directory Structure

This project follows strict, industry-standard practices, segregating frontend and backend code:

```
d:\Internship\
├── backend\
│   ├── app\
│   │   ├── __init__.py         # Flask App Factory initialization (CORS, file routes)
│   │   ├── config.py           # Validates and loads Environment variables
│   │   ├── db.py               # MongoDB Atlas connection manager & query indexing
│   │   ├── models\
│   │   │   ├── __init__.py
│   │   │   └── video.py        # Video Schema mapper & CRUD database operations
│   │   ├── routes\
│   │   │   ├── __init__.py
│   │   │   └── videos.py       # REST API endpoints (GET, POST, PUT, DELETE, Range search)
│   │   ├── services\
│   │   │   ├── __init__.py
│   │   │   ├── s3_service.py   # Handles S3 upload & delete (with local fallback)
│   │   │   └── video_processor.py # Pluggable background task worker simulator
│   │   └── utils\
│   │       ├── __init__.py
│   │       └── validators.py   # Validates files, extensions, and YYYY-MM-DD dates
│   ├── .env.example            # Environment variables configuration template
│   ├── requirements.txt        # Backend package dependencies
│   └── run.py                  # Server entry point script
└── frontend\
    ├── src\
    │   ├── components\
    │   │   ├── DateFilter.jsx  # Start-End date range search selector
    │   │   ├── Navbar.jsx      # Navigation bar showing MongoDB and S3 connection status
    │   │   ├── VideoForm.jsx   # Form supporting metadata entries & drag-and-drop uploads
    │   │   ├── MetricCards.jsx # KPI analytics displays
    │   │   ├── ProcessingCharts.jsx # Interactive custom SVG chart rendering elements
    │   │   └── ProcessedVideosTable.jsx # Detailed table of uploads, containing Play/Edit/Delete actions
    │   ├── services\
    │   │   └── api.js          # Fetch wrapper matching REST APIs & health checkpoints
    │   ├── styles\
    │   │   └── index.css       # Custom dark-mode glassmorphism design styles
    │   ├── App.jsx             # App layout coordinating state, notifications & edit modals
    │   └── main.jsx            # React root mount entrypoint
    ├── .env.example            # Frontend environment variable template
    ├── package.json            # React, Vite, and lucide icon dependencies
    └── vite.config.js          # Vite server configurations
```

---

## 4. Local Setup Guide

### 1. Prerequisites
- **Python 3.8+** installed on your system.
- **Node.js 18+** installed on your system.

### 2. Backend Setup
1. Open a terminal and navigate to the `backend/` directory:
   ```bash
   cd backend
   ```
2. Create a `.env` file from the template:
   ```bash
   copy .env.example .env
   ```
   *(Note: You can leave these variables blank to test the application in full **Local Offline Fallback Mode**! If you want to connect to your live databases, enter your MongoDB Atlas URI connection string, and AWS S3 API keys).*
3. Create a python virtual environment and activate it:
   ```bash
   python -m venv venv
   # On Windows (PowerShell):
   .\venv\Scripts\Activate.ps1
   # On Linux/MacOS:
   source venv/bin/activate
   ```
4. Install all python dependencies:
   ```bash
   pip install -r requirements.txt
   ```
5. Run the backend server:
   ```bash
   python run.py
   ```
   The backend server will launch and listen on **`http://localhost:5000`**.

### 3. Frontend Setup
1. Open a new terminal and navigate to the `frontend/` directory:
   ```bash
   cd frontend
   ```
2. Create a `.env` file from the template:
   ```bash
   copy .env.example .env
   ```
3. Install package dependencies:
   ```bash
   npm install
   ```
4. Launch the frontend React dev server:
   ```bash
   npm run dev
   ```
   The Vite client will launch and run on **`http://localhost:5173`**.

Open your browser and navigate to `http://localhost:5173` to explore **VideoVault**!
