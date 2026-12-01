// src/components/Badge.jsx
const colorMap = {
  hadir:     'bg-green-100 text-green-700',
  disetujui: 'bg-green-100 text-green-700',
  aktif:     'bg-green-100 text-green-700',
  terlambat: 'bg-orange-100 text-orange-700',
  menunggu:  'bg-orange-100 text-orange-700',
  pending:   'bg-orange-100 text-orange-700',
  izin:      'bg-blue-100 text-blue-700',
  sakit:     'bg-blue-100 text-blue-700',
  alpha:     'bg-red-100 text-red-700',
  ditolak:   'bg-red-100 text-red-700',
  nonaktif:  'bg-red-100 text-red-700',

  // ---- alias English (response API) ----
  present:   'bg-green-100 text-green-700',
  approved:  'bg-green-100 text-green-700',
  active:    'bg-green-100 text-green-700',
  late:      'bg-orange-100 text-orange-700',
  waiting:   'bg-orange-100 text-orange-700',
  permission:'bg-blue-100 text-blue-700',
  sick:      'bg-blue-100 text-blue-700',
  absent:    'bg-red-100 text-red-700',
  rejected:  'bg-red-100 text-red-700',
  inactive:  'bg-red-100 text-red-700',
};

export default function Badge({ status }) {
  const key = String(status ?? '').toLowerCase();
  return (
    <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-semibold ${colorMap[key] || 'bg-gray-100 text-gray-700'}`}>
      {status}
    </span>
  );
}