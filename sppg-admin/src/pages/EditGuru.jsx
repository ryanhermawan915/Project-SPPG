
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save, User, Camera, CheckCircle } from 'lucide-react';
import Card from '../components/Card';
import Button from '../components/Button';
import FaceRegistration from '../components/FaceRegistration';
import { employeeService } from '../services/employeeService';

const MATA_PELAJARAN = [
  'Matematika', 'Bahasa Indonesia', 'Bahasa Inggris', 'IPA', 'IPS',
  'PPKn', 'Seni Budaya', 'PJOK', 'Informatika', 'Agama',
  'Administrasi', 'Lainnya',
];

const FACE_ANGLES = ['depan', 'kiri', 'kanan', 'atas', 'bawah', 'senyum'];

const emptyForm = {
  nama: '',
  nip: '',
  email: '',
  noHp: '',
  jabatan: '',
};

export default function EditGuru() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [form, setForm] = useState(emptyForm);
  const [photos, setPhotos] = useState({});
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [savingPhotos, setSavingPhotos] = useState(false);
  const [toast, setToast] = useState(null);
  const [faceProfile, setFaceProfile] = useState(null);

  // Memuat data pegawai dan foto wajah lama.
  useEffect(() => {
    let cancelled = false;

    async function loadEmployee() {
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

        setFaceProfile(d.face_profile ?? null);

        const images = d.face_profile?.images ?? [];
        const loadedPhotos = {};

        // Urutkan berdasarkan waktu terbaru.
        const sortedImages = [...images].sort(
          (a, b) => new Date(b.created_at) - new Date(a.created_at)
        );

        // Ambil satu foto terbaru untuk setiap sudut.
        for (const angle of FACE_ANGLES) {
          const image = sortedImages.find((item) => item.angle === angle);

          if (!image) continue;

          try {
            const response = await employeeService.getFaceImage(
              id,
              image.id
            );

            if (cancelled) return;

            const blob = response.data;
            const mimeType = blob.type || 'image/jpeg';
            const extension = mimeType.split('/')[1] || 'jpg';

            const file = new File(
              [blob],
              `foto-${angle}.${extension}`,
              { type: mimeType }
            );

            const dataUrl = await blobToDataUrl(blob);

            if (cancelled) return;

            loadedPhotos[angle] = {
              file,
              dataUrl,
              name: `Foto ${angle} (tersimpan)`,
              size: file.size,
            };
          } catch (error) {
            console.error(`Gagal memuat foto ${angle}:`, error);
          }
        }

        if (!cancelled) {
          setPhotos(loadedPhotos);
        }
      } catch (error) {
        if (!cancelled) {
          setLoadError(
            error?.response?.data?.message ||
            'Gagal memuat data pegawai.'
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadEmployee();

    return () => {
      cancelled = true;
    };
  }, [id]);

  function setField(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  }

  function validate() {
    const nextErrors = {};

    if (!form.nama.trim()) {
      nextErrors.nama = 'Nama wajib diisi.';
    } else if (form.nama.trim().length < 3) {
      nextErrors.nama = 'Nama minimal 3 karakter.';
    }

    if (form.nip.trim() && !/^\d{6,20}$/.test(form.nip.trim())) {
      nextErrors.nip = 'NIP harus berupa angka 6-20 digit.';
    }

    if (!form.email.trim()) {
      nextErrors.email = 'Email wajib diisi.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      nextErrors.email = 'Format email tidak valid.';
    }

    if (form.noHp.trim() && !/^0\d{8,14}$/.test(form.noHp.trim())) {
      nextErrors.noHp = 'Nomor HP harus diawali 0 dan 9-15 digit.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  // Menyimpan data diri saja.
  async function handleSubmit(ev) {
    ev.preventDefault();

    if (!validate()) return;

    setSubmitting(true);
    setToast(null);

    try {
      await employeeService.update(id, {
        name: form.nama.trim(),
        email: form.email.trim(),
        employee_number: form.nip.trim() || null,
        phone: form.noHp.trim() || null,
        position: form.jabatan || null,
      });

      setToast({
        type: 'success',
        text: 'Data pegawai berhasil diperbarui.',
      });
    } catch (error) {
      const apiErrors = error?.response?.data?.errors;
      const firstError = apiErrors
        ? Object.values(apiErrors)[0]?.[0]
        : null;

      setToast({
        type: 'error',
        text:
          firstError ||
          error?.response?.data?.message ||
          'Gagal menyimpan perubahan data diri.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  // Menyimpan enam foto dan menjalankan enrollment ulang.
  async function handleSavePhotos() {
    const missing = FACE_ANGLES.filter((angle) => !photos[angle]?.file);

    if (missing.length > 0) {
      setToast({
        type: 'error',
        text: `Foto belum lengkap: ${missing.join(', ')}.`,
      });
      return;
    }

    setSavingPhotos(true);
    setToast(null);

    try {
      const result = await employeeService.uploadFaceImages(id, photos);

      setFaceProfile((current) => ({
        ...current,
        is_active: true,
        total_images: 6,
        model_version: result?.model_version ?? current?.model_version,
        registered_at: result?.registered_at ?? new Date().toISOString(),
      }));

      setToast({
        type: 'success',
        text: 'Enam foto berhasil disimpan dan enrollment wajah berhasil diproses.',
      });
    } catch (error) {
      const apiErrors = error?.response?.data?.errors;
      const firstError = apiErrors
        ? Object.values(apiErrors)[0]?.[0]
        : null;

      setToast({
        type: 'error',
        text:
          firstError ||
          error?.response?.data?.message ||
          error?.message ||
          'Gagal menyimpan foto wajah.',
      });
    } finally {
      setSavingPhotos(false);
    }
  }

  const jabatanOptions =
    form.jabatan && !MATA_PELAJARAN.includes(form.jabatan)
      ? [form.jabatan, ...MATA_PELAJARAN]
      : MATA_PELAJARAN;

  const photoCount = FACE_ANGLES.filter(
    (angle) => Boolean(photos[angle]?.file)
  ).length;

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
          <h1 className="text-xl font-bold text-gray-900">
            Edit Data Guru / Karyawan
          </h1>
          <p className="text-sm text-gray-500">
            Perbarui data diri dan foto wajah pegawai.
          </p>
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
                onChange={(e) =>
                  setField('nip', e.target.value.replace(/\D/g, ''))
                }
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
                onChange={(e) =>
                  setField('noHp', e.target.value.replace(/\D/g, ''))
                }
                className={inputCls(errors.noHp)}
                inputMode="numeric"
              />
            </Field>

            <Field
              label="Mata Pelajaran / Bagian"
              error={errors.jabatan}
              htmlFor="jabatan"
            >
              <select
                id="jabatan"
                value={form.jabatan}
                onChange={(e) => setField('jabatan', e.target.value)}
                className={inputCls(errors.jabatan)}
              >
                <option value="">Pilih mata pelajaran</option>
                {jabatanOptions.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </Field>
          </div>

          <div className="flex justify-end mt-5">
            <Button type="submit" loading={submitting}>
              <Save size={16} />
              {submitting ? 'Menyimpan...' : 'Simpan Data Diri'}
            </Button>
          </div>
        </Card>
      </form>

      <Card>
        <div className="flex items-center gap-2 mb-2">
          <Camera size={18} className="text-navy-500" />
          <h2 className="font-semibold text-gray-900">Foto Wajah</h2>
        </div>

        <p className="text-sm text-gray-500 mb-4">
          Foto yang sudah tersimpan akan ditampilkan otomatis. Ganti hanya
          foto yang ingin diperbarui.
        </p>

        {faceProfile?.is_active ? (
          <div className="mb-4 flex items-center gap-2 text-sm text-green-700">
            <CheckCircle size={16} />
            Profil wajah aktif.
          </div>
        ) : (
          <div className="mb-4 p-3 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-800">
            Profil wajah belum aktif atau belum memiliki enam foto lengkap.
          </div>
        )}

        <FaceRegistration
          photos={photos}
          onChange={setPhotos}
        />

        <div className="mt-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <p className="text-sm text-gray-600">
            Foto tersedia: <strong>{photoCount}/6</strong>
          </p>

          <Button
            type="button"
            loading={savingPhotos}
            disabled={savingPhotos || photoCount !== 6}
            onClick={handleSavePhotos}
          >
            <Save size={16} />
            {savingPhotos ? 'Memproses Enrollment...' : 'Simpan Foto Wajah'}
          </Button>
        </div>
      </Card>
    </div>
  );
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Gagal membaca foto.'));
    reader.readAsDataURL(blob);
  });
}

function Field({ label, htmlFor, error, children }) {
  return (
    <div>
      <label
        htmlFor={htmlFor}
        className="block text-xs font-medium text-gray-600 mb-1"
      >
        {label}
      </label>
      {children}
      {error && (
        <p className="text-[11px] text-red-600 mt-1">{error}</p>
      )}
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
