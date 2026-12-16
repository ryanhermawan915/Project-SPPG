// src/services/geofenceService.js
import api from './api';

const DEFAULT_LOCATION = {
  name: 'Lokasi Sekolah',
  address: '',
  latitude: -6.2,
  longitude: 106.816666,
  radius_meters: 100,
  is_active: false,
};

// Backend: name, address, latitude, longitude, radius_meters, is_active
// Halaman: nama_lokasi, alamat, radius, is_active
const toPage = (d) => ({
  ...d,
  nama_lokasi: d.name ?? 'Lokasi Sekolah',
  alamat: d.address ?? '',
  radius: d.radius_meters ?? 100,
  is_active: Boolean(d.is_active),
});

export const geofenceService = {
  get: async () => {
    try {
      const res = await api.get('/admin/school-location');
      return toPage(res.data?.data ?? res.data);
    } catch (err) {
      if (err.response?.status === 404) return toPage(DEFAULT_LOCATION);
      throw err;
    }
  },

  update: async (payload) => {
    const body = {
      name: payload.nama_lokasi ?? payload.name ?? 'Lokasi Sekolah',
      address: payload.alamat ?? payload.address ?? '',
      latitude: Number(payload.latitude),
      longitude: Number(payload.longitude),
      radius_meters: Math.round(Number(payload.radius)),
      is_active: Boolean(payload.is_active),
    };

    const res = await api.put('/admin/school-location', body);
    return res.data;
  },
};

export default geofenceService;