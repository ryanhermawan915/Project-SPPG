import api from './api';

const unwrap = (res) => res.data?.data ?? res.data;

export const workScheduleService = {
  list: (params) => api.get('/admin/work-schedules', { params }).then(unwrap),
  create: (payload) => api.post('/admin/work-schedules', payload).then(unwrap),
  detail: (id) => api.get(`/admin/work-schedules/${id}`).then(unwrap),
  update: (id, payload) => api.put(`/admin/work-schedules/${id}`, payload).then(unwrap),
  activate: (id) => api.patch(`/admin/work-schedules/${id}/activate`).then(unwrap),
  deactivate: (id) => api.patch(`/admin/work-schedules/${id}/deactivate`).then(unwrap),
};

export default workScheduleService;