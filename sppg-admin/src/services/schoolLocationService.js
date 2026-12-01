import api from './api';

const unwrap = (res) => res.data?.data ?? res.data;

export const schoolLocationService = {
  list: (params) => api.get('/admin/school-locations', { params }).then(unwrap),
  create: (payload) => api.post('/admin/school-locations', payload).then(unwrap),
  detail: (id) => api.get(`/admin/school-locations/${id}`).then(unwrap),
  update: (id, payload) => api.put(`/admin/school-locations/${id}`, payload).then(unwrap),
  activate: (id) => api.patch(`/admin/school-locations/${id}/activate`).then(unwrap),
  deactivate: (id) => api.patch(`/admin/school-locations/${id}/deactivate`).then(unwrap),
};

export default schoolLocationService;