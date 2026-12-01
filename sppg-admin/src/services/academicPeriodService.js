import api from './api';

const unwrap = (res) => res.data?.data ?? res.data;

export const academicPeriodService = {
  list: (params) => api.get('/admin/academic-periods', { params }).then(unwrap),
  create: (payload) => api.post('/admin/academic-periods', payload).then(unwrap),
  detail: (id) => api.get(`/admin/academic-periods/${id}`).then(unwrap),
  update: (id, payload) => api.put(`/admin/academic-periods/${id}`, payload).then(unwrap),
  activate: (id) => api.patch(`/admin/academic-periods/${id}/activate`).then(unwrap),
  deactivate: (id) => api.patch(`/admin/academic-periods/${id}/deactivate`).then(unwrap),
};

export default academicPeriodService;