// src/services/geofenceService.js
// Memakai instance axios bersama (api.js) agar token ikut terkirim,
// dan endpoint backend: GET/PUT /api/v1/admin/school-location
import api from './api';

const DEFAULT_LOCATION = {
  name: 'Lokasi Sekolah',
  latitude: -6.2,
  longitude: 106.816666,
  radius_meters: 100,
  is_active: false,
};

// Ubah nama field backend (name, radius_meters) ke yang dipakai halaman (nama_lokasi, radius)
const toPage = (d) => ({ ...d, nama_lokasi: d.name, radius: d.radius_meters });

export const geofenceService = {
  // Ambil data lokasi. Kalau belum dikonfigurasi (404), pakai nilai awal.
  get: async () => {
    try {
      const res = await api.get('/admin/school-location');
      return toPage(res.data?.data ?? res.data);
    } catch (err) {
      if (err.response?.status === 404) return toPage(DEFAULT_LOCATION);
      throw err;
    }
  },

  // Simpan perubahan (koordinat dan radius). Backend membuat data baru jika belum ada.
  update: async (payload) => {
    const name =
      payload.nama_lokasi ?? payload.name ?? (await geofenceService.get()).nama_lokasi;

    const res = await api.put('/admin/school-location', {
      name,
      latitude: Number(payload.latitude),
      longitude: Number(payload.longitude),
      radius_meters: Math.round(Number(payload.radius)),
    });
    return res.data;
  },
};

export default geofenceService;