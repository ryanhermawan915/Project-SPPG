// src/services/employeeService.js
import api from './api';

const unwrap = (res) => res.data?.data ?? res.data;

/* ------------------------------------------------------------------ *
 * Generate password sementara di frontend (Opsi B).
 * Jika backend sudah mengembalikan `temporary_password`, nilai dari
 * backend yang dipakai (lihat create() di bawah) — jadi aman untuk
 * kedua pendekatan.
 * ------------------------------------------------------------------ */
const generateTempPassword = (length = 10) => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  let pwd = '';
  for (let i = 0; i < length; i++) {
    pwd += chars[Math.floor(Math.random() * chars.length)];
  }
  return pwd;
};

export const employeeService = {
  list: (params) => api.get('/admin/employees', { params }).then(unwrap),

  /**
   * Buat akun pegawai.
   *
   * - Jika backend generate password → response berisi `temporary_password`.
   * - Jika tidak → frontend generate & kirim via field `password` +
   *   `password_confirmation`, lalu sertakan `temporary_password` di hasil.
   *
   * Return: { ...dataDariBackend, temporary_password }
   */
  create: async (payload) => {
    const tempPassword = generateTempPassword();
    const body = {
      ...payload,
      password: tempPassword,
      password_confirmation: tempPassword,
    };

    const data = await api.post('/admin/employees', body).then(unwrap);

    return {
      ...data,
      // Prioritaskan password dari backend jika ada
      temporary_password: data?.temporary_password ?? tempPassword,
    };
  },

  detail: (id) => api.get(`/admin/employees/${id}`).then(unwrap),
  update: (id, payload) => api.put(`/admin/employees/${id}`, payload).then(unwrap),
  activate: (id) => api.patch(`/admin/employees/${id}/activate`).then(unwrap),
  deactivate: (id) => api.patch(`/admin/employees/${id}/deactivate`).then(unwrap),

  // ---------------- Face image ----------------
  /**
   * Upload satu foto wajah.
   * @param {string|number} id   ID pegawai
   * @param {File} file          File object (bukan base64)
   * @param {string} [label]     Label opsional: depan/kiri/kanan/atas/bawah
   */
  uploadFaceImage: (id, file, label) => {
    // Backend (POST /admin/employees/{id}/face-images) membaca array
    // "images[]" dan "angles[]", bukan "image" dan "label".
    const fd = new FormData();
    fd.append('images[]', file);
    fd.append('angles[]', label || 'other');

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