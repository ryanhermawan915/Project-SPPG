import { useState } from 'react';
import { Save, Lock } from 'lucide-react';
import Card from '../components/Card';
import Button from '../components/Button';
import Input from '../components/Input';
import { useAuth } from '../context/AuthContext';

export default function GantiPassword() {
  const { changePassword } = useAuth();
  const [form, setForm] = useState({ current_password: '', new_password: '', confirm: '' });
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  const setField = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    if (form.new_password.length < 8) return setToast({ type: 'error', msg: 'Password baru minimal 8 karakter.' });
    if (form.new_password !== form.confirm) return setToast({ type: 'error', msg: 'Konfirmasi password tidak cocok.' });

    setSaving(true);
    try {
      await changePassword({
        current_password: form.current_password,
        new_password: form.new_password,
        new_password_confirmation: form.confirm,
      });
      setToast({ type: 'success', msg: 'Password berhasil diubah.' });
      setForm({ current_password: '', new_password: '', confirm: '' });
    } catch (err) {
      const msg = err?.response?.data?.message || err.message || 'Gagal mengubah password.';
      setToast({ type: 'error', msg });
    } finally {
      setSaving(false);
      setTimeout(() => setToast(null), 3000);
    }
  };

  return (
    <div className="space-y-4 max-w-lg">
      <div>
        <h2 className="text-xl font-bold flex items-center gap-2"><Lock size={18} /> Ganti Password</h2>
        <p className="text-sm text-gray-500">Gunakan password yang kuat & unik.</p>
      </div>

      {toast && (
        <div className={`p-3 rounded-xl border text-sm ${
          toast.type === 'success'
            ? 'bg-green-50 border-green-200 text-green-700'
            : 'bg-red-50 border-red-200 text-red-700'
        }`}>{toast.msg}</div>
      )}

      <Card>
        <form onSubmit={submit} className="space-y-4">
          <Input
            label="Password Saat Ini" type="password"
            value={form.current_password}
            onChange={(e) => setField('current_password', e.target.value)}
            required
          />
          <Input
            label="Password Baru" type="password"
            value={form.new_password}
            onChange={(e) => setField('new_password', e.target.value)}
            required
          />
          <Input
            label="Konfirmasi Password Baru" type="password"
            value={form.confirm}
            onChange={(e) => setField('confirm', e.target.value)}
            required
          />
          <div className="flex justify-end">
            <Button type="submit" loading={saving}>
              <Save size={16} /> {saving ? 'Menyimpan…' : 'Simpan Password'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}