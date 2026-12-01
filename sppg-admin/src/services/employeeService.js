import api from './api';

const unwrap = (res) => res.data?.data ?? res.data;

export const employeeService = {
  list: (params) => api.get('/admin/employees', { params }).then(unwrap),
  create: (payload) => api.post('/admin/employees', payload).then(unwrap),
  detail: (id) => api.get(`/admin/employees/${id}`).then(unwrap),
  update: (id, payload) => api.put(`/admin/employees/${id}`, payload).then(unwrap),
  activate: (id) => api.patch(`/admin/employees/${id}/activate`).then(unwrap),
  deactivate: (id) => api.patch(`/admin/employees/${id}/deactivate`).then(unwrap),

  // Face image
  uploadFaceImage: (id, file) => {
    const fd = new FormData();
    fd.append('image', file); // ⚠️ sesuaikan nama field dengan backend
    return api
      .post(`/admin/employees/${id}/face-images`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then(unwrap);
  },
  getFaceImage: (id, imageId) =>
    api
      .get(`/admin/employees/${id}/face-images/${imageId}`, { responseType: 'blob' })
      .then((r) => r.data),
  deleteFaceImage: (id, imageId) =>
    api.delete(`/admin/employees/${id}/face-images/${imageId}`).then(unwrap),
};

export default employeeService;