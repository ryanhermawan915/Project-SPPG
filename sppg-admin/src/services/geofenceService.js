import axios from 'axios';

// Base URL Laravel Anda. Sesuaikan jika beda (misal port atau prefix).
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

// ⚠️ SESUAIKAN endpoint ini dengan routes/api.php Laravel Anda
const ENDPOINT = `${API_BASE_URL}/geofence`;

// Kalau pakai Sanctum, set withCredentials: true
const axiosInstance = axios.create({
  withCredentials: false, // ubah ke true jika pakai Laravel Sanctum cookie-based
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
});

export const geofenceService = {
  // Ambil data lokasi
  get: async () => {
    const response = await axiosInstance.get(ENDPOINT);
    return response.data;
  },

  // Simpan perubahan (koordinat, radius, status aktif)
  update: async (payload) => {
    const response = await axiosInstance.put(ENDPOINT, payload);
    return response.data;
  },
};