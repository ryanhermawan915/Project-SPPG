// src/pages/Dashboard.jsx
import { useNavigate } from 'react-router-dom';
import { useEffect, useMemo, useState } from 'react';
import {
  Users, UserCheck, Clock, Mail, TrendingUp, ArrowRight,
  Activity,
} from 'lucide-react';
import Card from '../components/Card';
import Badge from '../components/Badge';
import api from '../services/api';
import dashboardService from '../services/dashboardService';

// Pengajuan izin dari API: { id, employee: { name }, request_type, start_date, ... }
const normLeave = (l) => {
  const jenis = String(l?.request_type ?? '').toLowerCase();
  return {
    id: l?.id,
    nama: l?.employee?.name ?? '-',
    jenis: jenis === 'sick' || jenis === 'sakit' ? 'Sakit' : 'Izin',
    tanggal: l?.start_date ?? '',
  };
};

export default function Dashboard() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [summary, setSummary] = useState(null);        // data dari /admin/dashboard
  const [totalPegawai, setTotalPegawai] = useState(0); // dari pagination /admin/employees
  const [pendingLeaves, setPendingLeaves] = useState([]);
  const [pendingTotal, setPendingTotal] = useState(0);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      setLoading(true);
      setError(null);
      try {
        const [dashRes, empRes, leaveRes] = await Promise.allSettled([
          dashboardService.get(),
          api.get('/admin/employees'),
          api.get('/admin/leave-requests', { params: { status: 'pending' } }),
        ]);

        // Ringkasan dashboard wajib berhasil; dua lainnya opsional
        if (dashRes.status !== 'fulfilled') throw dashRes.reason;
        if (cancelled) return;

        setSummary(dashRes.value);

        if (empRes.status === 'fulfilled') {
          setTotalPegawai(empRes.value.data?.pagination?.total ?? 0);
        }
        if (leaveRes.status === 'fulfilled') {
          const paged = leaveRes.value.data?.data; // paginator Laravel
          setPendingLeaves(normalizeList(paged).map(normLeave));
          setPendingTotal(paged?.total ?? 0);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err?.response?.data?.message || err?.message || 'Gagal memuat dashboard.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => { cancelled = true; };
  }, []);

  // ================== PRESENSI HARI INI ==================
  const presensi = useMemo(() => {
    const a = summary?.attendance ?? {};
    const hadir = a.present ?? 0;
    const terlambat = a.late ?? 0;
    const izin = a.permission ?? 0;
    const sakit = a.sick ?? 0;
    const alpha = a.absent ?? 0;
    return {
      hadir, terlambat, izin, sakit, alpha,
      total: hadir + terlambat + izin + sakit + alpha,
    };
  }, [summary]);

  const chart = useMemo(() => {
    const { hadir, terlambat, izin, sakit, alpha, total } = presensi;
    const pct = (n) => (total === 0 ? 0 : Math.round((n / total) * 100));
    return [
      { label: 'Hadir',     value: hadir,     pct: pct(hadir),     color: 'bg-success',  ring: 'stroke-success' },
      { label: 'Terlambat', value: terlambat, pct: pct(terlambat), color: 'bg-warning',  ring: 'stroke-warning' },
      { label: 'Izin',      value: izin,      pct: pct(izin),      color: 'bg-info',     ring: 'stroke-info' },
      { label: 'Sakit',     value: sakit,     pct: pct(sakit),     color: 'bg-info',     ring: 'stroke-info' },
      { label: 'Alpha',     value: alpha,     pct: pct(alpha),     color: 'bg-danger',   ring: 'stroke-danger' },
    ];
  }, [presensi]);

  const apiRate = summary?.attendance?.attendance_percentage;
  const kehadiranRate =
    apiRate != null
      ? Math.round(Number(apiRate))
      : presensi.total
        ? Math.round((presensi.hadir / presensi.total) * 100)
        : 0;

  const bukanHariKerja = summary?.attendance?.is_working_day === false;

  /* ---------- Loading / Error ---------- */
  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="w-8 h-8 border-4 border-navy-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }
  if (error) {
    return (
      <div className="p-6 bg-red-50 border border-red-200 rounded-2xl text-center">
        <p className="text-red-700 font-medium">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-3 px-4 py-2 bg-red-600 text-white rounded-lg text-sm hover:bg-red-700"
        >
          Coba Lagi
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* ================= 4 STAT CARD ================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <StatCard icon={<Users size={20} />} label="Total Pegawai" value={totalPegawai} tone="navy" hint="Guru & karyawan terdaftar" onClick={() => navigate('/data-guru')} />
        <StatCard icon={<UserCheck size={20} />} label="Akun Aktif" value={summary?.employees?.total_active ?? 0} tone="success" hint="Dapat login ke aplikasi" onClick={() => navigate('/data-guru?status=aktif')} />
        <StatCard icon={<Clock size={20} />} label="Belum Presensi" value={summary?.attendance?.not_recorded ?? 0} tone="warning" hint="Belum tercatat hari ini" onClick={() => navigate('/verifikasi')} />
        <StatCard icon={<Mail size={20} />} label="Pengajuan Izin" value={pendingTotal} tone="info" hint="Perlu diproses admin" onClick={() => navigate('/kotak-masuk')} />
      </div>

      {/* ================= 2 KOLOM: CHART + PENGAJUAN ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h3 className="font-bold text-gray-900 text-lg">Rekap Presensi Hari Ini</h3>
              <p className="text-xs text-gray-500">
                Total {presensi.total} catatan
                {bukanHariKerja ? ' · Hari ini bukan hari kerja' : ''}
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs text-gray-500">
              <TrendingUp size={16} className="text-navy-500" />
              <span>Kehadiran {kehadiranRate}%</span>
            </div>
          </div>

          {presensi.total === 0 ? (
            <EmptyChart />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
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

          {presensi.total > 0 && (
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

        <Card className="flex flex-col">
          <div className="flex justify-between items-center mb-4">
            <div>
              <h3 className="font-bold text-gray-900">Pengajuan Izin Terbaru</h3>
              <p className="text-xs text-gray-500">{pendingTotal} menunggu diproses</p>
            </div>
            <button onClick={() => navigate('/kotak-masuk')} className="text-xs text-navy-500 font-semibold flex items-center gap-1 hover:underline">
              Lihat <ArrowRight size={12} />
            </button>
          </div>

          {pendingLeaves.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-8 text-center">
              <Activity size={32} className="text-gray-300 mb-2" />
              <p className="text-sm text-gray-500">Tidak ada pengajuan baru.</p>
              <p className="text-xs text-gray-400 mt-1">Pengajuan izin dan sakit akan muncul di sini.</p>
            </div>
          ) : (
            <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
              {pendingLeaves.slice(0, 5).map((p) => (
                <button
                  key={p.id}
                  onClick={() => navigate('/kotak-masuk')}
                  className="w-full text-left p-3 rounded-xl border border-gray-100 hover:border-navy-200 hover:bg-navy-50/40 transition"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div className="w-9 h-9 rounded-full bg-navy-100 text-navy-700 flex items-center justify-center font-bold text-xs shrink-0">
                        {p.nama?.[0]?.toUpperCase() ?? '?'}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-gray-800 truncate">{p.nama}</p>
                        <p className="text-xs text-gray-500 truncate">{p.jenis} · {p.tanggal}</p>
                      </div>
                    </div>
                    <Badge status="Menunggu" />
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

function normalizeList(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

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

function EmptyChart() {
  return (
    <div className="py-12 text-center">
      <Activity size={32} className="text-gray-300 mx-auto mb-2" />
      <p className="text-sm text-gray-500">Belum ada data presensi hari ini.</p>
      <p className="text-xs text-gray-400 mt-1">Data akan muncul setelah pegawai melakukan presensi.</p>
    </div>
  );
}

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