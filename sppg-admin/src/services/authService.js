import api from './api';

/**
 * Helper untuk menormalkan response backend.
 * Mendukung format: { data: {...} } | { token, user } | { data: { token, user } }
 */
const unwrap = (res) => res.data?.data ?? res.data;

export const authService = {
  login: (payload) => api.post('/auth/login', payload).then(unwrap),
  me: () => api.get('/auth/me').then(unwrap),
  changePassword: (payload) => api.post('/auth/change-password', payload).then(unwrap),
  logout: () => api.post('/auth/logout').then(unwrap),
};

export default authService;