    import { useRef, useState } from 'react';
    import { Upload, ImageIcon, RotateCcw, Trash2, Check, AlertCircle } from 'lucide-react';

    const DIRECTIONS = [
    { key: 'depan',  label: 'Depan',  hint: 'Menghadap lurus ke kamera' },
    { key: 'kiri',   label: 'Kiri',   hint: 'Kepala menoleh ke kiri' },
    { key: 'kanan',  label: 'Kanan',  hint: 'Kepala menoleh ke kanan' },
    { key: 'atas',   label: 'Atas',   hint: 'Kepala sedikit mendongak' },
    { key: 'bawah',  label: 'Bawah',  hint: 'Kepala sedikit menunduk' },
    ];

    const MAX_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB
    const ACCEPTED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

    export default function FaceRegistration({ photos, onChange }) {
    const [error, setError] = useState(null);
    const inputRefs = useRef({});

    function triggerPick(direction) {
        inputRefs.current[direction]?.click();
    }

    function handleFile(direction, file) {
        setError(null);

        if (!file) return;

        if (!ACCEPTED_TYPES.includes(file.type)) {
        setError(`Format file ${file.name} tidak didukung. Gunakan JPG, PNG, atau WEBP.`);
        return;
        }
        if (file.size > MAX_SIZE_BYTES) {
        setError(`Ukuran file ${file.name} melebihi 2 MB.`);
        return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
        // Simpan sebagai { file, dataUrl, name }
        // dataUrl dipakai untuk preview; file dipakai untuk upload multipart nanti
        onChange({
            ...photos,
            [direction]: {
            file,
            dataUrl: e.target.result,
            name: file.name,
            size: file.size,
            },
        });
        };
        reader.onerror = () => {
        setError(`Gagal membaca file ${file.name}.`);
        };
        reader.readAsDataURL(file);
    }

    function onInputChange(direction, ev) {
        const file = ev.target.files?.[0];
        handleFile(direction, file);
        // reset input agar bisa pilih file yang sama lagi
        ev.target.value = '';
    }

    function removePhoto(direction) {
        const next = { ...photos };
        delete next[direction];
        onChange(next);
    }

    const takenCount = Object.keys(photos || {}).length;
    const allDone = takenCount === DIRECTIONS.length;

    return (
        <div className="space-y-4">
        {error && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
            <AlertCircle size={18} className="shrink-0 mt-0.5" />
            <span>{error}</span>
            </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {DIRECTIONS.map((d) => {
            const photo = photos?.[d.key];
            const hasPhoto = Boolean(photo?.dataUrl);
            return (
                <div
                key={d.key}
                className={`rounded-xl border bg-white overflow-hidden ${
                    hasPhoto ? 'border-green-300' : 'border-gray-200'
                }`}
                >
                {/* Preview / Placeholder */}
                <div className="relative aspect-[4/3] bg-gray-50 flex items-center justify-center">
                    {hasPhoto ? (
                    <img
                        src={photo.dataUrl}
                        alt={`Foto ${d.label}`}
                        className="w-full h-full object-cover"
                    />
                    ) : (
                    <div className="text-center text-gray-400 px-3">
                        <ImageIcon size={28} className="mx-auto mb-1" />
                        <p className="text-xs">Belum ada foto</p>
                    </div>
                    )}
                    {hasPhoto && (
                    <span className="absolute top-2 right-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-green-600 text-white text-[10px] font-semibold">
                        <Check size={12} /> Terisi
                    </span>
                    )}
                </div>

                {/* Info & Aksi */}
                <div className="p-3 space-y-2">
                    <div>
                    <p className="text-sm font-semibold text-gray-900">{d.label}</p>
                    <p className="text-[11px] text-gray-500 truncate">{d.hint}</p>
                    {hasPhoto && (
                        <p className="text-[11px] text-gray-400 truncate mt-1" title={photo.name}>
                        {photo.name}
                        </p>
                    )}
                    </div>

                    {/* Input file tersembunyi */}
                    <input
                    ref={(el) => (inputRefs.current[d.key] = el)}
                    type="file"
                    accept="image/jpeg,image/jpg,image/png,image/webp"
                    onChange={(e) => onInputChange(d.key, e)}
                    className="hidden"
                    />

                    <div className="flex items-center gap-2">
                    {hasPhoto ? (
                        <>
                        <button
                            type="button"
                            onClick={() => triggerPick(d.key)}
                            className="flex-1 h-8 px-3 rounded-lg text-xs font-semibold bg-navy-500 text-white hover:bg-navy-600 flex items-center justify-center gap-1"
                        >
                            <RotateCcw size={13} /> Ganti
                        </button>
                        <button
                            type="button"
                            onClick={() => removePhoto(d.key)}
                            className="h-8 w-8 rounded-lg bg-red-50 text-red-700 hover:bg-red-100 flex items-center justify-center"
                            title="Hapus foto"
                        >
                            <Trash2 size={14} />
                        </button>
                        </>
                    ) : (
                        <button
                        type="button"
                        onClick={() => triggerPick(d.key)}
                        className="w-full h-8 px-3 rounded-lg text-xs font-semibold bg-gray-100 text-gray-700 hover:bg-gray-200 flex items-center justify-center gap-1"
                        >
                        <Upload size={13} /> Pilih Foto
                        </button>
                    )}
                    </div>
                </div>
                </div>
            );
            })}
        </div>

        {/* Progress */}
        <div className="flex items-center justify-between text-sm">
            <p className="text-gray-600">
            Foto terpilih: <strong>{takenCount}</strong> / {DIRECTIONS.length}
            </p>
            {allDone && (
            <p className="text-green-700 flex items-center gap-1 font-semibold">
                <Check size={16} /> Semua foto lengkap
            </p>
            )}
        </div>

        <p className="text-[11px] text-gray-400">
            Format yang didukung: JPG, PNG, WEBP. Ukuran maksimal 2 MB per foto.
            Hasil foto akan diunggah ke server saat tombol Simpan ditekan.
        </p>
        </div>
    );
    }