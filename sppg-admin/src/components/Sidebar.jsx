import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, ClipboardCheck, Mail, Calendar, MapPin,
  LogOut, ShieldCheck, CalendarRange, UserCircle,
} from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import Modal from './Modal';

const menus = [
  { to: '/dashboard',           label: 'Dashboard',             icon: LayoutDashboard },
  { to: '/data-guru',           label: 'Data Guru & Karyawan',  icon: Users },
  { to: '/periode',             label: 'Periode Akademik',      icon: CalendarRange },
  { to: '/verifikasi',          label: 'Verifikasi Presensi',   icon: ClipboardCheck },
  { to: '/kotak-masuk',         label: 'Kotak Masuk',           icon: Mail },
  { to: '/jadwal',              label: 'Manajemen Jadwal',      icon: Calendar },
  { to: '/pengaturan-geofence', label: 'Lokasi Presensi',       icon: MapPin },
  { to: '/profil',              label: 'Profil Admin',          icon: UserCircle },   // ← GANTI
];

export default function Sidebar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [logoutOpen, setLogoutOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <>
      {/* fixed left, lebar 64 (256px), full height */}
      <aside className="fixed top-0 left-0 w-64 h-screen bg-white border-r border-gray-200 flex flex-col z-40">
        {/* ================= Brand ================= */}
        <div className="h-16 flex items-center gap-3 px-5 border-b border-gray-100 shrink-0">
          {/* Logo gambar, fallback ke ikon shield jika file belum ada */}
          <div className="w-10 h-10 rounded-xl bg-navy-50 ring-1 ring-navy-100 flex items-center justify-center overflow-hidden shrink-0">
            <img
              src="/logo-sppg.png"
              alt="Logo SPPG"
              className="w-8 h-8 object-contain"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
                e.currentTarget.nextElementSibling.style.display = 'flex';
              }}
            />
            <ShieldCheck
              size={20}
              className="text-navy-700 hidden"
            />
          </div>
          <div className="min-w-0">
            <p className="font-extrabold text-gray-900 leading-tight truncate">SPPG Admin</p>
            <p className="text-[11px] text-gray-500 truncate">Presensi Guru &amp; Karyawan</p>
          </div>
        </div>

        {/* ================= Menu ================= */}
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          {menus.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
                  isActive
                    ? 'bg-navy-50 text-navy-700 border-l-[3px] border-navy-500'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900 border-l-[3px] border-transparent'
                }`
              }
            >
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* ================= User + Logout ================= */}
        <div className="border-t border-gray-100 p-3 shrink-0 space-y-2">
          {/* Info user — bisa diklik untuk ke halaman profil */}
          <NavLink
            to="/profil"
            className={({ isActive }) =>
              `flex items-center gap-3 px-2 py-2 rounded-lg transition ${
                isActive ? 'bg-navy-50' : 'hover:bg-gray-50'
              }`
            }
          >
            <div className="w-9 h-9 rounded-full bg-navy-100 text-navy-700 flex items-center justify-center font-bold text-sm shrink-0">
              {user?.name?.[0]?.toUpperCase() ?? 'A'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-gray-900 truncate">{user?.name ?? 'Admin'}</p>
              <p className="text-[11px] text-gray-500 truncate">{user?.email ?? '-'}</p>
            </div>
          </NavLink>

          {/* Tombol logout */}
          <button
            type="button"
            onClick={() => setLogoutOpen(true)}
            className="group w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-semibold
                       text-red-600 bg-red-50 border border-red-100
                       hover:bg-red-100 hover:border-red-200 hover:text-red-700
                       focus:outline-none focus:ring-2 focus:ring-red-200
                       active:scale-[.99] transition"
            title="Keluar dari aplikasi"
          >
            <span className="w-7 h-7 rounded-md bg-white text-red-600 flex items-center justify-center
                             ring-1 ring-red-100 group-hover:ring-red-200 transition">
              <LogOut size={15} />
            </span>
            <span className="flex-1 text-left">Logout</span>
          </button>
        </div>
      </aside>

      {/* Konfirmasi logout */}
      <Modal
        open={logoutOpen}
        title="Keluar dari aplikasi?"
        message="Anda perlu login kembali untuk mengakses dashboard admin."
        confirmText="Ya, Keluar"
        variant="danger"
        onCancel={() => setLogoutOpen(false)}
        onConfirm={handleLogout}
      />
    </>
  );
}