// src/services/dashboardService.js
import api from './api';

const unwrap = (res) => res.data?.data ?? res.data;

/**
 * Dashboard service — fleksibel:
 *  - Coba GET /admin/dashboard dulu (kalau backend sudah siap)
 *  - Kalau 404 / error → fallback agregasi 3 endpoint
 *
 * Setelah backend siap, cukup pakai .get() dan hapus fallback.
 */
export const dashboardService = {
  /* -------- Endpoint utama (kalau backend sudah punya) -------- */
  get: () => api.get('/admin/dashboard').then(unwrap),

  /* -------- Fallback: agregasi 3 endpoint -------- */
  async aggregate() {
    const [employeesRes, attendanceRes, leaveRequestsRes] = await Promise.allSettled([
      api.get('/admin/employees'),
      api.get('/admin/attendance'),
      api.get('/admin/leave-requests'),
    ]);

    const employees =
      employeesRes.status === 'fulfilled'
        ? normalizeList(unwrap(employeesRes.value))
        : [];
    const attendance =
      attendanceRes.status === 'fulfilled'
        ? normalizeList(unwrap(attendanceRes.value))
        : [];
    const leaveRequests =
      leaveRequestsRes.status === 'fulfilled'
        ? normalizeList(unwrap(leaveRequestsRes.value))
        : [];

    return { employees, attendance, leaveRequests };
  },
};

/* Helper: pastikan hasil selalu array, apapun bentuk response backend */
function normalizeList(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

export default dashboardService;