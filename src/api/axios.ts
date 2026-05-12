import axios, { AxiosError } from 'axios';
import type { ApiError } from '../types';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('admin_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  // Inject cluster_id so every request is automatically scoped.
  // Master Admin stores 'both'; in that case no header is sent and the backend
  // returns cross-cluster data. Moderators always have a single cluster_id.
  const clusterId = localStorage.getItem('admin_cluster_id');
  if (clusterId && clusterId !== 'both') {
    config.headers['X-Cluster-ID'] = clusterId;
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const apiError: ApiError = {
      message: (error.response?.data as { message?: string })?.message ?? error.message,
      code: (error.response?.data as { code?: string })?.code,
      status: error.response?.status ?? 0,
    };

    if (apiError.status === 401) {
      localStorage.removeItem('admin_token');
      localStorage.removeItem('admin_cluster_id');
      window.location.href = '/login';
    }

    return Promise.reject(apiError);
  }
);

export default api;
