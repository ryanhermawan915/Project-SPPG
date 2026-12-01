import api from './api';

const unwrap = (res) => res.data?.data ?? res.data;

export const leaveRequestService = {
  list: (params) => api.get('/admin/leave-requests', { params }).then(unwrap),
  detail: (id) => api.get(`/admin/leave-requests/${id}`).then(unwrap),
  approve: (id, payload = {}) =>
    api.patch(`/admin/leave-requests/${id}/approve`, payload).then(unwrap),
  reject: (id, payload = {}) =>
    api.patch(`/admin/leave-requests/${id}/reject`, payload).then(unwrap),
};

export default leaveRequestService;