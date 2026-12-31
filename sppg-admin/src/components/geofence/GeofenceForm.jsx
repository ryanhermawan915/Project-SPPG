import React from 'react';
import { Save, RotateCcw, Power } from 'lucide-react';

export default function GeofenceForm({
  locationName,
  onLocationNameChange,
  alamat,
  onAlamatChange,
  radius,
  isActive,
  onRadiusChange,
  onSave,
  onReset,
  onToggleActive,
  loading,
}) {
  return (
    <div className="bg-card p-5 rounded-card border border-line shadow-soft space-y-4">
      <div>
        <h3 className="text-base font-semibold">Pengaturan Geofencing</h3>

        <label className="block text-sm font-medium mt-3 mb-1">Nama Lokasi</label>
        <input
          type="text"
          value={locationName}
          onChange={(e) => onLocationNameChange?.(e.target.value)}
          placeholder="Nama lokasi (mis. SMAN 1 Jakarta)"
          className="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
        />

        <label className="block text-sm font-medium mt-3 mb-1">Alamat</label>
        <textarea
          rows={2}
          value={alamat}
          onChange={(e) => onAlamatChange?.(e.target.value)}
          placeholder="Alamat lengkap lokasi"
          className="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none"
        />
      </div>

      <div>
        <label htmlFor="radius" className="block text-sm font-medium mb-1">
          Radius Geofencing (meter)
        </label>
        <div className="flex items-center gap-2">
          <input
            id="radius"
            type="number"
            min="10"
            step="10"
            value={radius}
            onChange={(e) => onRadiusChange(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-line bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            placeholder="100"
          />
          <span className="text-sm text-ink/60">m</span>
        </div>
        <p className="text-xs text-ink/45 mt-1">
          Default 100 meter. Geser marker pada peta untuk mengubah titik pusat.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-1">
        <button
          onClick={onSave}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 transition shadow-sm"
        >
          <Save size={16} />
          {loading ? 'Menyimpan…' : 'Simpan'}
        </button>
        <button
          onClick={onReset}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 bg-white text-ink text-sm font-medium rounded-lg border border-line hover:bg-gray-100 disabled:opacity-50 transition"
        >
          <RotateCcw size={16} />
          Reset
        </button>
        <button
          onClick={onToggleActive}
          disabled={loading}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition ml-auto ${
            isActive
              ? 'bg-green-50 text-green-700 border border-green-300 hover:bg-green-100'
              : 'bg-red-50 text-red-600 border border-red-200 hover:bg-red-100'
          }`}
        >
          <Power size={16} />
          {isActive ? 'Aktif' : 'Nonaktif'}
        </button>
      </div>
    </div>
  );
}