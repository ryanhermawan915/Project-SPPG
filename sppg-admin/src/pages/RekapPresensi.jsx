
import { useEffect, useState } from 'react';
import {
  CalendarDays,
  Users,
  CheckCircle,
  Clock,
  FileText,
  Thermometer,
  XCircle,
  RefreshCw,
} from 'lucide-react';

import Card from '../components/Card';
import { Loading, EmptyState } from '../components/Loading';
import attendanceService from '../services/attendanceService';

// Mengubah tanggal menjadi format YYYY-MM-DD
const formatDate = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
};

// Mendapatkan tanggal awal dan akhir minggu (Senin-Minggu)
const getWeekRange = () => {
  const today = new Date();
  const day = today.getDay();

  const monday = new Date(today);
  monday.setDate(today.getDate() - (day === 0 ? 6 : day - 1));

  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  return {
    start_date: formatDate(monday),
    end_date: formatDate(sunday),
  };
};

// Mendapatkan bulan saat ini
const getCurrentMonth = () => {
  const today = new Date();

  return `${today.getFullYear()}-${String(
    today.getMonth() + 1
  ).padStart(2, '0')}`;
};

// Mendapatkan tanggal awal dan akhir bulan
const getMonthRange = (month) => {
  const [year, monthNumber] = month.split('-').map(Number);

  const start = new Date(year, monthNumber - 1, 1);
  const end = new Date(year, monthNumber, 0);

  return {
    start_date: formatDate(start),
    end_date: formatDate(end),
  };
};

export default function RekapPresensi() {
  const [mode, setMode] = useState('weekly');

  const [week, setWeek] = useState(getWeekRange);
  const [month, setMonth] = useState(getCurrentMonth);

  const [summary, setSummary] = useState({
    total_pegawai: 0,
    hadir: 0,
    terlambat: 0,
    izin: 0,
    sakit: 0,
    alpha: 0,
  });

  const [data, setData] = useState([]);
  const [periode, setPeriode] = useState(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Mengambil data rekap presensi dari backend
  const loadRekap = async () => {
    try {
      setLoading(true);
      setError('');

      let params;

      if (mode === 'weekly') {
        params = {
          start_date: week.start_date,
          end_date: week.end_date,
        };
      } else {
        params = getMonthRange(month);
      }

      const response = await attendanceService.recap(params);

      setSummary({
        total_pegawai: response.summary?.total_pegawai ?? 0,
        hadir: response.summary?.hadir ?? 0,
        terlambat: response.summary?.terlambat ?? 0,
        izin: response.summary?.izin ?? 0,
        sakit: response.summary?.sakit ?? 0,
        alpha: response.summary?.alpha ?? 0,
      });

      setData(response.data ?? []);
      setPeriode(response.periode ?? null);
    } catch (err) {
      console.error('Gagal mengambil rekap presensi:', err);

      setError(
        err.response?.data?.message ||
          'Gagal mengambil data rekap presensi. Silakan coba kembali.'
      );

      setData([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRekap();
  }, [mode, week.start_date, week.end_date, month]);

  // Kartu ringkasan
  const summaryCards = [
    {
      title: 'Total Pegawai',
      value: summary.total_pegawai,
      icon: Users,
      color: 'bg-blue-50 text-blue-600',
    },
    {
      title: 'Hadir',
      value: summary.hadir,
      icon: CheckCircle,
      color: 'bg-green-50 text-green-600',
    },
    {
      title: 'Terlambat',
      value: summary.terlambat,
      icon: Clock,
      color: 'bg-yellow-50 text-yellow-600',
    },
    {
      title: 'Izin',
      value: summary.izin,
      icon: FileText,
      color: 'bg-blue-50 text-blue-600',
    },
    {
      title: 'Sakit',
      value: summary.sakit,
      icon: Thermometer,
      color: 'bg-orange-50 text-orange-600',
    },
    {
      title: 'Alpha',
      value: summary.alpha,
      icon: XCircle,
      color: 'bg-red-50 text-red-600',
    },
  ];

  return (
    <div className="space-y-6 pb-8">

      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-800">
          Rekap Presensi
        </h1>

        <p className="text-sm text-gray-500 mt-1">
          Ringkasan data kehadiran pegawai berdasarkan periode.
        </p>
      </div>

      {/* Filter Periode */}
      <Card>
        <div className="flex flex-col gap-5">

          <div className="flex items-center gap-2">
            <CalendarDays size={20} className="text-blue-600" />

            <h2 className="font-semibold text-gray-800">
              Filter Periode
            </h2>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4 justify-between">

            {/* Tombol Mingguan dan Bulanan */}
            <div className="flex items-center gap-2 p-1 bg-gray-100 rounded-xl w-fit">

              <button
                type="button"
                onClick={() => setMode('weekly')}
                className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 ${
                  mode === 'weekly'
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Mingguan
              </button>

              <button
                type="button"
                onClick={() => setMode('monthly')}
                className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-all duration-200 ${
                  mode === 'monthly'
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Bulanan
              </button>

            </div>

            {/* Input Periode Mingguan */}
            {mode === 'weekly' && (
              <div className="flex flex-col sm:flex-row gap-3">

                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">
                    Tanggal Mulai
                  </label>

                  <input
                    type="date"
                    value={week.start_date}
                    onChange={(e) =>
                      setWeek({
                        ...week,
                        start_date: e.target.value,
                      })
                    }
                    className="border border-gray-300 rounded-xl px-3 py-2 text-sm text-gray-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">
                    Tanggal Akhir
                  </label>

                  <input
                    type="date"
                    value={week.end_date}
                    onChange={(e) =>
                      setWeek({
                        ...week,
                        end_date: e.target.value,
                      })
                    }
                    min={week.start_date}
                    className="border border-gray-300 rounded-xl px-3 py-2 text-sm text-gray-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

              </div>
            )}

            {/* Input Periode Bulanan */}
            {mode === 'monthly' && (
              <div>
                <label className="block text-xs font-medium text-gray-500 mb-1">
                  Pilih Bulan
                </label>

                <input
                  type="month"
                  value={month}
                  onChange={(e) => setMonth(e.target.value)}
                  className="border border-gray-300 rounded-xl px-3 py-2 text-sm text-gray-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            )}

          </div>
        </div>
      </Card>

      {/* Pesan Error */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm">{error}</p>

          <button
            type="button"
            onClick={loadRekap}
            className="flex items-center gap-2 text-sm font-semibold hover:underline"
          >
            <RefreshCw size={16} />
            Coba Lagi
          </button>
        </div>
      )}

      {/* Informasi Periode */}
      {periode && (
        <div className="text-sm text-gray-500">
          Periode:
          <span className="font-semibold text-gray-700 ml-1">
            {periode.start_date} sampai {periode.end_date}
          </span>
        </div>
      )}

      {/* Ringkasan Presensi */}
      {loading ? (
        <Card>
          <Loading />
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">

            {summaryCards.map((item, index) => {
              const Icon = item.icon;

              return (
                <Card key={index}>
                  <div className="flex items-center justify-between">

                    <div>
                      <p className="text-sm text-gray-500">
                        {item.title}
                      </p>

                      <h3 className="text-2xl font-bold text-gray-800 mt-2">
                        {item.value}
                      </h3>
                    </div>

                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${item.color}`}>
                      <Icon size={23} />
                    </div>

                  </div>
                </Card>
              );
            })}

          </div>

          {/* Tabel Rekap Presensi */}
          <Card>
            <div className="mb-5">
              <h2 className="text-lg font-bold text-gray-800">
                Data Rekap Pegawai
              </h2>

              <p className="text-sm text-gray-500 mt-1">
                Rincian jumlah presensi setiap pegawai.
              </p>
            </div>

            {data.length === 0 ? (
              <EmptyState
                title="Belum ada data presensi"
                description="Tidak ditemukan data pegawai untuk periode yang dipilih."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">

                  <thead>
                    <tr className="bg-gray-50 text-gray-600 border-b border-gray-200">
                      <th className="px-4 py-3 font-semibold">No</th>
                      <th className="px-4 py-3 font-semibold">Nama Pegawai</th>
                      <th className="px-4 py-3 font-semibold">NIP</th>
                      <th className="px-4 py-3 font-semibold">Jabatan</th>
                      <th className="px-4 py-3 font-semibold text-center">Total Presensi</th>
                      <th className="px-4 py-3 font-semibold text-center">Hadir</th>
                      <th className="px-4 py-3 font-semibold text-center">Terlambat</th>
                      <th className="px-4 py-3 font-semibold text-center">Izin</th>
                      <th className="px-4 py-3 font-semibold text-center">Sakit</th>
                      <th className="px-4 py-3 font-semibold text-center">Alpha</th>
                    </tr>
                  </thead>

                  <tbody>
                    {data.map((pegawai, index) => (
                      <tr
                        key={pegawai.id}
                        className="border-b border-gray-100 hover:bg-gray-50 transition-colors"
                      >
                        <td className="px-4 py-4 text-gray-600">
                          {index + 1}
                        </td>

                        <td className="px-4 py-4 font-semibold text-gray-800">
                          {pegawai.name}
                        </td>

                        <td className="px-4 py-4 text-gray-600">
                          {pegawai.employee_number || '-'}
                        </td>

                        <td className="px-4 py-4 text-gray-600">
                          {pegawai.position || '-'}
                        </td>

                        <td className="px-4 py-4 text-center font-semibold text-gray-800">
                          {pegawai.total_presensi ?? 0}
                        </td>

                        <td className="px-4 py-4 text-center text-green-600 font-semibold">
                          {pegawai.hadir ?? 0}
                        </td>

                        <td className="px-4 py-4 text-center text-yellow-600 font-semibold">
                          {pegawai.terlambat ?? 0}
                        </td>

                        <td className="px-4 py-4 text-center text-blue-600 font-semibold">
                          {pegawai.izin ?? 0}
                        </td>

                        <td className="px-4 py-4 text-center text-orange-600 font-semibold">
                          {pegawai.sakit ?? 0}
                        </td>

                        <td className="px-4 py-4 text-center text-red-600 font-semibold">
                          {pegawai.alpha ?? 0}
                        </td>
                      </tr>
                    ))}
                  </tbody>

                </table>
              </div>
            )}
          </Card>
        </>
      )}

    </div>
  );
}
