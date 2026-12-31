import React, { useState, useEffect, useCallback, useRef } from 'react';
import GeofenceMap from '../components/geofence/GeofenceMap';
import GeofenceForm from '../components/geofence/GeofenceForm';
import { geofenceService } from '../services/geofenceService';

const GEOCODE_URL = 'https://nominatim.openstreetmap.org';

export default function PengaturanGeofence() {
  const [initialData, setInitialData] = useState(null);
  const [locationName, setLocationName] = useState('');
  const [alamat, setAlamat] = useState('');
  const [center, setCenter] = useState([-6.2, 106.816666]);
  const [radius, setRadius] = useState(100);
  const [isActive, setIsActive] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [toast, setToast] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const searchTimer = useRef(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const normalizeCenter = (lat, lng) => {
    const la = Number(lat);
    const ln = Number(lng);
    if (Number.isFinite(la) && Number.isFinite(ln)) return [la, ln];
    return null;
  };

  const fetchGeofence = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await geofenceService.get();
      setInitialData(data);

      const c = normalizeCenter(data.latitude, data.longitude);
      setCenter(c ?? [-6.2, 106.816666]);
      setLocationName(data.nama_lokasi ?? 'Lokasi Sekolah');
      setAlamat(data.alamat ?? '');
      setRadius(Number(data.radius) || 100);
      setIsActive(Boolean(data.is_active));
      setSearchQuery(data.nama_lokasi ?? '');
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

  // ===== Search lokasi (debounce 500ms) =====
  const runSearch = useCallback(async (q) => {
    const query = q.trim();
    if (query.length < 3) {
      setSearchResults([]);
      return;
    }
    setSearching(true);
    try {
      const res = await fetch(
        `${GEOCODE_URL}/search?format=json&limit=5&q=${encodeURIComponent(query)}`,
        { headers: { 'Accept-Language': 'id' } }
      );
      const json = await res.json();
      setSearchResults(
        (json || []).map((item) => ({
          label: item.display_name,
          lat: Number(item.lat),
          lng: Number(item.lon),
        }))
      );
    } catch (err) {
      console.error(err);
      showToast('Gagal mencari lokasi.', 'error');
    } finally {
      setSearching(false);
    }
  }, []);

  useEffect(() => {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => runSearch(searchQuery), 500);
    return () => clearTimeout(searchTimer.current);
  }, [searchQuery, runSearch]);

  const handleSelectSearchResult = (item) => {
    setCenter([item.lat, item.lng]);
    const parts = item.label.split(',');
    setLocationName(parts[0].trim());
    setAlamat(item.label);
    setSearchResults([]);
    setSearchQuery(parts[0].trim());
    showToast('Lokasi dipilih. Geser marker bila perlu, lalu simpan.', 'info');
  };

  // ===== Simpan =====
  const handleSave = async () => {
    if (!radius || Number(radius) <= 0) {
      showToast('Radius harus lebih dari 0 meter.', 'error');
      return;
    }
    const c = normalizeCenter(center[0], center[1]);
    if (!c) {
      showToast('Koordinat tidak valid. Pilih lokasi di peta atau gunakan pencarian.', 'error');
      return;
    }
    setSaving(true);
    try {
      await geofenceService.update({
        nama_lokasi: locationName || 'Lokasi Sekolah',
        alamat,
        latitude: c[0],
        longitude: c[1],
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
    const c = normalizeCenter(initialData.latitude, initialData.longitude);
    setCenter(c ?? [-6.2, 106.816666]);
    setRadius(Number(initialData.radius) || 100);
    setIsActive(Boolean(initialData.is_active));
    setLocationName(initialData.nama_lokasi ?? 'Lokasi Sekolah');
    setAlamat(initialData.alamat ?? '');
    setSearchQuery(initialData.nama_lokasi ?? '');
    setSearchResults([]);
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

      {/* Search lokasi */}
      <div className="relative z-30">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Cari lokasi (mis. SMAN 1 Jakarta)…"
          className="w-full px-4 py-2.5 pr-10 border border-line rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-primary/40"
        />
        {searching && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-ink/50">
            Mencari…
          </span>
        )}
        {searchResults.length > 0 && (
          <ul className="absolute left-0 right-0 mt-1 z-50 bg-white border border-line rounded-lg shadow-xl ring-1 ring-black/5 max-h-64 overflow-auto">
            {searchResults.map((item, idx) => (
              <li key={idx} className="border-b border-line last:border-b-0">
                <button
                  type="button"
                  onClick={() => handleSelectSearchResult(item)}
                  className="w-full text-left px-4 py-2.5 text-sm hover:bg-primary/10"
                >
                  <span className="block font-medium text-ink">
                    {item.label.split(',')[0]}
                  </span>
                  <span className="block text-xs text-ink/60 truncate">
                    {item.label}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-1 space-y-4">
          <GeofenceForm
            locationName={locationName}
            onLocationNameChange={setLocationName}
            alamat={alamat}
            onAlamatChange={setAlamat}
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
              Lat: {Number(center[0]).toFixed(6)}
              <br />
              Lng: {Number(center[1]).toFixed(6)}
            </p>
            <p className="text-xs text-ink/50 mt-2">
              Geser marker di peta atau gunakan pencarian untuk memindahkan titik pusat.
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