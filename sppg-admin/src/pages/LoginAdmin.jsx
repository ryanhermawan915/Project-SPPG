import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Button from '../components/Button';
import Input from '../components/Input';
import { AlertCircle } from 'lucide-react';

export default function LoginAdmin() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const validate = () => {
    const e = {};
    if (!email) e.email = 'Email wajib diisi';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = 'Format email tidak valid';
    if (!password) e.password = 'Password wajib diisi';
    else if (password.length < 6) e.password = 'Password minimal 6 karakter';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    setLoading(true);
    await new Promise((r) => setTimeout(r, 800));
    if (email === 'admin@sekolah.sch.id' && password === 'admin123') {
      login({ name: 'Admin Sekolah', role: 'admin', email });
      navigate('/dashboard', { replace: true });
    } else {
      setErrors({ form: 'Email atau password salah. Silakan coba lagi.' });
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100">
      {/* ================= DEKORASI LATAR ================= */}
      {/* Lingkaran blur lembut */}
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

      {/* ================= CARD UTAMA ================= */}
      <div className="relative w-full max-w-md">
        {/* Logo + nama sistem (di atas card) */}
        <div className="flex flex-col items-center mb-6">
          <div className="w-20 h-20 rounded-2xl bg-white shadow-lg shadow-blue-200/60 ring-1 ring-slate-200 flex items-center justify-center mb-3 overflow-hidden">
            <img
              src="/logo-sppg.png"
              alt="Logo SPPG"
              className="w-20 h-20 object-contain"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
                const fallback = e.currentTarget.nextElementSibling;
                if (fallback) fallback.style.display = 'flex';
              }}
            />
            <span
              style={{ display: 'none' }}
              className="w-full h-full items-center justify-center text-blue-600 font-extrabold text-2xl"
            >
              S
            </span>
          </div>
        </div>

        {/* Card form */}
        <div className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-xl shadow-slate-300/40 border border-slate-200 p-6 sm:p-8">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-slate-900">Masuk Admin</h1>
            <p className="text-sm text-slate-500 mt-1">Khusus administrator sekolah.</p>
          </div>

          {/* Error server/form */}
          {errors.form && (
            <div className="mb-5 flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
              <AlertCircle size={18} className="shrink-0 mt-0.5" />
              <span>{errors.form}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <Input
              label="Email"
              type="email"
              placeholder="admin@sekolah.sch.id"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setErrors({ ...errors, email: undefined, form: undefined });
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
                setErrors({ ...errors, password: undefined, form: undefined });
              }}
              error={errors.password}
            />
            <Button type="submit" size="lg" loading={loading}>
              Masuk
            </Button>
          </form>

          {/* Kotak kredensial demo */}
          <div className="mt-6 p-3 rounded-xl bg-blue-50 border border-blue-100 text-xs text-slate-700">
            <p className="font-semibold text-blue-700 mb-1">Kredensial demo</p>
            <p>
              Email: <code className="font-mono text-slate-900">admin@sekolah.sch.id</code>
            </p>
            <p>
              Password: <code className="font-mono text-slate-900">admin123</code>
            </p>
          </div>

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