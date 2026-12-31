
import api from './api';

const unwrap = (res) => res.data?.data ?? res.data;

/* Generate password sementara */
const generateTempPassword = (length = 10) => {
  const chars =
    'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';

  let pwd = '';

  for (let i = 0; i < length; i++) {
    pwd += chars[Math.floor(Math.random() * chars.length)];
  }

  return pwd;
};

export const employeeService = {
  // Mengambil daftar pegawai
  list: (params) =>
    api.get('/admin/employees', { params }).then(unwrap),

  // Membuat akun pegawai
  create: async (payload) => {
    const tempPassword = generateTempPassword();

    const body = {
      ...payload,
      password: tempPassword,
      password_confirmation: tempPassword,
    };

    const data = await api
      .post('/admin/employees', body)
      .then(unwrap);

    return {
      ...data,
      temporary_password:
        data?.temporary_password ?? tempPassword,
    };
  },

  // Mengambil detail pegawai
  detail: (id) =>
    api.get(`/admin/employees/${id}`).then(unwrap),

  // Memperbarui data pegawai
  update: (id, payload) =>
    api.put(`/admin/employees/${id}`, payload).then(unwrap),

  // Mengaktifkan akun
  activate: (id) =>
    api.patch(`/admin/employees/${id}/activate`).then(unwrap),

  // Menonaktifkan akun
  deactivate: (id) =>
    api.patch(`/admin/employees/${id}/deactivate`).then(unwrap),

  // MENGHAPUS DATA PEGAWAI
  remove: (id) =>
    api.delete(`/admin/employees/${id}`).then(unwrap),

  // Upload satu foto wajah
  uploadFaceImage: (id, file, label) => {
    const fd = new FormData();

    fd.append('images[]', file);
    fd.append('angles[]', label || 'other');

    return api
      .post(`/admin/employees/${id}/face-images`, fd)
      .then(unwrap);
  },

  // Upload enam foto wajah sekaligus
  uploadFaceImages: (id, photos) => {
    const fd = new FormData();

    const urutan = [
      'depan',
      'kiri',
      'kanan',
      'atas',
      'bawah',
      'senyum',
    ];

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

  // Mengambil foto wajah
  getFaceImage: (employeeId, imageId) =>
    api.get(
      `/admin/employees/${employeeId}/face-images/${imageId}`,
      { responseType: 'blob' }
    ),
};
