// src/services/api.js
import axios from 'axios';

/**
 * Instance axios tunggal untuk SELURUH aplikasi.
 * Semua service (authService, employeeService, dst) pakai instance ini.
 *
 * Set VITE_API_BASE_URL di .env, contoh:
 *   VITE_API_BASE_URL=http://localhost:8000/api/v1
 */
const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

const api = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
  // withCredentials: true, // aktifkan jika pakai Laravel Sanctum cookie-based
});

/* ---------- Request interceptor: attach token ---------- */
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  // Jika mengirim FormData, biarkan Axios mengatur
  // Content-Type beserta multipart boundary secara otomatis.
  if (config.data instanceof FormData) {
    config.headers.delete('Content-Type');
  }

  return config;
});

/* ---------- Response interceptor: handle 401 ---------- */
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);

export default api;

/* ============================================================
 * BACKWARD COMPATIBILITY
 * File lama meng-import: `import { api } from '../services/api'`
 * Kita pertahankan export `api` agar tidak ada import yang rusak.
 * TAPI: fungsi di bawah ini akan di-deprecate — pindah ke service modul.
 * ============================================================ */
export const apiLegacy = {
  login: (payload) => api.post('/auth/login', payload).then((r) => r.data),
  logout: () => api.post('/auth/logout').then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
  getDashboard: () => api.get('/admin/dashboard').then((r) => r.data),
  getVerifikasi: () => api.get('/admin/attendance').then((r) => r.data),
  approveVerifikasi: (id, payload) =>
    api.patch(`/admin/attendance/${id}/status`, payload).then((r) => r.data),
  rejectVerifikasi: (id, payload) =>
    api.patch(`/admin/attendance/${id}/status`, payload).then((r) => r.data),
  getDataGuru: (params = '') => api.get(`/admin/employees${params}`).then((r) => r.data),
  getInbox: () => api.get('/admin/leave-requests').then((r) => r.data),
  getJadwal: () => api.get('/admin/work-schedules').then((r) => r.data),
  saveJadwal: (payload) => api.post('/admin/work-schedules', payload).then((r) => r.data),
};

// Tetap export nama lama `api` agar kompatibel
export { apiLegacy as api };