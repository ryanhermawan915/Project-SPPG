import { useEffect, useState } from 'react';
import { Plus, Pencil, Save, CheckCircle2, Clock, Power } from 'lucide-react';
import Card from '../components/Card';
import Button from '../components/Button';
import Input from '../components/Input';
import academicPeriodService from '../services/academicPeriodService';

const emptyForm = {
  id: null,
  academic_year: '',
  semester: 'odd',
  start_date: '',
  end_date: '',
  is_active: true,
};

export default function DataPeriode() {
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 2500);
  };

  const fetchList = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await academicPeriodService.list();
      setList(Array.isArray(data) ? data : data.items ?? []);
    } catch (e) {
      setError(e?.response?.data?.message || e.message || 'Gagal memuat periode.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchList(); }, []);

  const bukaTambah = () => setEditing({ ...emptyForm });

  const bukaEdit = (row) => setEditing({
    id: row.id,
    academic_year: row.academic_year ?? '',
    semester: row.semester ?? 'odd',
    start_date: (row.start_date ?? '').slice(0, 10),
    end_date: (row.end_date ?? '').slice(0, 10),
    is_active: Boolean(row.is_active),
  });

  const simpan = async () => {
    if (!/^\d{4}\/\d{4}$/.test(editing.academic_year.trim())) return alert('Tahun ajaran harus berformat 2026/2027.');
    if (!editing.start_date || !editing.end_date) return alert('Tanggal mulai & selesai wajib diisi.');
    if (editing.end_date <= editing.start_date) return alert('Tanggal selesai harus setelah tanggal mulai.');

    const payload = {
      academic_year: editing.academic_year.trim(),
      semester: editing.semester,
      start_date: editing.start_date,
      end_date: editing.end_date,
    };

    setSaving(true);
    try {
      if (editing.id == null) {
        await academicPeriodService.create(payload);
        showToast('Periode baru ditambahkan.');
      } else {
        await academicPeriodService.update(editing.id, payload);
        showToast('Periode diperbarui.');
      }
      setEditing(null);
      await fetchList();
    } catch (e) {
      const apiErrors = e?.response?.data?.errors;
      const firstError = apiErrors ? Object.values(apiErrors)[0]?.[0] : null;
      const msg = firstError || e?.response?.data?.message || e.message || 'Gagal menyimpan.';
      showToast(msg, 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleAktif = async (row) => {
    try {
      if (row.is_active) await academicPeriodService.deactivate(row.id);
      else await academicPeriodService.activate(row.id);
      showToast(row.is_active ? 'Periode dinonaktifkan.' : 'Periode diaktifkan.');
      await fetchList();
    } catch (e) {
      showToast(e?.response?.data?.message || 'Gagal mengubah status.', 'error');
    }
  };

  if (loading) return <p className="text-sm text-gray-500">Memuat periode…</p>;
  if (error) return (
    <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
      {error}
      <button onClick={fetchList} className="ml-3 underline">Coba lagi</button>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl font-bold">Periode Akademik</h2>
          <p className="text-sm text-gray-500">Kelola periode aktif untuk presensi.</p>
        </div>
        <Button onClick={bukaTambah}>
          <Plus size={16} /> Tambah Periode
        </Button>
      </div>

      {toast && (
        <div className={`p-3 rounded-xl border text-sm flex items-center gap-2 ${
          toast.type === 'success'
            ? 'bg-green-50 border-green-200 text-green-700'
            : 'bg-red-50 border-red-200 text-red-700'
        }`}>
          <CheckCircle2 size={16} /> {toast.msg}
        </div>
      )}

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-gray-500 border-b">
                <th className="py-2 pr-3">Tahun Ajaran</th>
                <th className="py-2 pr-3">Semester</th>
                <th className="py-2 pr-3">Mulai</th>
                <th className="py-2 pr-3">Selesai</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {list.map((row) => (
                <tr key={row.id} className="border-b last:border-0">
                  <td className="py-2 pr-3 font-medium">{row.academic_year}</td>
                  <td className="py-2 pr-3">{row.semester === 'odd' ? 'Ganjil' : row.semester === 'even' ? 'Genap' : row.semester}</td>
                  <td className="py-2 pr-3">{row.start_date}</td>
                  <td className="py-2 pr-3">{row.end_date}</td>
                  <td className="py-2 pr-3">
                    <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2 py-1 rounded-full ${
                      row.is_active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                    }`}>
                      <Clock size={12} /> {row.is_active ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </td>
                  <td className="py-2 pr-3">
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => bukaEdit(row)}>
                        <Pencil size={14} /> Edit
                      </Button>
                      <Button
                        size="sm"
                        variant={row.is_active ? 'outline' : 'success'}
                        onClick={() => toggleAktif(row)}
                      >
                        <Power size={14} /> {row.is_active ? 'Nonaktifkan' : 'Aktifkan'}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {list.length === 0 && (
                <tr><td colSpan={6} className="py-6 text-center text-gray-400">Belum ada periode.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {editing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg p-6 space-y-4">
            <h3 className="text-lg font-bold">{editing.id ? 'Edit Periode' : 'Tambah Periode'}</h3>
            <Input
              label="Tahun Ajaran"
              value={editing.academic_year}
              onChange={(e) => setEditing({ ...editing, academic_year: e.target.value })}
              placeholder="cth. 2026/2027"
            />
            <div>
              <label className="text-sm font-medium text-gray-700 mb-1 block">Semester</label>
              <select
                value={editing.semester}
                onChange={(e) => setEditing({ ...editing, semester: e.target.value })}
                className="w-full h-11 px-3 rounded-xl border border-gray-300 text-sm bg-white outline-none focus:border-navy-500"
              >
                <option value="odd">Ganjil</option>
                <option value="even">Genap</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Tanggal Mulai" type="date"
                value={editing.start_date}
                onChange={(e) => setEditing({ ...editing, start_date: e.target.value })}
              />
              <Input
                label="Tanggal Selesai" type="date"
                value={editing.end_date}
                onChange={(e) => setEditing({ ...editing, end_date: e.target.value })}
              />
            </div>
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