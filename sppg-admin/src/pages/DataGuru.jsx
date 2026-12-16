
import { useMemo, useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

import {
  Search,
  Plus,
  Pencil,
  CheckCircle2,
  PowerOff,
  Power,
  Trash2,
} from 'lucide-react';

import Card from '../components/Card';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Modal from '../components/Modal';
import { employeeService } from '../services/employeeService';

export default function DataGuru() {
  const [guru, setGuru] = useState([]);

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [search, setSearch] = useState('');
  const [toast, setToast] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [processing, setProcessing] = useState(false);

  // Mengubah bentuk data API menjadi bentuk tabel
  const normalize = (e) => ({
    id: e.id,
    nama: e.name ?? '',
    nip: e.employee_number ?? '-',
    jabatan: e.position ?? '-',
    email: e.email ?? '',
    status:
      e.account_status === 'active'
        ? 'aktif'
        : 'nonaktif',
  });

  // Mengambil data pegawai dari API
  useEffect(() => {
    employeeService.list()
      .then((data) => {
        const list = Array.isArray(data)
          ? data
          : data?.items ?? [];

        setGuru(list.map(normalize));
      })
      .catch((err) => {
        console.error('Gagal mengambil data pegawai:', err);

        setToast(
          err.response?.data?.message ||
          'Gagal mengambil data pegawai.'
        );
      });
  }, []);

  // Filter status
  const statusFromUrl = searchParams.get('status');

  const VALID_FILTERS = [
    'semua',
    'aktif',
    'nonaktif',
  ];

  const initialFilter = VALID_FILTERS.includes(statusFromUrl)
    ? statusFromUrl
    : 'semua';

  const [filter, setFilter] = useState(initialFilter);

  useEffect(() => {
    if (VALID_FILTERS.includes(statusFromUrl)) {
      setFilter(statusFromUrl);
    }
  }, [statusFromUrl]);

  // Pencarian dan filter
  const filtered = useMemo(() => {
    const q = search.toLowerCase();

    return guru.filter((g) => {
      const matchSearch =
        g.nama.toLowerCase().includes(q) ||
        String(g.nip).toLowerCase().includes(q) ||
        g.email.toLowerCase().includes(q);

      const matchFilter =
        filter === 'semua' || g.status === filter;

      return matchSearch && matchFilter;
    });
  }, [guru, search, filter]);

  // Membuka modal konfirmasi
  const askConfirm = (type, data) => {
    setConfirm({ type, data });
  };

  // Menutup modal
  const closeConfirm = () => {
    if (processing) return;
    setConfirm(null);
  };

  // Menampilkan notifikasi
  const showToast = (message, success = true) => {
    setToast({
      message,
      success,
    });

    setTimeout(() => {
      setToast(null);
    }, 2500);
  };

  // Proses konfirmasi aktif/nonaktif/hapus
  const handleConfirm = async () => {
    if (!confirm || processing) return;

    const { type, data } = confirm;

    setProcessing(true);

    try {
      // AKTIFKAN / NONAKTIFKAN
      if (type === 'toggle') {
        if (data.status === 'aktif') {
          await employeeService.deactivate(data.id);
        } else {
          await employeeService.activate(data.id);
        }

        const next =
          data.status === 'aktif'
            ? 'nonaktif'
            : 'aktif';

        setGuru((prev) =>
          prev.map((g) =>
            g.id === data.id
              ? { ...g, status: next }
              : g
          )
        );

        showToast(
          `${data.nama} berhasil diubah menjadi ${next}.`
        );
      }

      // HAPUS DATA PEGAWAI
      else if (type === 'delete') {
        await employeeService.remove(data.id);

        // Hapus data dari tabel tanpa reload halaman
        setGuru((prev) =>
          prev.filter((g) => g.id !== data.id)
        );

        showToast(
          `Data ${data.nama} berhasil dihapus.`
        );
      }

      setConfirm(null);

    } catch (err) {
      console.error('Gagal memproses data pegawai:', err);

      const message =
        err.response?.data?.message ||
        'Terjadi kesalahan. Silakan coba kembali.';

      showToast(message, false);

      setConfirm(null);

    } finally {
      setProcessing(false);
    }
  };

  // Judul modal
  const confirmTitle =
    confirm?.type === 'delete'
      ? 'Hapus data pegawai?'
      : confirm?.data?.status === 'aktif'
        ? 'Nonaktifkan akun?'
        : 'Aktifkan akun?';

  // Pesan modal
  const confirmMessage =
    confirm?.type === 'delete'
      ? `Apakah kamu yakin ingin menghapus data ${confirm?.data?.nama}? Tindakan ini tidak dapat dibatalkan.`
      : `Akun ${confirm?.data?.nama} akan ${
          confirm?.data?.status === 'aktif'
            ? 'dinonaktifkan'
            : 'diaktifkan'
        }.`;

  return (
    <div className="space-y-4">

      {/* TOOLBAR */}
      <Card className="!p-4">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">

          {/* PENCARIAN */}
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />

            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama, NIP, atau email..."
              className="w-full h-10 pl-10 pr-3 rounded-lg border border-gray-300 bg-white text-sm outline-none focus:border-navy-500 focus:ring-2 focus:ring-navy-100"
            />
          </div>

          <div className="flex items-center gap-2 flex-wrap">

            {/* FILTER */}
            {['semua', 'aktif', 'nonaktif'].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`h-10 px-4 rounded-lg text-sm font-medium capitalize transition ${
                  filter === f
                    ? 'bg-navy-500 text-white'
                    : 'bg-white border border-gray-300 text-gray-600 hover:bg-gray-50'
                }`}
              >
                {f === 'semua' ? 'Semua' : f}
              </button>
            ))}

            {/* TAMBAH PEGAWAI */}
            <Button
              className="!w-auto !h-10"
              onClick={() => navigate('/tambah-guru')}
            >
              <Plus size={16} />
              Tambah
            </Button>

          </div>
        </div>
      </Card>

      {/* TOAST */}
      {toast && (
        <div
          className={`p-3 rounded-xl border text-sm flex items-center gap-2 ${
            toast.success
              ? 'bg-green-50 border-green-200 text-green-700'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          <CheckCircle2 size={18} />
          {toast.message}
        </div>
      )}

      {/* TABEL DATA PEGAWAI */}
      <Card className="!p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table-base">

            <thead>
              <tr>
                <th>Nama</th>
                <th>NIP</th>
                <th>Jabatan</th>
                <th>Email</th>
                <th>Status</th>
                <th className="text-right">Aksi</th>
              </tr>
            </thead>

            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="text-center py-10 text-gray-500"
                  >
                    Tidak ada pegawai yang cocok.
                  </td>
                </tr>
              ) : (
                filtered.map((g) => (
                  <tr key={g.id}>

                    {/* NAMA */}
                    <td>
                      <div className="flex items-center gap-2">

                        <div className="w-8 h-8 rounded-full bg-navy-100 text-navy-700 flex items-center justify-center font-bold text-xs shrink-0">
                          {(g.nama || '?')[0]}
                        </div>

                        <span className="font-semibold text-gray-900">
                          {g.nama}
                        </span>

                      </div>
                    </td>

                    {/* NIP */}
                    <td className="text-gray-600">
                      {g.nip}
                    </td>

                    {/* JABATAN */}
                    <td className="text-gray-600">
                      {g.jabatan}
                    </td>

                    {/* EMAIL */}
                    <td className="text-gray-600">
                      {g.email}
                    </td>

                    {/* STATUS */}
                    <td>
                      <Badge status={g.status} />
                    </td>

                    {/* AKSI */}
                    <td>
                      <div className="flex items-center justify-end gap-2">

                        {/* EDIT */}
                        <button
                          onClick={() =>
                            navigate(`/edit-guru/${g.id}`)
                          }
                          className="h-8 px-3 rounded-lg border border-gray-300 text-gray-700 text-xs font-semibold hover:bg-gray-50 flex items-center gap-1"
                        >
                          <Pencil size={14} />
                          Edit
                        </button>

                        {/* AKTIF / NONAKTIF */}
                        <button
                          onClick={() =>
                            askConfirm('toggle', g)
                          }
                          className={`h-8 px-3 rounded-lg text-xs font-semibold flex items-center gap-1 ${
                            g.status === 'aktif'
                              ? 'bg-red-50 text-red-700 hover:bg-red-100'
                              : 'bg-green-50 text-green-700 hover:bg-green-100'
                          }`}
                        >
                          {g.status === 'aktif' ? (
                            <>
                              <PowerOff size={14} />
                              Nonaktifkan
                            </>
                          ) : (
                            <>
                              <Power size={14} />
                              Aktifkan
                            </>
                          )}
                        </button>

                        {/* HAPUS */}
                        <button
                          onClick={() =>
                            askConfirm('delete', g)
                          }
                          className="h-8 px-3 rounded-lg bg-red-50 text-red-700 text-xs font-semibold hover:bg-red-100 flex items-center gap-1"
                        >
                          <Trash2 size={14} />
                          Hapus
                        </button>

                      </div>
                    </td>

                  </tr>
                ))
              )}
            </tbody>

          </table>
        </div>
      </Card>

      {/* MODAL KONFIRMASI */}
      <Modal
        open={!!confirm}
        title={confirmTitle}
        message={confirmMessage}
        variant="danger"
        confirmText={
          processing
            ? 'Memproses...'
            : confirm?.type === 'delete'
              ? 'Ya, Hapus'
              : 'Ya, lanjutkan'
        }
        onCancel={closeConfirm}
        onConfirm={handleConfirm}
      />

    </div>
  );
}
