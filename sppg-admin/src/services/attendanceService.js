
import api from './api';

// Endpoint backend: /admin/attendances dan /admin/attendance-recap
export const attendanceService = {
  // Mengambil daftar presensi
  list: (params) =>
    api.get('/admin/attendances', { params }).then((res) => ({
      items: res.data?.data ?? [],
      pagination: res.data?.pagination ?? null,
    })),

  // Mengambil detail presensi
  detail: (id) =>
    api.get(`/admin/attendances/${id}`).then((res) => res.data?.data ?? res.data),

  // Mengubah status presensi
  updateStatus: (id, payload) =>
    api.patch(`/admin/attendances/${id}/status`, payload).then((res) => res.data),

  // Mengambil rekap presensi mingguan dan bulanan
  recap: (params) =>
    api.get('/admin/attendance-recap', { params }).then((res) => res.data),
};

export default attendanceService;
