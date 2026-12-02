// src/pages/KotakMasuk.jsx
import { useEffect, useMemo, useState } from 'react';
import { FileText, CheckCircle2, XCircle, Inbox } from 'lucide-react';
import Card from '../components/Card';
import Badge from '../components/Badge';
import Button from '../components/Button';
import Modal from '../components/Modal';
import DownloadButton from '../components/ui/DownloadButton';
import leaveRequestService from '../services/leaveRequestService';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1';

/* ---------- Normalizer: dukung field Indonesia & English ---------- */
const pick = (o, ...keys) => {
  for (const k of keys) if (o?.[k] != null) return o[k];
  return undefined;
};

const normStatus = (s) => {
  const v = String(s ?? '').toLowerCase();
  if (v === 'pending' || v === 'menunggu') return 'Menunggu';
  if (v === 'approved' || v === 'disetujui') return 'Disetujui';
  if (v === 'rejected' || v === 'ditolak') return 'Ditolak';
  return s ?? '-';
};

const normJenis = (j) => {
  const v = String(j ?? '').toLowerCase();
  if (v === 'izin' || v === 'permission' || v === 'leave') return 'Izin';
  if (v === 'sakit' || v === 'sick') return 'Sakit';
  return j ?? '-';
};

const normalizeLeave = (l) => ({
  id: pick(l, 'id', 'leave_request_id'),
  nama: l?.employee?.name ?? pick(l, 'nama', 'employee_name', 'name') ?? '-',
  nip: l?.employee?.nip ?? pick(l, 'nip', 'employee_number', 'nik') ?? '-',
  jenis: normJenis(pick(l, 'jenis', 'request_type', 'leave_type', 'type')),
  tanggalMulai: pick(l, 'tanggalMulai', 'start_date', 'startDate') ?? '-',
  tanggalSelesai: pick(l, 'tanggalSelesai', 'end_date', 'endDate') ?? '-',
  tanggalPengajuan: pick(l, 'tanggalPengajuan', 'request_date', 'created_at') ?? '-',
  alasan: pick(l, 'alasan', 'reason', 'description') ?? '-',
  status: normStatus(pick(l, 'status', 'approval_status')),
  catatanAdmin: pick(l, 'catatanAdmin', 'review_notes', 'admin_note', 'note') ?? '',
  // Lampiran privat: diunduh lewat endpoint API (butuh token), bukan folder storage publik
  lampiran: l?.has_attachment
    ? `${API_BASE}/admin/leave-requests/${l.id}/attachment`
    : pick(l, 'lampiran', 'attachment_url', 'attachment') ?? null,
  _raw: l,
});

const normalizeList = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.items)) return data.items;
  if (Array.isArray(data?.data)) return data.data;
  return [];
};

export default function KotakMasuk() {
  const [pengajuan, setPengajuan] = useState([]);
  const [tab, setTab] = useState('Menunggu');
  const [detail, setDetail] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [catatan, setCatatan] = useState('');
  const [toast, setToast] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [processing, setProcessing] = useState(false);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 2800);
  };

  const fetchList = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await leaveRequestService.list();
      setPengajuan(normalizeList(data).map(normalizeLeave));
    } catch (e) {
      setError(e?.response?.data?.message || e?.message || 'Gagal memuat pengajuan.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchList(); }, []);

  const list = useMemo(
    () => tab === 'Menunggu' ? pengajuan.filter((p) => p.status === 'Menunggu') : pengajuan,
    [pengajuan, tab]
  );

  const bukaDetail = (item) => {
    setDetail(item);
    setCatatan(item.catatanAdmin || '');
  };

  const proses = (type) => {
    if (!detail) return;
    setConfirm({ type, data: detail });
  };

  const konfirmasi = async () => {
    if (!confirm) return;
    // Backend mewajibkan catatan saat menolak pengajuan
    if (confirm.type === 'reject' && !catatan.trim()) {
      showToast('Catatan wajib diisi saat menolak pengajuan.', 'error');
      setConfirm(null);
      return;
    }
    setProcessing(true);
    try {
      const payload = { review_notes: catatan.trim() || null };
      if (confirm.type === 'approve') {
        await leaveRequestService.approve(confirm.data.id, payload);
      } else {
        await leaveRequestService.reject(confirm.data.id, payload);
      }
      const newStatus = confirm.type === 'approve' ? 'Disetujui' : 'Ditolak';
      showToast(`Pengajuan ${confirm.data.nama} berhasil ${newStatus.toLowerCase()}.`);
      setConfirm(null);
      setDetail(null);
      setCatatan('');
      await fetchList(); // refresh dari server
    } catch (e) {
      showToast(e?.response?.data?.message || 'Gagal memproses pengajuan.', 'error');
    } finally {
      setProcessing(false);
    }
  };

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
          onClick={fetchList}
          className="mt-3 px-4 py-2 bg-red-600 text-white rounded-lg text-sm hover:bg-red-700"
        >
          Coba Lagi
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Tab */}
      <div className="flex gap-2">
        {[
          { key: 'Menunggu', label: 'Menunggu' },
          { key: 'Semua', label: 'Semua' },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`h-10 px-4 rounded-lg text-sm font-semibold transition ${
              tab === t.key ? 'bg-navy-500 text-white' : 'bg-white border border-gray-300 text-gray-600 hover:bg-gray-50'
            }`}
          >
            {t.label}
            {t.key === 'Menunggu' && (
              <span className="ml-1.5 text-xs opacity-80">
                ({pengajuan.filter((p) => p.status === 'Menunggu').length})
              </span>
            )}
          </button>
        ))}
      </div>

      {toast && (
        <div className={`p-3 rounded-xl border text-sm flex items-center gap-2 ${
          toast.type === 'success'
            ? 'bg-green-50 border-green-200 text-green-700'
            : 'bg-red-50 border-red-200 text-red-700'
        }`}>
          {toast.type === 'success' ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
          {toast.msg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* List */}
        <Card className="lg:col-span-2 !p-0 overflow-hidden">
          <div className="divide-y divide-gray-100 max-h-[70vh] overflow-y-auto">
            {list.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <Inbox size={32} className="mx-auto mb-2 text-gray-300" />
                <p className="text-sm">Tidak ada pengajuan.</p>
              </div>
            ) : (
              list.map((p) => (
                <button
                  key={p.id}
                  onClick={() => bukaDetail(p)}
                  className={`w-full text-left p-4 hover:bg-navy-50/40 transition ${
                    detail?.id === p.id ? 'bg-navy-50 border-l-[3px] border-navy-500' : ''
                  }`}
                >
                  <div className="flex justify-between items-start gap-2 mb-1">
                    <p className="font-semibold text-sm text-gray-900 truncate">{p.nama}</p>
                    <Badge status={p.status} />
                  </div>
                  <p className="text-xs text-gray-500 mb-1.5">{p.nip}</p>
                  <div className="flex items-center gap-2">
                    <Badge status={p.jenis} />
                    <span className="text-xs text-gray-500 truncate">{p.tanggalMulai} — {p.tanggalSelesai}</span>
                  </div>
                  <p className="text-xs text-gray-600 line-clamp-2 mt-2">{p.alasan}</p>
                </button>
              ))
            )}
          </div>
        </Card>

        {/* Detail */}
        <Card className="lg:col-span-3">
          {!detail ? (
            <div className="text-center py-16 text-gray-500">
              <FileText size={40} className="mx-auto mb-3 text-gray-300" />
              <p className="text-sm">Pilih pengajuan dari daftar untuk melihat detail.</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-lg font-bold text-gray-900">Detail Pengajuan</h3>
                  <p className="text-sm text-gray-500">{detail.nama} · {detail.nip}</p>
                </div>
                <Badge status={detail.status} />
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm">
                <Info label="Jenis" value={detail.jenis} />
                <Info label="Tanggal Pengajuan" value={detail.tanggalPengajuan} />
                <Info label="Mulai" value={detail.tanggalMulai} />
                <Info label="Selesai" value={detail.tanggalSelesai} />
              </div>

              <div>
                <p className="text-xs text-gray-400 mb-1">Alasan</p>
                <p className="text-sm text-gray-800 bg-gray-50 p-3 rounded-xl">{detail.alasan}</p>
              </div>

              {/* Lampiran */}
              <div>
                <p className="text-xs text-gray-400 mb-1">Lampiran</p>
                {detail.lampiran ? (
                  <div className="flex items-center gap-2 p-3 rounded-xl border border-gray-200 bg-white">
                    <FileText size={18} className="text-navy-500 shrink-0" />
                    <span className="text-sm text-gray-700 flex-1 truncate" title={detail.lampiran}>
                      {String(detail.lampiran).split('/').pop()}
                    </span>
                    <DownloadButton
                      lampiran={detail.lampiran}
                      label="Unduh"
                      onError={(msg) => showToast(msg, 'error')}
                    />
                  </div>
                ) : (
                  <p className="text-sm text-gray-500">Tidak ada lampiran.</p>
                )}
              </div>

              {detail.status === 'Menunggu' ? (
                <>
                  <div>
                    <label className="text-xs text-gray-400 mb-1 block">Catatan Admin (opsional)</label>
                    <textarea
                      value={catatan}
                      onChange={(e) => setCatatan(e.target.value)}
                      rows={2}
                      placeholder="Tambahkan catatan keputusan…"
                      className="w-full p-3 rounded-xl border border-gray-300 text-sm outline-none focus:border-navy-500 resize-none"
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button variant="danger" onClick={() => proses('reject')} loading={processing && confirm?.type === 'reject'}>
                      <XCircle size={16} /> Tolak
                    </Button>
                    <Button variant="success" onClick={() => proses('approve')} loading={processing && confirm?.type === 'approve'}>
                      <CheckCircle2 size={16} /> Setujui
                    </Button>
                  </div>
                </>
              ) : (
                <div>
                  <p className="text-xs text-gray-400 mb-1">Catatan Admin</p>
                  <p className="text-sm text-gray-700 bg-gray-50 p-3 rounded-xl">
                    {detail.catatanAdmin || '-'}
                  </p>
                </div>
              )}
            </div>
          )}
        </Card>
      </div>

      <Modal
        open={!!confirm}
        title={confirm?.type === 'approve' ? 'Setujui pengajuan?' : 'Tolak pengajuan?'}
        message={
          confirm?.type === 'approve'
            ? `Pengajuan ${confirm?.data?.jenis} dari ${confirm?.data?.nama} akan disetujui.`
            : `Pengajuan ${confirm?.data?.jenis} dari ${confirm?.data?.nama} akan ditolak.`
        }
        variant={confirm?.type === 'approve' ? 'success' : 'danger'}
        confirmText="Ya, lanjutkan"
        onCancel={() => setConfirm(null)}
        onConfirm={konfirmasi}
      />
    </div>
  );
}

function Info({ label, value }) {
  return (
    <div>
      <p className="text-xs text-gray-400">{label}</p>
      <p className="font-medium text-gray-800">{value}</p>
    </div>
  );
}