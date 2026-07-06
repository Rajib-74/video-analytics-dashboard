// Setup API Base URL using Vite environment variables with a local fallback
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

/**
 * Custom error class to propagate structured backend error responses to the UI.
 */
export class ApiError extends Error {
  constructor(message, status, validationErrors = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.validationErrors = validationErrors;
  }
}

/**
 * General helper to parse and handle HTTP fetch responses.
 */
async function handleResponse(response) {
  const contentType = response.headers.get('content-type');
  let data = null;
  
  if (contentType && contentType.includes('application/json')) {
    data = await response.json();
  } else {
    data = await response.text();
  }

  if (!response.ok) {
    const errorMessage = data?.error || data?.message || 'Something went wrong';
    const validationErrors = data?.validation_errors || null;
    throw new ApiError(errorMessage, response.status, validationErrors);
  }

  return data;
}

/**
 * Video Vault API client wrapper.
 */
export const videoApi = {
  /**
   * GET /api/videos - Fetches all videos or filters by date range
   */
  async fetchVideos(startDate = '', endDate = '') {
    const params = new URLSearchParams();
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);

    const queryString = params.toString() ? `?${params.toString()}` : '';
    const response = await fetch(`${API_BASE_URL}/videos${queryString}`);
    return handleResponse(response);
  },

  /**
   * GET /api/videos/:id - Fetches a single video record
   */
  async fetchVideoById(id) {
    const response = await fetch(`${API_BASE_URL}/videos/${id}`);
    return handleResponse(response);
  },

  /**
   * POST /api/videos - Uploads file (multipart/form-data) and text metadata
   */
  async uploadVideo(formData) {
    const response = await fetch(`${API_BASE_URL}/videos`, {
      method: 'POST',
      body: formData // Fetch sets boundary automatically when receiving FormData
    });
    return handleResponse(response);
  },

  /**
   * PUT /api/videos/:id - Updates metadata fields (application/json)
   */
  async updateVideo(id, payload) {
    const response = await fetch(`${API_BASE_URL}/videos/${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });
    return handleResponse(response);
  },

  /**
   * DELETE /api/videos/:id - Deletes video and associated file
   */
  async deleteVideo(id) {
    const response = await fetch(`${API_BASE_URL}/videos/${id}`, {
      method: 'DELETE'
    });
    return handleResponse(response);
  },

  /**
   * GET /health - Checks backend status connectivity
   */
  async checkHealth() {
    try {
      const response = await fetch(`${API_BASE_URL.replace('/api', '')}/health`);
      if (response.ok) {
        return await response.json();
      }
      return { status: 'unhealthy', database_connected: false };
    } catch (e) {
      return { status: 'offline', database_connected: false };
    }
  }
};
