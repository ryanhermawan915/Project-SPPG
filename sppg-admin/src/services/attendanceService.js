import api from './api';

// Endpoint backend: /admin/attendances (jamak)
export const attendanceService = {
  // Mengembalikan { items, pagination }
  list: (params) =>
    api.get('/admin/attendances', { params }).then((res) => ({
      items: res.data?.data ?? [],
      pagination: res.data?.pagination ?? null,
    })),

  detail: (id) =>
    api.get(`/admin/attendances/${id}`).then((res) => res.data?.data ?? res.data),

  // payload: { status: 'present|late|permission|sick|absent', reason: '...' }
  updateStatus: (id, payload) =>
    api.patch(`/admin/attendances/${id}/status`, payload).then((res) => res.data),
};

export default attendanceService;