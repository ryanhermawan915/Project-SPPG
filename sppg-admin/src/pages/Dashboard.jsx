import { useNavigate } from 'react-router-dom';
import { useMemo } from 'react';
import {
  Users, UserCheck, Clock, Mail, TrendingUp, ArrowRight,
  CalendarDays, MapPin, ClipboardCheck, UserPlus, Inbox, Activity,
} from 'lucide-react';
import Card from '../components/Card';
import Badge from '../components/Badge';
import { initialGuru, initialPresensi, initialPengajuan } from '../data/dummyData';

const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export default function Dashboard() {
  const navigate = useNavigate();
  const today = new Date();
  const tanggalTeks = `${HARI[today.getDay()]}, ${today.getDate()} ${BULAN[today.getMonth()]} ${today.getFullYear()}`;

  // ================== STATISTIK ==================
  const stats = useMemo(() => {
    const totalPegawai = initialGuru.length;
    const akunAktif = initialGuru.filter((g) => g.status === 'aktif').length;
    const pendingApproval = initialGuru.filter((g) => g.status === 'pending').length;
    const pengajuanMenunggu = initialPengajuan.filter((p) => p.status === 'Menunggu').length;

    const hariIni = '2026-10-06';
    const presensiHariIni = initialPresensi.filter((p) => p.tanggal === hariIni);
    const hadir = presensiHariIni.filter((p) => p.status === 'Hadir').length;
    const terlambat = presensiHariIni.filter((p) => p.status === 'Terlambat').length;
    const izin = presensiHariIni.filter((p) => p.status === 'Izin').length;
    const sakit = presensiHariIni.filter((p) => p.status === 'Sakit').length;
    const alpha = presensiHariIni.filter((p) => p.status === 'Alpha').length;

    return {
      totalPegawai, akunAktif, pendingApproval, pengajuanMenunggu,
      presensiHariIni: { hadir, terlambat, izin, sakit, alpha, total: presensiHariIni.length },
    };
  }, []);

  // ================== CHART DATA ==================
  const chart = useMemo(() => {
    const { hadir, terlambat, izin, sakit, alpha, total } = stats.presensiHariIni;
    const pct = (n) => (total === 0 ? 0 : Math.round((n / total) * 100));
    return [
      { label: 'Hadir',     value: hadir,     pct: pct(hadir),     color: 'bg-success',  ring: 'stroke-success' },
      { label: 'Terlambat', value: terlambat, pct: pct(terlambat), color: 'bg-warning',  ring: 'stroke-warning' },
      { label: 'Izin',      value: izin,      pct: pct(izin),      color: 'bg-info',     ring: 'stroke-info' },
      { label: 'Sakit',     value: sakit,     pct: pct(sakit),     color: 'bg-info',     ring: 'stroke-info' },
      { label: 'Alpha',     value: alpha,     pct: pct(alpha),     color: 'bg-danger',   ring: 'stroke-danger' },
    ];
  }, [stats]);

  const kehadiranRate = stats.presensiHariIni.total
    ? Math.round((stats.presensiHariIni.hadir / stats.presensiHariIni.total) * 100)
    : 0;

  return (
    <div className="space-y-6">
      {/* ================= 4 STAT CARD ================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <StatCard
          icon={<Users size={20} />}
          label="Total Pegawai"
          value={stats.totalPegawai}
          tone="navy"
          hint="Guru & karyawan terdaftar"
        />
        <StatCard
          icon={<UserCheck size={20} />}
          label="Akun Aktif"
          value={stats.akunAktif}
          tone="success"
          hint="Dapat login ke aplikasi"
          onClick={() => navigate('/data-guru?status=aktif')}
        />
        <StatCard
          icon={<Clock size={20} />}
          label="Pending Approval"
          value={stats.pendingApproval}
          tone="warning"
          hint="Menunggu verifikasi"
          onClick={() => navigate('/data-guru?status=pending')}
        />
        <StatCard
          icon={<Mail size={20} />}
          label="Pengajuan Izin"
          value={stats.pengajuanMenunggu}
          tone="info"
          hint="Perlu diproses admin"
          onClick={() => navigate('/kotak-masuk')}
        />
      </div>

      {/* ================= 2 KOLOM: CHART + PENDING ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart (2/3) */}
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-bold text-gray-900 text-lg">Rekap Presensi Hari Ini</h3>
              <p className="text-xs text-gray-500">Total {stats.presensiHariIni.total} catatan</p>
            </div>
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <TrendingUp size={16} className="text-navy-500" />
              <span>Kehadiran {kehadiranRate}%</span>
            </div>
          </div>

          {stats.presensiHariIni.total === 0 ? (
            <EmptyChart />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Donut ring */}
              <div className="flex items-center justify-center relative">
                <svg viewBox="0 0 120 120" className="w-40 h-40 -rotate-90">
                  <circle cx="60" cy="60" r="48" fill="none" strokeWidth="14" className="stroke-gray-100" />
                  <DonutSegments chart={chart} radius={48} stroke={14} />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-3xl font-extrabold text-gray-900">{kehadiranRate}%</span>
                  <span className="text-[11px] text-gray-500">Kehadiran</span>
                </div>
              </div>

              {/* Legend + detail bar */}
              <div className="space-y-2.5">
                {chart.map((c) => (
                  <div key={c.label} className="flex items-center gap-3 text-sm">
                    <span className={`w-3 h-3 rounded-full ${c.color}`} />
                    <span className="flex-1 text-gray-700">{c.label}</span>
                    <span className="font-semibold text-gray-900">{c.value}</span>
                    <span className="text-xs text-gray-400 w-10 text-right">({c.pct}%)</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Bar lengkap di bawah (opsional, tetap ditampilkan untuk detail) */}
          {stats.presensiHariIni.total > 0 && (
            <div className="mt-6 pt-4 border-t border-gray-100 space-y-2">
              {chart.map((c) => (
                <div key={c.label}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-gray-500">{c.label}</span>
                    <span className="text-gray-700 font-medium">{c.value} · {c.pct}%</span>
                  </div>
                  <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div className={`h-full ${c.color} rounded-full`} style={{ width: `${c.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Pending list (1/3) */}
        <Card className="flex flex-col">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h3 className="font-bold text-gray-900">Menunggu Persetujuan</h3>
              <p className="text-xs text-gray-500">{stats.pendingApproval} pendaftar baru</p>
            </div>
            <button
              onClick={() => navigate('/data-guru')}
              className="text-xs text-navy-500 font-semibold flex items-center gap-1 hover:underline"
            >
              Lihat <ArrowRight size={12} />
            </button>
          </div>

          {initialGuru.filter((g) => g.status === 'pending').length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-8 text-center">
              <Activity size={32} className="text-gray-300 mb-2" />
              <p className="text-sm text-gray-500">Tidak ada pendaftaran baru.</p>
              <p className="text-xs text-gray-400 mt-1">Pendaftaran baru akan muncul di sini.</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
              {initialGuru.filter((g) => g.status === 'pending').map((g) => (
                <button
                  key={g.id}
                  onClick={() => navigate('/data-guru')}
                  className="w-full text-left p-3 rounded-xl border border-gray-100 hover:border-navy-200 hover:bg-navy-50/40 transition"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-9 h-9 rounded-full bg-navy-100 text-navy-700 flex items-center justify-center font-bold text-xs shrink-0">
                        {g.nama?.[0]?.toUpperCase() ?? '?'}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-gray-800 truncate">{g.nama}</p>
                        <p className="text-xs text-gray-500 truncate">{g.jabatan} · {g.nip}</p>
                      </div>
                    </div>
                    <Badge status={g.status} />
                  </div>
                </button>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}

/* ================= Sub-komponen ================= */

function StatCard({ icon, label, value, tone, hint, onClick }) {
  const toneMap = {
    navy:    'bg-navy-50 text-navy-700 ring-navy-100',
    success: 'bg-green-50 text-green-700 ring-green-100',
    warning: 'bg-orange-50 text-orange-700 ring-orange-100',
    info:    'bg-blue-50 text-blue-700 ring-blue-100',
  };
  return (
    <div
      onClick={onClick}
      className={`bg-white rounded-2xl border border-gray-200 p-5 shadow-sm transition ${
        onClick ? 'cursor-pointer hover:shadow-md hover:-translate-y-0.5 hover:border-navy-200' : ''
      }`}
    >
      <div className="flex items-start justify-between mb-3">
        <div className={`w-11 h-11 rounded-xl ring-1 flex items-center justify-center ${toneMap[tone]}`}>
          {icon}
        </div>
        {onClick && <ArrowRight size={16} className="text-gray-400" />}
      </div>
      <p className="text-3xl font-extrabold text-gray-900 leading-tight">{value}</p>
      <p className="text-sm text-gray-700 font-medium mt-1">{label}</p>
      <p className="text-xs text-gray-400 mt-0.5">{hint}</p>
    </div>
  );
}

function QuickAction({ icon, label, hint, onClick }) {
  return (
    <button
      onClick={onClick}
      className="group flex items-center gap-3 p-3 rounded-xl border border-gray-200 hover:border-navy-300 hover:bg-navy-50/40 hover:shadow-sm transition text-left"
    >
      <div className="w-9 h-9 rounded-lg bg-navy-50 text-navy-700 ring-1 ring-navy-100 flex items-center justify-center shrink-0 group-hover:bg-navy-500 group-hover:text-white transition">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-sm font-semibold text-gray-800 truncate">{label}</p>
        <p className="text-[11px] text-gray-500 truncate">{hint}</p>
      </div>
    </button>
  );
}

function EmptyChart() {
  return (
    <div className="py-12 text-center">
      <Activity size={32} className="text-gray-300 mx-auto mb-2" />
      <p className="text-sm text-gray-500">Belum ada data presensi hari ini.</p>
      <p className="text-xs text-gray-400 mt-1">Data akan muncul setelah pegawai melakukan presensi.</p>
    </div>
  );
}

// Segmen donut sederhana: hitung sudut tiap kategori
function DonutSegments({ chart, radius, stroke }) {
  const total = chart.reduce((s, c) => s + c.value, 0);
  if (total === 0) return null;

  const C = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <>
      {chart
        .filter((c) => c.value > 0)
        .map((c) => {
          const fraction = c.value / total;
          const dash = fraction * C;
          const el = (
            <circle
              key={c.label}
              cx="60" cy="60" r={radius}
              fill="none"
              strokeWidth={stroke}
              strokeDasharray={`${dash} ${C - dash}`}
              strokeDashoffset={-offset}
              className={c.ring}
              strokeLinecap="butt"
            />
          );
          offset += dash;
          return el;
        })}
    </>
  );
}