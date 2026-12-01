// src/components/ui/DownloadButton.jsx
import { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';

// ⚠️ SESUAIKAN dengan base URL storage Laravel Anda.
// Jika `lampiran` dari API sudah berupa URL penuh (http://...), baris ini tidak terpakai.
const STORAGE_BASE_URL =
  import.meta.env.VITE_STORAGE_URL || 'http://localhost:8000/storage';

function buildFileUrl(lampiran) {
  if (!lampiran) return null;
  // Kalau sudah URL penuh, langsung pakai
  if (/^https?:\/\//i.test(lampiran)) return lampiran;
  // Kalau path relatif, gabung dengan base URL storage
  const clean = String(lampiran).replace(/^\/+/, '');
  return `${STORAGE_BASE_URL}/${clean}`;
}

function getFileName(url) {
  try {
    const path = new URL(url).pathname;
    return decodeURIComponent(path.split('/').pop()) || 'lampiran';
  } catch {
    return 'lampiran';
  }
}

export default function DownloadButton({
  lampiran,
  label = 'Unduh Lampiran',
  onError,
  className = '',
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const url = buildFileUrl(lampiran);

  if (!url) return null; // Tidak ada lampiran → tombol tidak muncul

  async function handleDownload(e) {
    e.stopPropagation(); // jangan trigger onRowClick tabel
    setLoading(true);
    setError(null);
    try {
      // 🔑 Ambil token untuk endpoint privat
      const token = localStorage.getItem('token');

      const headers = {};
      if (token) headers.Authorization = `Bearer ${token}`;
      // Beberapa backend butuh Accept untuk hindari 406
      headers.Accept = '*/*';

      const res = await fetch(url, { method: 'GET', headers });

      // Tangani 401 (token expired) → bersihkan & redirect
      if (res.status === 401) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        if (window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
        throw new Error('Sesi berakhir. Silakan login ulang.');
      }

      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const blob = await res.blob();
      const objectUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objectUrl;
      a.download = getFileName(url);
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(objectUrl);
    } catch (err) {
      console.error('Gagal unduh lampiran:', err);
      const msg =
        err.message?.startsWith('Sesi berakhir')
          ? err.message
          : 'Gagal mengunduh lampiran. Coba lagi.';
      setError(msg);
      onError?.(msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={className}>
      <button
        type="button"
        onClick={handleDownload}
        disabled={loading}
        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-primary/30 text-primary bg-primary/5 text-xs font-medium hover:bg-primary/10 disabled:opacity-60 transition"
        title="Unduh lampiran"
      >
        {loading ? (
          <Loader2 className="w-3.5 h-3.5 animate-spin" />
        ) : (
          <Download className="w-3.5 h-3.5" />
        )}
        {loading ? 'Mengunduh…' : label}
      </button>
      {error && <p className="text-[11px] text-red-600 mt-1">{error}</p>}
    </div>
  );
}