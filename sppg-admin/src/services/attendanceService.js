import api from './api';

const unwrap = (res) => res.data?.data ?? res.data;

export const attendanceService = {
  list: (params) => api.get('/admin/attendance', { params }).then(unwrap),
  detail: (id) => api.get(`/admin/attendance/${id}`).then(unwrap),
  updateStatus: (id, payload) =>
    api.patch(`/admin/attendance/${id}/status`, payload).then(unwrap),
};

export default attendanceService;