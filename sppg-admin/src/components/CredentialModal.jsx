
import { useState } from 'react';
import { Copy, Check, Eye, EyeOff, X } from 'lucide-react';
import Button from './Button';

export default function CredentialModal({ open, onClose, credential }) {
  const [showPwd, setShowPwd] = useState(false);
  const [copied, setCopied] = useState(null);

  if (!open || !credential) return null;

  const { name, nip, email, temporary_password } = credential;

  const copy = async (text, key) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      /* clipboard tidak tersedia */
    }
  };

  const copyAll = () => {
    const text = `Nama: ${name}\nNIP: ${nip || '-'}\nEmail: ${email}\nPassword sementara: ${temporary_password}`;
    copy(text, 'all');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="bg-white rounded-2xl w-full max-w-md p-6 space-y-4">
        <div className="flex justify-between items-start">
          <div>
            <h3 className="text-lg font-bold text-gray-900">Akun Pegawai Berhasil Dibuat</h3>
            <p className="text-xs text-gray-500 mt-1">
              Salin dan berikan kredensial ini ke pegawai. Password hanya ditampilkan sekali.
            </p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600" aria-label="Tutup">
            <X size={20} />
          </button>
        </div>

        <div className="space-y-3">
          <Field label="Nama" value={name} onCopy={() => copy(name, 'name')} copied={copied === 'name'} />

          <Field label="NIP" value={nip || '-'} onCopy={() => copy(nip || '-', 'nip')} copied={copied === 'nip'} />

          <Field label="Email" value={email} onCopy={() => copy(email, 'email')} copied={copied === 'email'} />

          <div>
            <p className="text-xs text-gray-400 mb-1">Password Sementara</p>
            <div className="flex items-center gap-2 p-3 rounded-xl bg-gray-50 border border-gray-200">
              <code className="flex-1 font-mono text-sm text-gray-900 break-all">
                {showPwd ? temporary_password : '•'.repeat(temporary_password?.length || 10)}
              </code>
              <button onClick={() => setShowPwd((v) => !v)} className="text-gray-500 hover:text-gray-700" title="Tampilkan">
                {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
              <button onClick={() => copy(temporary_password, 'pwd')} className="text-gray-500 hover:text-gray-700" title="Salin">
                {copied === 'pwd' ? <Check size={16} className="text-green-600" /> : <Copy size={16} />}
              </button>
            </div>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-orange-50 border border-orange-200 text-xs text-orange-700">
          ⚠️ Password ini tidak akan ditampilkan lagi. Pastikan sudah disalin sebelum menutup.
        </div>

        <div className="flex gap-2 justify-end">
          <Button variant="outline" onClick={copyAll}>
            {copied === 'all' ? <Check size={16} /> : <Copy size={16} />} Salin Semua
          </Button>
          <Button onClick={onClose}>Selesai</Button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, value, onCopy, copied }) {
  return (
    <div>
      <p className="text-xs text-gray-400 mb-1">{label}</p>
      <div className="flex items-center gap-2 p-3 rounded-xl bg-gray-50 border border-gray-200">
        <span className="flex-1 text-sm text-gray-900 break-all">{value}</span>
        <button onClick={onCopy} className="text-gray-500 hover:text-gray-700" title="Salin">
          {copied ? <Check size={16} className="text-green-600" /> : <Copy size={16} />}
        </button>
      </div>
    </div>
  );
}
