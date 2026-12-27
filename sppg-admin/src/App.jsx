
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';

import LoginAdmin from './pages/LoginAdmin';
import AdminLayout from './layouts/AdminLayout';
import Dashboard from './pages/Dashboard';
import DataGuru from './pages/DataGuru';
import VerifikasiPresensi from './pages/VerifikasiPresensi';
import KotakMasuk from './pages/KotakMasuk';
import ManajemenJadwal from './pages/ManajemenJadwal';
import PengaturanGeofence from './pages/PengaturanGeofence';
import TambahGuru from './pages/TambahGuru';
import EditGuru from './pages/EditGuru';
import DataPeriode from './pages/DataPeriode';
import ProfilAdmin from './pages/ProfilAdmin';
import RekapPresensi from './pages/RekapPresensi';

/**
 * ProtectedAdmin:
 *   - Belum login → /login
 *   - Login tapi bukan admin → /login
 *   - Mencegah user membuka halaman admin via URL langsung.
 */
function ProtectedAdmin({ children }) {
  const { user } = useAuth();

  if (!user || user.role !== 'admin') {
    return <Navigate to="/login" replace />;
  }

  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginAdmin />} />

      {/* Semua halaman admin dibungkus AdminLayout */}
      <Route
        element={
          <ProtectedAdmin>
            <AdminLayout />
          </ProtectedAdmin>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/data-guru" element={<DataGuru />} />
        <Route path="/verifikasi" element={<VerifikasiPresensi />} />
        <Route path="/rekap-presensi" element={<RekapPresensi />} />
        <Route path="/kotak-masuk" element={<KotakMasuk />} />
        <Route path="/jadwal" element={<ManajemenJadwal />} />
        <Route path="/pengaturan-geofence" element={<PengaturanGeofence />} />
        <Route path="/tambah-guru" element={<TambahGuru />} />
        <Route path="/edit-guru/:id" element={<EditGuru />} />
        <Route path="/periode" element={<DataPeriode />} />
        <Route path="/profil" element={<ProfilAdmin />} />
      </Route>

      {/* Default redirect */}
      <Route
        path="/"
        element={<Navigate to="/dashboard" replace />}
      />

      <Route
        path="*"
        element={<Navigate to="/dashboard" replace />}
      />
    </Routes>
  );
}
