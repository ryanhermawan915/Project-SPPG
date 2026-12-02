import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save, User } from 'lucide-react';
import Card from '../components/Card';
import Button from '../components/Button';
import employeeService from '../services/employeeService';

const MATA_PELAJARAN = [
  'Matematika', 'Bahasa Indonesia', 'Bahasa Inggris', 'IPA', 'IPS',
  'PPKn', 'Seni Budaya', 'PJOK', 'Informatika', 'Agama',
  'Administrasi', 'Lainnya',
];

const emptyForm = { nama: '', nip: '', email: '', noHp: '', jabatan: '' };

export default function EditGuru() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState(null);

  // Ambil data pegawai dari API
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const d = await employeeService.detail(id);
        if (cancelled) return;
        setForm({
          nama: d.name ?? '',
          nip: d.employee_number ?? '',
          email: d.email ?? '',
          noHp: d.phone ?? '',
          jabatan: d.position ?? '',
        });
      } catch (err) {
        if (!cancelled) {
          setLoadError(err?.response?.data?.message || 'Gagal memuat data pegawai.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [id]);

  function setField(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  }

  function validate() {
    const e = {};
    if (!form.nama.trim()) e.nama = 'Nama wajib diisi.';
    else if (form.nama.trim().length < 3) e.nama = 'Nama minimal 3 karakter.';

    if (form.nip.trim() && !/^\d{6,20}$/.test(form.nip.trim())) {
      e.nip = 'NIP harus berupa angka 6–20 digit.';
    }

    if (!form.email.trim()) e.email = 'Email wajib diisi.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Format email tidak valid.';

    if (form.noHp.trim() && !/^0\d{8,14}$/.test(form.noHp.trim())) {
      e.noHp = 'Nomor HP harus diawali 0 dan 9–15 digit.';
    }

    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(ev) {
    ev.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      await employeeService.update(id, {
        name: form.nama.trim(),
        email: form.email.trim(),
        employee_number: form.nip.trim() || null,
        phone: form.noHp.trim() || null,
        position: form.jabatan || null,
      });
      setToast({ type: 'success', text: 'Data pegawai berhasil diperbarui.' });
      setTimeout(() => navigate('/data-guru'), 900);
    } catch (err) {
      const apiErrors = err?.response?.data?.errors;
      const firstError = apiErrors ? Object.values(apiErrors)[0]?.[0] : null;
      setToast({
        type: 'error',
        text: firstError || err?.response?.data?.message || 'Gagal menyimpan perubahan.',
      });
      setTimeout(() => setToast(null), 3500);
    } finally {
      setSubmitting(false);
    }
  }

  // Pastikan jabatan lama tetap muncul di dropdown walau tidak ada di daftar
  const jabatanOptions =
    form.jabatan && !MATA_PELAJARAN.includes(form.jabatan)
      ? [form.jabatan, ...MATA_PELAJARAN]
      : MATA_PELAJARAN;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="w-8 h-8 border-4 border-navy-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="p-6 bg-red-50 border border-red-200 rounded-2xl text-center space-y-3">
        <p className="text-red-700 font-medium">{loadError}</p>
        <button
          type="button"
          onClick={() => navigate('/data-guru')}
          className="h-10 px-4 rounded-lg border border-gray-300 text-sm font-medium bg-white hover:bg-gray-50"
        >
          Kembali ke Data Guru
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate('/data-guru')}
          className="h-10 w-10 rounded-lg border border-gray-300 flex items-center justify-center text-gray-600 hover:bg-gray-50"
          title="Kembali"
        >
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 className="text-xl font-bold text-gray-900">Edit Data Guru / Karyawan</h1>
          <p className="text-sm text-gray-500">Perbarui data diri. Foto wajah tidak diubah di halaman ini.</p>
        </div>
      </div>

      {toast && (
        <div
          className={`p-3 rounded-xl text-sm border flex items-center gap-2 ${
            toast.type === 'success'
              ? 'bg-green-50 border-green-200 text-green-700'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {toast.text}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Card>
          <div className="flex items-center gap-2 mb-4">
            <User size={18} className="text-navy-500" />
            <h2 className="font-semibold text-gray-900">Data Diri</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Nama Lengkap" error={errors.nama} htmlFor="nama">
              <input
                id="nama"
                value={form.nama}
                onChange={(e) => setField('nama', e.target.value)}
                className={inputCls(errors.nama)}
              />
            </Field>

            <Field label="NIP" error={errors.nip} htmlFor="nip">
              <input
                id="nip"
                value={form.nip}
                onChange={(e) => setField('nip', e.target.value.replace(/\D/g, ''))}
                className={inputCls(errors.nip)}
                inputMode="numeric"
              />
            </Field>

            <Field label="Email" error={errors.email} htmlFor="email">
              <input
                id="email"
                type="email"
                value={form.email}
                onChange={(e) => setField('email', e.target.value)}
                className={inputCls(errors.email)}
              />
            </Field>

            <Field label="No. HP" error={errors.noHp} htmlFor="noHp">
              <input
                id="noHp"
                value={form.noHp}
                onChange={(e) => setField('noHp', e.target.value.replace(/\D/g, ''))}
                className={inputCls(errors.noHp)}
                inputMode="numeric"
              />
            </Field>

            <Field label="Mata Pelajaran / Bagian" error={errors.jabatan} htmlFor="jabatan">
              <select
                id="jabatan"
                value={form.jabatan}
                onChange={(e) => setField('jabatan', e.target.value)}
                className={inputCls(errors.jabatan)}
              >
                <option value="">Pilih mata pelajaran</option>
                {jabatanOptions.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </Field>
          </div>
        </Card>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => navigate('/data-guru')}
            className="h-10 px-4 rounded-lg border border-gray-300 text-gray-700 text-sm font-medium hover:bg-gray-50"
          >
            Batal
          </button>
          <Button type="submit" loading={submitting}>
            <Save size={16} /> {submitting ? 'Menyimpan…' : 'Simpan Perubahan'}
          </Button>
        </div>
      </form>
    </div>
  );
}

function Field({ label, htmlFor, error, children }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="block text-xs font-medium text-gray-600 mb-1">
        {label}
      </label>
      {children}
      {error && <p className="text-[11px] text-red-600 mt-1">{error}</p>}
    </div>
  );
}

function inputCls(err) {
  return `w-full h-10 px-3 rounded-lg border text-sm outline-none focus:ring-2 transition ${
    err
      ? 'border-red-400 focus:border-red-500 focus:ring-red-100'
      : 'border-gray-300 focus:border-navy-500 focus:ring-navy-100'
  }`;
}