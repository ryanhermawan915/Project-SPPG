// src/services/employeeService.js
import api from './api';

const unwrap = (res) => res.data?.data ?? res.data;

/* ------------------------------------------------------------------ *
- Generate password sementara di frontend (Opsi B).
- Jika backend sudah mengembalikan `temporary_password`, nilai dari
- backend yang dipakai (lihat create() di bawah) — jadi aman untuk
- kedua pendekatan.
- ------------------------------------------------------------------ */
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
- Buat akun pegawai.
   *
- - Jika backend generate password → response berisi `temporary_password`.
- - Jika tidak → frontend generate & kirim via field `password` +
-   `password_confirmation`, lalu sertakan `temporary_password` di hasil.
   *
- Return: { ...dataDariBackend, temporary_password }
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

  // ---------------- Face images ----------------
  /**
   * Upload satu foto wajah (kompatibilitas versi sebelumnya).
   */
  uploadFaceImage: (id, file, label) => {
    const fd = new FormData();
    fd.append('images[]', file);
    fd.append('angles[]', label || 'other');

    return api
      .post(`/admin/employees/${id}/face-images`, fd)
      .then(unwrap);
  },

  /**
   * Upload enam foto wajah sekaligus.
   * @param {string|number} id ID pegawai
   * @param {Object} photos Objek foto dari FaceRegistration
   */
  uploadFaceImages: (id, photos) => {
    const fd = new FormData();
    const urutan = ['depan', 'kiri', 'kanan', 'atas', 'bawah', 'senyum'];

    for (const key of urutan) {
      const file = photos?.[key]?.file;

      if (!file) {
        throw new Error(`Foto ${key} belum tersedia.`);
      }

      fd.append('images[]', file);
      fd.append('angles[]', key);
    }

    return api
      .post(`/admin/employees/${id}/face-images`, fd)
      .then(unwrap);
  },

  /**
   * Mengambil file foto wajah yang sudah tersimpan.
   */
  getFaceImage: (employeeId, imageId) =>
    api.get(
      `/admin/employees/${employeeId}/face-images/${imageId}`,
      { responseType: 'blob' }
    ),
};