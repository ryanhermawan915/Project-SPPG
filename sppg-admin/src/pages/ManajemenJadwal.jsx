import { useEffect, useState } from 'react';
import { Plus, Pencil, Save, CheckCircle2, AlertCircle, Clock } from 'lucide-react';
import Card from '../components/Card';
import Button from '../components/Button';
import Input from '../components/Input';
import workScheduleService from '../services/workScheduleService';

// Nilai day_of_week di API: 0 = Minggu, 1 = Senin, ... 6 = Sabtu
const HARI = [
  { value: 1, label: 'Senin' },
  { value: 2, label: 'Selasa' },
  { value: 3, label: 'Rabu' },
  { value: 4, label: 'Kamis' },
  { value: 5, label: 'Jumat' },
  { value: 6, label: 'Sabtu' },
  { value: 0, label: 'Minggu' },
];
const hariLabel = (n) => HARI.find((h) => h.value === Number(n))?.label ?? '-';

// Urutkan Senin dulu, Minggu terakhir
const urutHari = (n) => (Number(n) + 6) % 7;

// Bentuk API -> bentuk yang dipakai tampilan
const toUi = (s) => ({
  id: s.id,
  nama: s.name ?? '',
  hari: Number(s.day_of_week),
  jamMasuk: String(s.start_time ?? '').slice(0, 5),
  jamPulang: String(s.end_time ?? '').slice(0, 5),
  toleransi: Number(s.late_tolerance_minutes ?? 0),
  aktif: Boolean(s.is_active),
});

const apiError = (err, fallback) => {
  const errors = err?.response?.data?.errors;
  const first = errors ? Object.values(errors)[0]?.[0] : null;
  return first || err?.response?.data?.message || fallback;
};

export default function ManajemenJadwal() {
  const [jadwal, setJadwal] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(null);
  const [editError, setEditError] = useState(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 2500);
  };

  const fetchList = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await workScheduleService.list();
      const list = (Array.isArray(data) ? data : data?.items ?? []).map(toUi);
      list.sort((a, b) => urutHari(a.hari) - urutHari(b.hari));
      setJadwal(list);
    } catch (err) {
      setError(apiError(err, 'Gagal memuat jadwal kerja.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchList(); }, []);

  const bukaTambah = () => {
    setEditError(null);
    setEditing({
      id: null, nama: '', hari: 1,
      jamMasuk: '07:00', jamPulang: '14:00',
      toleransi: 15, aktif: true,
    });
  };

  const bukaEdit = (j) => {
    setEditError(null);
    setEditing({ ...j });
  };

  const simpan = async () => {
    if (!editing) return;
    if (!editing.nama.trim()) return setEditError('Nama jadwal wajib diisi.');
    if (!editing.jamMasuk || !editing.jamPulang) return setEditError('Jam masuk dan jam pulang wajib diisi.');
    if (editing.jamPulang <= editing.jamMasuk) return setEditError('Jam pulang harus lebih akhir dari jam masuk.');
    if (editing.toleransi < 0) return setEditError('Toleransi tidak boleh negatif.');

    const payload = {
      name: editing.nama.trim(),
      day_of_week: Number(editing.hari),
      start_time: editing.jamMasuk,
      end_time: editing.jamPulang,
      late_tolerance_minutes: Number(editing.toleransi) || 0,
      is_active: Boolean(editing.aktif),
    };

    setSaving(true);
    setEditError(null);
    try {
      if (editing.id == null) {
        await workScheduleService.create(payload);
        showToast('Jadwal baru ditambahkan.');
      } else {
        await workScheduleService.update(editing.id, payload);
        showToast('Jadwal diperbarui.');
      }
      setEditing(null);
      await fetchList();
    } catch (err) {
      setEditError(apiError(err, 'Gagal menyimpan jadwal.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-gray-500">Satu hari hanya boleh memiliki satu jadwal.</p>
        <Button className="!w-auto" onClick={bukaTambah}>
          <Plus size={16} /> Tambah Jadwal
        </Button>
      </div>

      {toast && (
        <div className={`p-3 rounded-xl border text-sm flex items-center gap-2 ${
          toast.type === 'success'
            ? 'bg-green-50 border-green-200 text-green-700'
            : 'bg-red-50 border-red-200 text-red-700'
        }`}>
          {toast.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />} {toast.msg}
        </div>
      )}

      {loading && <p className="text-sm text-gray-500">Memuat jadwal…</p>}

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
          <button onClick={fetchList} className="ml-3 underline">Coba lagi</button>
        </div>
      )}

      {!loading && !error && jadwal.length === 0 && (
        <p className="text-sm text-gray-400 text-center py-10">Belum ada jadwal kerja.</p>
      )}

      {/* Grid kartu jadwal */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {jadwal.map((j) => (
          <Card key={j.id}>
            <div className="flex justify-between items-start mb-3">
              <div>
                <p className="font-bold text-gray-900">{j.nama}</p>
                <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                  <Clock size={12} /> {hariLabel(j.hari)}
                </p>
              </div>
              <span className={`text-[11px] font-semibold px-2 py-1 rounded-full ${
                j.aktif ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
              }`}>
                {j.aktif ? 'Aktif' : 'Nonaktif'}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs mb-4">
              <div>
                <p className="text-gray-400">Masuk</p>
                <p className="font-semibold text-gray-800">{j.jamMasuk}</p>
              </div>
              <div>
                <p className="text-gray-400">Pulang</p>
                <p className="font-semibold text-gray-800">{j.jamPulang}</p>
              </div>
              <div>
                <p className="text-gray-400">Toleransi</p>
                <p className="font-semibold text-gray-800">{j.toleransi} mnt</p>
              </div>
            </div>
            <Button size="sm" variant="outline" onClick={() => bukaEdit(j)}>
              <Pencil size={14} /> Edit Jadwal
            </Button>
          </Card>
        ))}
      </div>

      {/* Modal form */}
      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg p-6 space-y-4">
            <h3 className="text-lg font-bold text-gray-900">
              {editing.id ? 'Edit Jadwal' : 'Tambah Jadwal'}
            </h3>

            {editError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700 flex items-start gap-2">
                <AlertCircle size={16} className="shrink-0 mt-0.5" /> {editError}
              </div>
            )}

            <Input
              label="Nama Jadwal"
              value={editing.nama}
              onChange={(e) => setEditing({ ...editing, nama: e.target.value })}
              placeholder="cth. Jadwal Reguler Senin"
            />

            <div>
              <label className="text-sm font-medium text-gray-700 mb-1 block">Hari Kerja</label>
              <select
                value={editing.hari}
                onChange={(e) => setEditing({ ...editing, hari: Number(e.target.value) })}
                className="w-full h-11 px-3 rounded-xl border border-gray-300 text-sm bg-white outline-none focus:border-navy-500"
              >
                {HARI.map((h) => <option key={h.value} value={h.value}>{h.label}</option>)}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Jam Masuk"
                type="time"
                value={editing.jamMasuk}
                onChange={(e) => setEditing({ ...editing, jamMasuk: e.target.value })}
              />
              <Input
                label="Jam Pulang"
                type="time"
                value={editing.jamPulang}
                onChange={(e) => setEditing({ ...editing, jamPulang: e.target.value })}
              />
            </div>

            <Input
              label="Toleransi (menit)"
              type="number"
              min="0"
              value={editing.toleransi}
              onChange={(e) => setEditing({ ...editing, toleransi: parseInt(e.target.value || '0') })}
            />

            <label className="flex items-center justify-between p-3 rounded-xl bg-gray-50 cursor-pointer">
              <span className="text-sm font-medium text-gray-700">Jadwal Aktif</span>
              <input
                type="checkbox"
                checked={editing.aktif}
                onChange={(e) => setEditing({ ...editing, aktif: e.target.checked })}
                className="w-5 h-5 accent-navy-500"
              />
            </label>

            <div className="flex gap-2 pt-1">
              <Button variant="outline" onClick={() => setEditing(null)}>Batal</Button>
              <Button onClick={simpan} loading={saving}>
                <Save size={16} /> {saving ? 'Menyimpan…' : 'Simpan'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}