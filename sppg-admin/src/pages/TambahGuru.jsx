import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Save, User } from 'lucide-react';
import Card from '../components/Card';
import Button from '../components/Button';
import FaceRegistration from '../components/FaceRegistration';
import CredentialModal from '../components/CredentialModal';
import employeeService from '../services/employeeService';

const MATA_PELAJARAN = [
  'Matematika', 'Bahasa Indonesia', 'Bahasa Inggris', 'IPA', 'IPS',
  'PPKn', 'Seni Budaya', 'PJOK', 'Informatika', 'Agama',
  'Administrasi', 'Lainnya',
];

const initialForm = {
  nama: '',
  nip: '',
  jenisKelamin: '',
  email: '',
  noHp: '',
  mataPelajaran: '',
};

export default function TambahGuru() {
  const navigate = useNavigate();
  const [form, setForm] = useState(initialForm);
  const [photos, setPhotos] = useState({}); // { depan: {file,dataUrl,name,size}, ... }
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState(null);

  const [credential, setCredential] = useState(null);
  const [showCredential, setShowCredential] = useState(false);

  function setField(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  }

  function validate() {
    const e = {};

    if (!form.nama.trim()) e.nama = 'Nama wajib diisi.';
    else if (form.nama.trim().length < 3) e.nama = 'Nama minimal 3 karakter.';

    if (!form.nip.trim()) e.nip = 'NIP wajib diisi.';
    else if (!/^\d{6,20}$/.test(form.nip.trim())) e.nip = 'NIP harus berupa angka 6–20 digit.';

    if (!form.jenisKelamin) e.jenisKelamin = 'Jenis kelamin wajib dipilih.';

    if (!form.email.trim()) e.email = 'Email wajib diisi.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Format email tidak valid.';

    if (!form.noHp.trim()) e.noHp = 'No. HP wajib diisi.';
    else if (!/^0\d{8,14}$/.test(form.noHp.trim())) e.noHp = 'Nomor HP harus diawali 0 dan 9–15 digit.';

    if (!form.mataPelajaran) e.mataPelajaran = 'Mata pelajaran wajib dipilih.';

    const wajib = ['depan', 'kiri', 'kanan', 'atas', 'bawah'];
    const belum = wajib.filter((k) => !photos?.[k]?.file);
    if (belum.length) e.face = `Foto wajah belum lengkap: ${belum.join(', ')}.`;

    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function handleSubmit(ev) {
    ev.preventDefault();
    if (!validate()) {
      setToast({ type: 'error', text: 'Periksa kembali data yang belum lengkap.' });
      setTimeout(() => setToast(null), 3000);
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: form.nama,
        employee_number: form.nip,
        gender: form.jenisKelamin,
        email: form.email,
        phone: form.noHp,
        position: form.mataPelajaran,
      };

      // 1) Buat akun pegawai (response berisi temporary_password)
      const created = await employeeService.create(payload);
      const newId = created.id ?? created.data?.id;
      if (!newId) throw new Error('ID pegawai tidak ditemukan pada response create.');

      // 2) Upload 5 foto wajah — ambil File object dari photos[key].file
      const urutan = ['depan', 'kiri', 'kanan', 'atas', 'bawah'];
      const gagalUpload = [];
      for (const key of urutan) {
        const file = photos?.[key]?.file;
        if (!file) continue;
        try {
          await employeeService.uploadFaceImage(newId, file, key);
        } catch (e) {
          console.warn(`Gagal upload foto ${key}:`, e);
          gagalUpload.push(key);
        }
      }

      // 3) Tampilkan popup kredensial
      setCredential({
        name: created.name ?? form.nama,
        nip: created.employee_number ?? form.nip,
        email: created.email ?? form.email,
        temporary_password: created.temporary_password,
      });
      setShowCredential(true);

      // 4) Info bila ada foto yang gagal
      if (gagalUpload.length > 0) {
        setToast({
          type: 'error',
          text: `Akun dibuat, tetapi foto ${gagalUpload.join(', ')} gagal diunggah. Buka detail pegawai untuk mengunggah ulang.`,
        });
      } else {
        setToast({ type: 'success', text: 'Akun pegawai berhasil dibuat.' });
      }
      setTimeout(() => setToast(null), 4000);
    } catch (err) {
      console.error(err);
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        'Gagal menyimpan. Periksa koneksi atau server.';
      setToast({ type: 'error', text: msg });
      setTimeout(() => setToast(null), 3000);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Header halaman */}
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
          <h1 className="text-xl font-bold text-gray-900">Tambah Akun Guru / Karyawan</h1>
          <p className="text-sm text-gray-500">Lengkapi data dan ambil foto wajah untuk registrasi.</p>
        </div>
      </div>

      {/* Toast */}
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
        {/* ==== Data Diri ==== */}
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
                placeholder="Nama lengkap guru / karyawan"
              />
            </Field>

            <Field label="NIP" error={errors.nip} htmlFor="nip">
              <input
                id="nip"
                value={form.nip}
                onChange={(e) => setField('nip', e.target.value.replace(/\D/g, ''))}
                className={inputCls(errors.nip)}
                placeholder="Nomor induk pegawai"
                inputMode="numeric"
              />
            </Field>

            <Field label="Jenis Kelamin" error={errors.jenisKelamin} htmlFor="jenisKelamin">
              <select
                id="jenisKelamin"
                value={form.jenisKelamin}
                onChange={(e) => setField('jenisKelamin', e.target.value)}
                className={inputCls(errors.jenisKelamin)}
              >
                <option value="">Pilih jenis kelamin</option>
                <option value="Laki-laki">Laki-laki</option>
                <option value="Perempuan">Perempuan</option>
              </select>
            </Field>

            <Field label="Email" error={errors.email} htmlFor="email">
              <input
                id="email"
                type="email"
                value={form.email}
                onChange={(e) => setField('email', e.target.value)}
                className={inputCls(errors.email)}
                placeholder="nama@sekolah.sch.id"
              />
            </Field>

            <Field label="No. HP" error={errors.noHp} htmlFor="noHp">
              <input
                id="noHp"
                value={form.noHp}
                onChange={(e) => setField('noHp', e.target.value.replace(/\D/g, ''))}
                className={inputCls(errors.noHp)}
                placeholder="08xxxxxxxxxx"
                inputMode="numeric"
              />
            </Field>

            <Field label="Mata Pelajaran / Bagian" error={errors.mataPelajaran} htmlFor="mataPelajaran">
              <select
                id="mataPelajaran"
                value={form.mataPelajaran}
                onChange={(e) => setField('mataPelajaran', e.target.value)}
                className={inputCls(errors.mataPelajaran)}
              >
                <option value="">Pilih mata pelajaran</option>
                {MATA_PELAJARAN.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </Field>
          </div>
        </Card>

        {/* ==== Registrasi Wajah ==== */}
        <Card>
          <div className="flex items-center gap-2 mb-4">
            <User size={18} className="text-navy-500" />
            <h2 className="font-semibold text-gray-900">Registrasi Wajah</h2>
          </div>
          {errors.face && (
            <div className="mb-3 p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
              {errors.face}
            </div>
          )}
          <FaceRegistration photos={photos} onChange={setPhotos} />
        </Card>

        {/* ==== Aksi ==== */}
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={() => navigate('/data-guru')}
            className="h-10 px-4 rounded-lg border border-gray-300 text-gray-700 text-sm font-medium hover:bg-gray-50"
          >
            Batal
          </button>
          <Button type="submit" loading={submitting}>
            <Save size={16} /> {submitting ? 'Menyimpan…' : 'Simpan Akun'}
          </Button>
        </div>
      </form>

      {/* ==== Popup Kredensial ==== */}
      <CredentialModal
        open={showCredential}
        credential={credential}
        onClose={() => {
          setShowCredential(false);
          navigate('/data-guru');
        }}
      />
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