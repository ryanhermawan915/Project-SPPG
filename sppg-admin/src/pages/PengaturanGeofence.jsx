import React, { useState, useEffect, useCallback } from 'react';
import GeofenceMap from '../components/geofence/GeofenceMap';
import GeofenceForm from '../components/geofence/GeofenceForm';
import { geofenceService } from '../services/geofenceService';

export default function PengaturanGeofence() {
  const [initialData, setInitialData] = useState(null);
  const [locationName, setLocationName] = useState('');
  const [center, setCenter] = useState([-6.2, 106.816666]);
  const [radius, setRadius] = useState(100);
  const [isActive, setIsActive] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchGeofence = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await geofenceService.get();
      // ⚠️ Sesuaikan mapping ini dengan struktur respons Laravel Anda
      const payload = data.data ?? data;
      setInitialData(payload);
      setLocationName(payload.nama_lokasi ?? 'Lokasi Sekolah');
      setCenter([Number(payload.latitude), Number(payload.longitude)]);
      setRadius(Number(payload.radius) || 100);
      setIsActive(Boolean(payload.is_active));
    } catch (err) {
      console.error(err);
      setError('Gagal memuat data lokasi. Pastikan API Laravel berjalan dan endpoint benar.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchGeofence();
  }, [fetchGeofence]);

  const handleSave = async () => {
    if (!radius || Number(radius) <= 0) {
      showToast('Radius harus lebih dari 0 meter.', 'error');
      return;
    }
    setSaving(true);
    try {
      await geofenceService.update({
        latitude: center[0],
        longitude: center[1],
        radius: Number(radius),
        is_active: isActive,
      });
      showToast('Pengaturan geofencing berhasil disimpan!', 'success');
      await fetchGeofence();
    } catch (err) {
      console.error(err);
      if (err.response?.status === 422) {
        const firstError = Object.values(err.response.data.errors ?? {})[0]?.[0];
        showToast(firstError || 'Data tidak valid.', 'error');
      } else {
        showToast('Gagal menyimpan. Periksa koneksi atau server.', 'error');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    if (!initialData) return;
    setCenter([Number(initialData.latitude), Number(initialData.longitude)]);
    setRadius(Number(initialData.radius) || 100);
    setIsActive(Boolean(initialData.is_active));
    showToast('Formulir direset ke data terakhir dari server.', 'info');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center text-sm text-ink/55">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          Memuat data lokasi…
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-red-50 border border-red-200 rounded-card text-center">
        <p className="text-red-700 font-medium">{error}</p>
        <button
          onClick={fetchGeofence}
          className="mt-3 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm"
        >
          Coba Lagi
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {toast && (
        <div
          className={`fixed top-4 right-4 z-[100] px-4 py-3 rounded-lg shadow-lg text-white text-sm font-medium ${
            toast.type === 'success'
              ? 'bg-success'
              : toast.type === 'error'
              ? 'bg-red-600'
              : 'bg-primary'
          }`}
        >
          {toast.message}
        </div>
      )}

      <div>
        <h2 className="text-xl font-bold">Pengaturan Lokasi Presensi</h2>
        <p className="text-sm text-ink/60 mt-1">
          Tentukan titik pusat dan radius area yang diizinkan untuk presensi.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-1 space-y-4">
          <GeofenceForm
            locationName={locationName}
            radius={radius}
            isActive={isActive}
            onRadiusChange={setRadius}
            onSave={handleSave}
            onReset={handleReset}
            onToggleActive={() => setIsActive((v) => !v)}
            loading={saving}
          />
          <div className="bg-surface p-4 rounded-card border border-line text-sm">
            <p className="font-medium mb-1">Koordinat saat ini</p>
            <p className="font-mono text-xs text-ink/70">
              Lat: {center[0].toFixed(6)}
              <br />
              Lng: {center[1].toFixed(6)}
            </p>
          </div>
        </div>

        <div className="lg:col-span-2">
          <GeofenceMap center={center} radius={radius} onCenterChange={setCenter} />
        </div>
      </div>
    </div>
  );
}