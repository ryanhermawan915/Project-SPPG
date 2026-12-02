// src/services/profileService.js
import api from './api';

const unwrap = (res) => res.data?.data ?? res.data;

/**
 * Endpoint mengikuti dokumen API (bagian A. Auth):
 *   GET  /auth/me             → informasi akun login
 *   POST /auth/change-password → ganti password (dipakai lewat AuthContext)
 *
 * Endpoint di bawah ini perlu ditambahkan di backend Laravel
 * jika belum ada — sesuaikan path-nya:
 *   PUT  /auth/profile         → update nama/email
 *   POST /auth/profile/avatar  → upload foto profil
 *   POST /auth/logout-all      → logout semua sesi
 */
export const profileService = {
  get: () => api.get('/auth/me').then(unwrap),

  update: (payload) => api.put('/auth/profile', payload).then(unwrap),

  uploadAvatar: (file) => {
    const fd = new FormData();
    fd.append('avatar', file); // ⚠️ sesuaikan nama field dengan backend
    return api
      .post('/auth/profile/avatar', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then(unwrap);
  },

  logoutAll: () => api.post('/auth/logout-all').then((res) => {
    // Beberapa backend mengembalikan 204 No Content → tidak ada body
    return res.data ? unwrap(res) : { success: true };
  }),
};

export default profileService;