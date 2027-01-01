
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Button from '../components/Button';
import Input from '../components/Input';
import { AlertCircle } from 'lucide-react';

// Import logo baru
import logoSPPG from '../assets/logo SPPG.png';

export default function LoginAdmin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const { login, logout } = useAuth();
  const navigate = useNavigate();

  const validate = () => {
    const e = {};

    if (!email) {
      e.email = 'Email wajib diisi';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      e.email = 'Format email tidak valid';
    }

    if (!password) {
      e.password = 'Password wajib diisi';
    } else if (password.length < 6) {
      e.password = 'Password minimal 6 karakter';
    }

    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();

    if (!validate()) return;

    setLoading(true);

    try {
      const userData = await login(email.trim(), password);

      if (userData?.role !== 'admin') {
        await logout();
        setErrors({
          form: 'Akun ini bukan administrator.',
        });
        return;
      }

      navigate('/dashboard', { replace: true });

    } catch (err) {
      if (!err.response) {
        setErrors({
          form: 'Tidak bisa terhubung ke server. Pastikan API Laravel menyala.',
        });
      } else {
        setErrors({
          form:
            err.response.data?.message ||
            'Email atau password salah. Silakan coba lagi.',
        });
      }

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100">

      {/* Dekorasi latar */}
      <div className="pointer-events-none absolute -top-40 -left-40 w-[30rem] h-[30rem] rounded-full bg-blue-300/30 blur-3xl" />

      <div className="pointer-events-none absolute -bottom-40 -right-40 w-[30rem] h-[30rem] rounded-full bg-blue-400/20 blur-3xl" />

      {/* Grid titik halus */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            'radial-gradient(circle, rgb(37 99 235 / 0.15) 1px, transparent 1px)',
          backgroundSize: '22px 22px',
        }}
      />

      {/* Card utama */}
      <div className="relative w-full max-w-md">

        {/* Logo dan identitas aplikasi */}
        <div className="flex flex-col items-center mb-6">

          <div className="w-28 h-28 rounded-3xl bg-gradient-to-br from-navy-900 to-navy-700 shadow-xl shadow-blue-900/30 ring-1 ring-navy-700 flex items-center justify-center mb-3 overflow-hidden p-3">

            <img
              src={logoSPPG}
              alt="Logo SPPG"
              className="w-full h-full object-contain"
              onError={(e) => {
                e.currentTarget.style.display = 'none';

                const fallback = e.currentTarget.nextElementSibling;

                if (fallback) {
                  fallback.style.display = 'flex';
                }
              }}
            />

            <span
              style={{ display: 'none' }}
              className="w-full h-full items-center justify-center text-white font-extrabold text-2xl"
            >
              S
            </span>

          </div>

          <p className="text-sm font-semibold text-slate-700">
            SPPG Admin
          </p>

          <p className="text-xs text-slate-500">
            Presensi Guru &amp; Karyawan
          </p>

        </div>

        {/* Card form */}
        <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl shadow-slate-300/40 border border-slate-200 p-6 sm:p-8">

          <div className="mb-6">
            <h1 className="text-2xl font-bold text-slate-900">
              Masuk Admin
            </h1>

            <p className="text-sm text-slate-500 mt-1">
              Khusus administrator sekolah.
            </p>
          </div>

          {/* Error server/form */}
          {errors.form && (
            <div className="mb-5 flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">

              <AlertCircle size={18} className="shrink-0 mt-0.5" />

              <span>{errors.form}</span>

            </div>
          )}

          {/* Form login */}
          <form
            onSubmit={handleSubmit}
            className="space-y-4"
            noValidate
          >

            <Input
              label="Email"
              type="email"
              placeholder="admin@sppg.local"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setErrors({
                  ...errors,
                  email: undefined,
                  form: undefined,
                });
              }}
              error={errors.email}
            />

            <Input
              label="Password"
              type="password"
              placeholder="••••••••"
              showPasswordToggle
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setErrors({
                  ...errors,
                  password: undefined,
                  form: undefined,
                });
              }}
              error={errors.password}
            />

            <Button
              type="submit"
              size="lg"
              loading={loading}
            >
              Masuk
            </Button>

          </form>

          <p className="mt-4 text-center text-[11px] text-slate-400">
            Tidak ada registrasi. Hubungi administrator sekolah jika akun belum tersedia.
          </p>

        </div>

        {/* Copyright */}
        <p className="mt-6 text-center text-xs text-slate-400">
          © {new Date().getFullYear()} SPPG · Semua hak dilindungi
        </p>

      </div>

    </div>
  );
}
