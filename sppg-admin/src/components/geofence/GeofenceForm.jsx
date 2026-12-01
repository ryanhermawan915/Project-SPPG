import React from 'react';
import { Save, RotateCcw, Power } from 'lucide-react';

export default function GeofenceForm({
  locationName,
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
        <p className="text-sm text-ink/55">{locationName || 'Lokasi Sekolah'}</p>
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
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 transition"
        >
          <Save size={16} />
          {loading ? 'Menyimpan…' : 'Simpan'}
        </button>
        <button
          onClick={onReset}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 bg-surface text-ink text-sm font-medium rounded-lg border border-line hover:bg-line/40 disabled:opacity-50 transition"
        >
          <RotateCcw size={16} />
          Reset
        </button>
        <button
          onClick={onToggleActive}
          disabled={loading}
          className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition ml-auto ${
            isActive
              ? 'bg-green-50 text-success border border-success/30 hover:bg-green-100'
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