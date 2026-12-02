import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User, Mail, ShieldCheck, Lock, Save, Eye, EyeOff, ArrowLeft,
  KeyRound, MonitorSmartphone, CheckCircle2, AlertCircle,
} from 'lucide-react';
import Card from '../components/Card';
import Button from '../components/Button';
import Modal from '../components/Modal';
import { useAuth } from '../context/AuthContext';
import profileService from '../services/profileService';

export default function ProfilAdmin() {
  const { user, changePassword, logout } = useAuth();
  const navigate = useNavigate();

  // view: 'info' | 'password'
  const [view, setView] = useState('info');

  /* ---------------- toast ---------------- */
  const [toast, setToast] = useState(null);
  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  /* ---------------- logout all ---------------- */
  const [logoutAllOpen, setLogoutAllOpen] = useState(false);
  const [loggingOutAll, setLoggingOutAll] = useState(false);

  const konfirmasiLogoutAll = async () => {
    setLoggingOutAll(true);
    try {
      await profileService.logoutAll();
      showToast('Berhasil logout dari semua perangkat.');
      setLogoutAllOpen(false);
      setTimeout(() => {
        logout();
        navigate('/login', { replace: true });
      }, 1000);
    } catch (err) {
      showToast(err?.response?.data?.message || 'Gagal logout semua perangkat.', 'error');
      setLoggingOutAll(false);
    }
  };

  /* ---------------- password form ---------------- */
  const [form, setForm] = useState({ current_password: '', new_password: '', confirm: '' });
  const [showPwd, setShowPwd] = useState({ current: false, next: false, confirm: false });
  const [savingPwd, setSavingPwd] = useState(false);

  const setField = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const togglePwd = (k) => setShowPwd((s) => ({ ...s, [k]: !s[k] }));

  const resetForm = () => {
    setForm({ current_password: '', new_password: '', confirm: '' });
    setShowPwd({ current: false, next: false, confirm: false });
  };

  const submitPwd = async (e) => {
    e.preventDefault();
    if (form.new_password.length < 8) {
      return showToast('Password baru minimal 8 karakter.', 'error');
    }
    if (form.new_password !== form.confirm) {
      return showToast('Konfirmasi password tidak cocok.', 'error');
    }
    setSavingPwd(true);
    try {
      await changePassword({
        current_password: form.current_password,
        new_password: form.new_password,
        new_password_confirmation: form.confirm,
      });
      showToast('Password berhasil diubah.');
      resetForm();
      setTimeout(() => setView('info'), 1200);
    } catch (err) {
      showToast(err?.response?.data?.message || 'Gagal mengubah password.', 'error');
    } finally {
      setSavingPwd(false);
    }
  };

  const inisial = user?.name?.[0]?.toUpperCase() ?? 'A';

  /* ================================================================
   * VIEW: GANTI PASSWORD
   * ================================================================ */
  if (view === 'password') {
    return (
      <div className="space-y-5 w-full">
        {/* Header dengan tombol kembali */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => { resetForm(); setView('info'); }}
            className="h-10 w-10 rounded-lg border border-gray-300 flex items-center justify-center text-gray-600 hover:bg-gray-50"
            title="Kembali"
          >
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="text-xl font-bold text-gray-900">Ganti Password</h1>
            <p className="text-sm text-gray-500">
              Gunakan kombinasi huruf, angka, dan simbol agar lebih aman.
            </p>
          </div>
        </div>

        {toast && (
          <div
            className={`p-3 rounded-xl border text-sm flex items-center gap-2 ${
              toast.type === 'success'
                ? 'bg-green-50 border-green-200 text-green-700'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            {toast.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
            {toast.msg}
          </div>
        )}

        {/* Kartu form melebar penuh */}
        <Card className="w-full">
          <form onSubmit={submitPwd} className="space-y-4">
            <PasswordField
              label="Password Saat Ini"
              value={form.current_password}
              onChange={(e) => setField('current_password', e.target.value)}
              show={showPwd.current}
              onToggle={() => togglePwd('current')}
              required
            />
            <PasswordField
              label="Password Baru"
              value={form.new_password}
              onChange={(e) => setField('new_password', e.target.value)}
              show={showPwd.next}
              onToggle={() => togglePwd('next')}
              hint="Minimal 8 karakter."
              required
            />
            <PasswordField
              label="Konfirmasi Password Baru"
              value={form.confirm}
              onChange={(e) => setField('confirm', e.target.value)}
              show={showPwd.confirm}
              onToggle={() => togglePwd('confirm')}
              required
            />

            <div className="flex justify-end gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={() => { resetForm(); setView('info'); }}
              >
                Batal
              </Button>
              <Button type="submit" loading={savingPwd}>
                <Save size={16} /> {savingPwd ? 'Menyimpan…' : 'Simpan Password'}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    );
  }

  /* ================================================================
   * VIEW: INFO PROFIL (default)
   * ================================================================ */
  return (
    <div className="space-y-5 w-full">
      {toast && (
        <div
          className={`p-3 rounded-xl border text-sm flex items-center gap-2 ${
            toast.type === 'success'
              ? 'bg-green-50 border-green-200 text-green-700'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {toast.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
          {toast.msg}
        </div>
      )}

      {/* ================= KARTU PROFIL (MELEBAR PENUH) ================= */}
      <Card className="w-full">
        <div className="flex flex-col md:flex-row md:items-center gap-5">
          {/* Avatar */}
          <div className="w-24 h-24 rounded-full bg-navy-100 text-navy-700 flex items-center justify-center text-4xl font-bold shrink-0">
            {inisial}
          </div>

          {/* Nama & email */}
          <div className="flex-1 min-w-0">
            <h2 className="text-xl font-bold text-gray-900 break-words">
              {user?.name ?? 'Administrator'}
            </h2>
            <p className="text-sm text-gray-500 break-words">{user?.email ?? '-'}</p>
            <span className="inline-flex items-center gap-1 mt-2 text-xs font-semibold text-navy-700 bg-navy-50 px-3 py-1 rounded-full">
              <ShieldCheck size={12} /> {(user?.role ?? 'admin').toUpperCase()}
            </span>
          </div>
        </div>

        {/* Info detail */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-5 pt-5 border-t border-gray-100">
          <InfoRow icon={<User size={16} />} label="Nama Lengkap" value={user?.name ?? '-'} />
          <InfoRow icon={<Mail size={16} />} label="Email" value={user?.email ?? '-'} />
          <InfoRow icon={<ShieldCheck size={16} />} label="Role" value={(user?.role ?? 'admin').toUpperCase()} />
          <InfoRow icon={<Lock size={16} />} label="Status Akun" value="Aktif" />
        </div>
      </Card>

      {/* ================= KARTU PENGATURAN AKUN (DI BAWAH PROFIL) ================= */}
      <Card className="w-full">
        <h3 className="font-semibold text-gray-900 mb-4">Pengaturan Akun</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <ActionCard
            icon={<KeyRound size={22} />}
            title="Ganti Password"
            desc="Perbarui password akun Anda secara berkala untuk menjaga keamanan."
            buttonLabel="Ganti Password"
            tone="primary"
            onClick={() => { resetForm(); setView('password'); }}
          />
          <ActionCard
            icon={<MonitorSmartphone size={22} />}
            title="Logout dari Semua Perangkat"
            desc="Keluar dari semua sesi aktif di perangkat lain. Anda perlu login kembali."
            buttonLabel="Logout Semua Perangkat"
            tone="danger"
            onClick={() => setLogoutAllOpen(true)}
          />
        </div>
      </Card>

      {/* ================= MODAL LOGOUT ALL ================= */}
      <Modal
        open={logoutAllOpen}
        title="Logout dari semua perangkat?"
        message="Anda akan keluar dari semua sesi aktif, termasuk perangkat ini. Anda perlu login kembali."
        confirmText={loggingOutAll ? 'Memproses…' : 'Ya, Logout Semua'}
        variant="danger"
        onCancel={() => !loggingOutAll && setLogoutAllOpen(false)}
        onConfirm={konfirmasiLogoutAll}
      />
    </div>
  );
}

/* ================= Sub-komponen ================= */

function InfoRow({ icon, label, value }) {
  return (
    <div className="flex items-center gap-3">
      <div className="w-10 h-10 rounded-lg bg-gray-100 text-gray-600 flex items-center justify-center shrink-0">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-xs text-gray-400">{label}</p>
        <p className="text-sm font-medium text-gray-800 break-words">{value}</p>
      </div>
    </div>
  );
}

function ActionCard({ icon, title, desc, buttonLabel, tone = 'primary', onClick }) {
  const toneMap = {
    primary: {
      iconBg: 'bg-navy-50 text-navy-700',
      btn: 'bg-navy-500 hover:bg-navy-600 text-white',
    },
    danger: {
      iconBg: 'bg-red-50 text-red-600',
      btn: 'bg-red-600 hover:bg-red-700 text-white',
    },
  };
  const t = toneMap[tone] ?? toneMap.primary;

  return (
    <div className="flex flex-col p-4 rounded-2xl border border-gray-200 bg-white hover:border-gray-300 hover:shadow-sm transition">
      <div className="flex items-start gap-3 mb-4">
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${t.iconBg}`}>
          {icon}
        </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-gray-900">{title}</p>
          <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{desc}</p>
        </div>
      </div>

      <button
        type="button"
        onClick={onClick}
        className={`mt-auto w-full h-10 rounded-xl text-sm font-semibold transition active:scale-[.99] ${t.btn}`}
      >
        {buttonLabel}
      </button>
    </div>
  );
}

function PasswordField({ label, value, onChange, show, onToggle, hint, required }) {
  return (
    <div>
      <label className="block text-xs font-medium text-gray-600 mb-1">{label}</label>
      <div className="relative">
        <input
          type={show ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          required={required}
          className="w-full h-11 pl-3 pr-10 rounded-xl border border-gray-300 text-sm outline-none focus:ring-2 focus:border-navy-500 focus:ring-navy-100 transition"
        />
        <button
          type="button"
          onClick={onToggle}
          className="absolute inset-y-0 right-2 flex items-center text-gray-400 hover:text-gray-600"
          tabIndex={-1}
        >
          {show ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
      {hint && <p className="text-[11px] text-gray-400 mt-1">{hint}</p>}
    </div>
  );
}