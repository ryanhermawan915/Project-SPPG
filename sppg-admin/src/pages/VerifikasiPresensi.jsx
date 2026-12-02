import { useCallback, useEffect, useState } from 'react';
import { Search, Pencil, CheckCircle2, AlertCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import Card from '../components/Card';
import Badge from '../components/Badge';
import Button from '../components/Button';
import attendanceService from '../services/attendanceService';

// Nilai di API (Inggris) <-> label tampilan (Indonesia)
const STATUS_OPTIONS = [
  { value: 'present', label: 'Hadir' },
  { value: 'late', label: 'Terlambat' },
  { value: 'permission', label: 'Izin' },
  { value: 'sick', label: 'Sakit' },
  { value: 'absent', label: 'Alpha' },
];
const labelOf = (v) => STATUS_OPTIONS.find((s) => s.value === v)?.label ?? v ?? '-';

// Ambil "HH:MM" dari format jam / tanggal-jam apa pun
const fmtTime = (t) => {
  if (!t) return '-';
  const m = String(t).match(/(\d{2}):(\d{2})/);
  return m ? `${m[1]}:${m[2]}` : String(t);
};

const apiError = (err, fallback) => {
  const errors = err?.response?.data?.errors;
  const first = errors ? Object.values(errors)[0]?.[0] : null;
  return first || err?.response?.data?.message || fallback;
};

export default function VerifikasiPresensi() {
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [page, setPage] = useState(1);

  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [tanggal, setTanggal] = useState('');
  const [statusFilter, setStatusFilter] = useState('semua');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [editing, setEditing] = useState(null); // { id, nama, tanggal, oldStatus, status, reason }
  const [editError, setEditError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 2500);
  };

  // Tunda pencarian 400 ms supaya tidak memanggil API di setiap ketukan
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [search]);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = { page, per_page: 10 };
      if (debouncedSearch) params.search = debouncedSearch;
      if (tanggal) params.date = tanggal;
      if (statusFilter !== 'semua') params.status = statusFilter;

      const { items, pagination: pg } = await attendanceService.list(params);
      setRows(items);
      setPagination(pg);
    } catch (err) {
      setError(apiError(err, 'Gagal memuat data presensi.'));
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, tanggal, statusFilter]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const bukaKoreksi = (p) => {
    setEditError(null);
    setEditing({
      id: p.id,
      nama: p.employee?.name ?? '-',
      tanggal: p.attendance_date,
      oldStatus: p.status,
      status: p.status,
      reason: '',
    });
  };

  const simpanPerubahan = async () => {
    if (!editing) return;
    if (editing.status === editing.oldStatus) {
      setEditError('Pilih status yang berbeda dari status saat ini.');
      return;
    }
    if (!editing.reason.trim()) {
      setEditError('Alasan koreksi wajib diisi.');
      return;
    }
    setSaving(true);
    setEditError(null);
    try {
      await attendanceService.updateStatus(editing.id, {
        status: editing.status,
        reason: editing.reason.trim(),
      });
      showToast(`Status ${editing.nama} diubah menjadi ${labelOf(editing.status)}.`);
      setEditing(null);
      await fetchData();
    } catch (err) {
      setEditError(apiError(err, 'Gagal menyimpan koreksi.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Filter bar */}
      <Card className="!p-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div className="md:col-span-2 relative">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama atau NIP…"
              className="w-full h-10 pl-10 pr-3 rounded-lg border border-gray-300 text-sm outline-none focus:border-navy-500"
            />
          </div>
          <input
            type="date"
            value={tanggal}
            onChange={(e) => { setTanggal(e.target.value); setPage(1); }}
            className="h-10 px-3 rounded-lg border border-gray-300 text-sm outline-none focus:border-navy-500"
          />
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
            className="h-10 px-3 rounded-lg border border-gray-300 text-sm bg-white outline-none focus:border-navy-500"
          >
            <option value="semua">Semua Status</option>
            {STATUS_OPTIONS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
        </div>
      </Card>

      {toast && (
        <div className={`p-3 rounded-xl border text-sm flex items-center gap-2 ${
          toast.type === 'success'
            ? 'bg-green-50 border-green-200 text-green-700'
            : 'bg-red-50 border-red-200 text-red-700'
        }`}>
          {toast.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />} {toast.msg}
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
          <button onClick={fetchData} className="ml-3 underline">Coba lagi</button>
        </div>
      )}

      {/* Tabel */}
      <Card className="!p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Nama</th>
                <th>NIP</th>
                <th>Tanggal</th>
                <th>Jam Masuk</th>
                <th>Jam Pulang</th>
                <th>Status</th>
                <th className="text-right">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center py-10 text-gray-500">Memuat data…</td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-10 text-gray-500">
                    Tidak ada catatan presensi.
                  </td>
                </tr>
              ) : (
                rows.map((p) => (
                  <tr key={p.id}>
                    <td className="font-semibold text-gray-900">{p.employee?.name ?? '-'}</td>
                    <td className="text-gray-600">{p.employee?.employee_number ?? '-'}</td>
                    <td className="text-gray-600">{p.attendance_date}</td>
                    <td className="text-gray-600">{fmtTime(p.check_in_time)}</td>
                    <td className="text-gray-600">{fmtTime(p.check_out_time)}</td>
                    <td><Badge status={labelOf(p.status)} /></td>
                    <td>
                      <div className="flex justify-end">
                        <button
                          onClick={() => bukaKoreksi(p)}
                          className="h-8 px-3 rounded-lg border border-gray-300 text-gray-700 text-xs font-semibold hover:bg-gray-50 flex items-center gap-1"
                        >
                          <Pencil size={14} /> Koreksi
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Navigasi halaman */}
        {pagination && pagination.last_page > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 text-sm text-gray-600">
            <span>
              Halaman {pagination.current_page} dari {pagination.last_page} · {pagination.total} data
            </span>
            <div className="flex gap-2">
              <button
                disabled={page <= 1 || loading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="h-8 px-3 rounded-lg border border-gray-300 text-xs font-semibold flex items-center gap-1 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <ChevronLeft size={14} /> Sebelumnya
              </button>
              <button
                disabled={page >= pagination.last_page || loading}
                onClick={() => setPage((p) => p + 1)}
                className="h-8 px-3 rounded-lg border border-gray-300 text-xs font-semibold flex items-center gap-1 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Berikutnya <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </Card>

      {/* Modal koreksi */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 space-y-4">
            <div>
              <h3 className="text-lg font-bold text-gray-900">Koreksi Status</h3>
              <p className="text-sm text-gray-500">{editing.nama} · {editing.tanggal}</p>
            </div>

            {editError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700 flex items-start gap-2">
                <AlertCircle size={16} className="shrink-0 mt-0.5" /> {editError}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              {STATUS_OPTIONS.map((s) => (
                <button
                  key={s.value}
                  onClick={() => { setEditing({ ...editing, status: s.value }); setEditError(null); }}
                  className={`h-11 rounded-xl text-sm font-semibold border-2 transition ${
                    editing.status === s.value
                      ? 'border-navy-500 bg-navy-50 text-navy-700'
                      : 'border-gray-200 text-gray-600 hover:border-gray-300'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <div>
              <label className="text-sm font-medium text-gray-700 mb-1 block">
                Alasan koreksi <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={3}
                value={editing.reason}
                onChange={(e) => { setEditing({ ...editing, reason: e.target.value }); setEditError(null); }}
                placeholder="cth. Guru lupa absen, hadir sesuai konfirmasi kepala sekolah"
                className="w-full px-3 py-2 rounded-xl border border-gray-300 text-sm outline-none focus:border-navy-500"
              />
            </div>

            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setEditing(null)}>Batal</Button>
              <Button onClick={simpanPerubahan} loading={saving}>Simpan</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}