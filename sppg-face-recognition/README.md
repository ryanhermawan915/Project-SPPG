# Face Recognition dan Liveness Detection SPPG

Proyek ini berisi prototipe pengenalan wajah dan deteksi liveness berbasis kamera. Sistem utama mendeteksi wajah, menyelaraskan posisi wajah, mengubahnya menjadi embedding, lalu menggabungkan pemeriksaan liveness sebelum mendaftarkan atau memverifikasi identitas.

> **Catatan:** proyek ini masih berupa prototipe/alat evaluasi. Nilai threshold, akurasi, keamanan terhadap spoofing, dan kinerja pada perangkat lain perlu diuji dengan dataset dan kondisi penggunaan yang sesuai sebelum dipakai untuk keputusan operasional.

## Daftar Isi

- [Fitur dan alur sistem](#fitur-dan-alur-sistem)
- [Struktur proyek](#struktur-proyek)
- [Persyaratan dan instalasi](#persyaratan-dan-instalasi)
- [Menjalankan program](#menjalankan-program)
- [Kontrol aplikasi utama](#kontrol-aplikasi-utama)
- [Dataset dan training MiniFASNet](#dataset-dan-training-minifasnet)
- [File hasil evaluasi](#file-hasil-evaluasi)
- [Catatan teknis](#catatan-teknis)

## Fitur dan alur sistem

Komponen utama sistem:

1. **RetinaFace** mencari wajah serta lima landmark wajah.
2. **Face alignment** menggunakan landmark mata, hidung, dan mulut untuk menghasilkan crop wajah berukuran `112 x 112`.
3. **MobileFaceNet** (format ONNX) menghasilkan embedding wajah. Input diubah dari BGR ke RGB, dinormalisasi dengan `(piksel - 127.5) / 128.0`, lalu embedding dinormalisasi L2.
4. **MiniFASNet** memprediksi kelas liveness dari crop wajah. Dua model yang tersedia menghasilkan prediksi yang dijumlahkan; label kelas `1` diperlakukan sebagai `REAL`, sedangkan label lain sebagai `FAKE`.
5. **Verifikasi identitas** membandingkan embedding referensi dan embedding saat ini dengan cosine similarity. Pada aplikasi utama, kecocokan ditentukan jika similarity mencapai `MATCH_THRESHOLD` (saat ini `0.80`, masih diberi catatan sebagai threshold sementara di kode).

Dalam aplikasi utama, pendaftaran dan verifikasi hanya diterima ketika status liveness adalah `REAL`. Aplikasi memakai wajah pertama yang dikembalikan oleh RetinaFace. Embedding referensi disimpan sementara di memori dan tidak disimpan sebagai basis data.

## Struktur proyek

### Skrip di root

| File | Kegunaan |
|---|---|
| `main.py` | Pratinjau webcam sederhana. Membuka kamera indeks `0`, membalik tampilan secara horizontal, dan menutup dengan `Q`. Ini bukan entry point sistem pengenalan wajah lengkap. |
| `retinaface_camera.py` | Demo deteksi wajah menggunakan RetinaFace. Menampilkan bounding box, confidence, dan titik landmark pada video. |
| `face_alignment.py` | Demo alignment wajah. Memetakan lima landmark RetinaFace ke template standar dan menampilkan crop `112 x 112`. |
| `mobilefacenet.py` | Demo ekstraksi embedding dengan model ONNX. Melakukan deteksi, alignment, preprocessing, inferensi, dan mencetak beberapa nilai embedding. |
| `face_matching.py` | Demo pendaftaran embedding dan perbandingan cosine similarity tanpa pemeriksaan liveness. `R` menyimpan embedding referensi, `T` mencetak informasi embedding/similarity, dan `Q` keluar. |
| `liveness_detection.py` | Implementasi `LivenessDetection` serta demo webcam liveness mandiri. Memuat dua bobot MiniFASNet, memotong area wajah, menggabungkan prediksi, dan menampilkan `REAL`/`FAKE`. |
| `face_recognition_system.py` | Aplikasi gabungan untuk mendaftarkan wajah dan memverifikasi identitas dengan syarat liveness. Ini entry point utama untuk alur pengenalan wajah penuh. |
| `check_model.py` | Memuat file ONNX pertama di `models/` dan mencetak nama, bentuk, serta tipe input/output model. |
| `eval_threshold_liveness1.0.py` | Program interaktif untuk mencatat kategori uji, cosine similarity, liveness, dan waktu proses ke CSV. Pemrosesan wajah dilakukan pada alur utama dan deteksi dijalankan berkala. |
| `eval_threshold_liveness2.0.py` | Varian evaluasi yang menggunakan worker thread untuk deteksi/embedding/liveness, mencoba beberapa indeks kamera, dan melakukan pemeriksaan awal RetinaFace. |
| `hasil_evaluasi_sppg.csv` | Contoh/rekaman hasil evaluasi yang sudah ada. Skrip evaluasi menambahkan baris baru ke file ini. |
| `requirements.txt` | Daftar paket Python yang diperlukan oleh komponen demo, inferensi, dan training. |

### Paket `src/`

| File | Kegunaan |
|---|---|
| `src/anti_spoof_predict.py` | Implementasi prediktor anti-spoof dari pipeline asal: detektor OpenCV DNN berbasis Caffe, pemilihan model MiniFASNet, transformasi gambar, dan inferensi. Memerlukan `resources/detection_model/Widerface-RetinaFace.caffemodel` serta `deploy.prototxt`; kedua file tersebut tidak ada pada struktur proyek saat ini. Aplikasi `liveness_detection.py` memakai RetinaFace eksternal, bukan kelas `Detection` di sini. |
| `src/default_config.py` | Nilai konfigurasi training default serta pembaruan konfigurasi berdasarkan argumen seperti perangkat dan ukuran patch. Menyiapkan direktori log dan checkpoint. |
| `src/generate_patches.py` | Kelas `CropImage` untuk memperluas/membatasi bounding box sesuai skala dan mengubah crop ke ukuran input model. |
| `src/train_main.py` | Kelas `TrainMain` untuk training `MultiFTNet`: loss klasifikasi cross-entropy, loss feature-map MSE, optimizer SGD, scheduler, TensorBoard, dan penyimpanan checkpoint. File ini mendefinisikan kelas training tetapi tidak menyediakan pemanggilan CLI/`main()` sendiri. |
| `src/utility.py` | Fungsi pendukung untuk waktu, ukuran input dari nama patch, ukuran kernel, parsing nama file model, dan pembuatan direktori. |
| `src/data_io/dataset_folder.py` | Dataset berbasis `torchvision.datasets.ImageFolder`. Membaca gambar dengan OpenCV dan membuat representasi Fourier grayscale untuk supervision tambahan. |
| `src/data_io/dataset_loader.py` | Membuat DataLoader training, termasuk augmentasi random crop, perubahan warna, rotasi, flip horizontal, dan konversi tensor. |
| `src/data_io/functional.py` | Fungsi dasar transformasi gambar PIL/NumPy/tensor: konversi, resize/crop, flip, normalisasi, perubahan warna, dan rotasi. |
| `src/data_io/transform.py` | Kelas-kelas pembungkus transformasi yang dipakai oleh dataset dan prediktor anti-spoof. |
| `src/model_lib/MiniFASNet.py` | Definisi blok neural network dan varian MiniFASNet V1/V2, termasuk varian dengan squeeze-and-excitation. |
| `src/model_lib/MultiFTNet.py` | Jaringan training yang menggabungkan MiniFASNet dengan generator feature/Fourier map. Saat training mengembalikan output klasifikasi dan feature map; saat evaluasi mengembalikan output klasifikasi. |

### Model dan resource

| Path | Kegunaan |
|---|---|
| `models/mbf.onnx` | Model ONNX yang dipakai sebagai MobileFaceNet oleh skrip inferensi. Skrip mencari file `*.onnx` pertama di folder `models/`. |
| `resources/anti_spoof_models/2.7_80x80_MiniFASNetV2.pth` | Bobot MiniFASNetV2 dengan input `80 x 80`. |
| `resources/anti_spoof_models/4_0_0_80x80_MiniFASNetV1SE.pth` | Bobot MiniFASNetV1SE dengan input `80 x 80`. |

## Persyaratan dan instalasi

- Python dengan paket yang tercantum di `requirements.txt`.
- Webcam yang dapat diakses OpenCV; kebanyakan skrip menggunakan indeks kamera `0`.
- Model ONNX di `models/` dan dua bobot MiniFASNet di `resources/anti_spoof_models/`.
- RetinaFace dapat memerlukan unduhan bobot pada penggunaan pertama, bergantung pada instalasi library dan lingkungan.
- PyTorch menggunakan CUDA jika tersedia untuk MiniFASNet; jika tidak, model berjalan pada CPU. MobileFaceNet secara eksplisit menggunakan `CPUExecutionProvider`.

Contoh instalasi pada Linux/macOS:

```bash
python -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
```

Di Windows PowerShell, aktifkan virtual environment dengan:

```powershell
.\.venv\Scripts\Activate.ps1
```

## Menjalankan program

Jalankan perintah dari direktori root proyek. Contoh:

```bash
python face_recognition_system.py
```

Perintah lain untuk mencoba setiap tahap:

```bash
python main.py
python retinaface_camera.py
python face_alignment.py
python mobilefacenet.py
python face_matching.py
python liveness_detection.py
python check_model.py
python eval_threshold_liveness1.0.py
python eval_threshold_liveness2.0.py
```

`face_recognition_system.py` adalah program gabungan utama. Skrip demo lainnya berdiri sendiri dan beberapa langsung membuka kamera saat dijalankan. Untuk evaluasi, `eval_threshold_liveness1.0.py` dan `eval_threshold_liveness2.0.py` sama-sama menulis ke `hasil_evaluasi_sppg.csv`.

## Kontrol aplikasi utama

Pada jendela `Face Recognition System`:

- **R** — daftarkan/perbarui wajah referensi dari wajah yang sedang diproses. Ditolak jika embedding belum tersedia atau liveness bukan `REAL`.
- **T** — verifikasi wajah saat ini terhadap referensi. Menampilkan cosine similarity dan hasil cocok/tidak cocok; liveness harus `REAL`.
- **Q** — keluar dan menutup kamera.

Pada skrip evaluasi threshold:

- **R** — daftarkan atau perbarui embedding referensi.
- **N** — ubah label subjek uji melalui terminal.
- **1** — catat pengujian genuine dalam kondisi normal.
- **2** — catat pengujian genuine dengan variasi ekspresi/sudut/pencahayaan.
- **3** — catat pengujian impostor.
- **4** — catat pengujian spoof berupa foto dari layar HP.
- **5** — catat pengujian spoof berupa video dari layar HP.
- **Q** — keluar.

Fokuskan jendela kamera sebelum menekan tombol. Setiap penekanan tombol kategori uji mencatat hasil frame/hasil pemrosesan terakhir yang tersedia.

## Dataset dan training MiniFASNet

Kode training menggunakan root dataset default `./datasets/rgb_image`. `get_train_loader()` menambahkan nilai `patch_info` ke root tersebut, lalu `ImageFolder` mengharapkan subfolder kelas berisi gambar. Struktur umumnya:

```text
datasets/
└── rgb_image/
    └── <patch_info>/
        ├── <kelas_1>/
        ├── <kelas_2>/
        └── <kelas_3>/
```

Pipeline dataset membentuk gambar Fourier grayscale selain gambar RGB. Transformasi training meliputi random resized crop, color jitter, rotasi, flip horizontal, dan tensor conversion. Konfigurasi default mencakup 25 epoch, batch size 1024, learning rate `0.1`, serta direktori log/checkpoint di `saved_logs/`.

Training tidak dapat dimulai hanya dengan menjalankan `python src/train_main.py`, karena file tersebut hanya mendefinisikan kelas `TrainMain` dan tidak memiliki entry point. Diperlukan pemanggil yang membuat konfigurasi, menjalankan `update_config(...)`, lalu memanggil `TrainMain(conf).train_model()`. Kode training juga menggunakan `DataParallel`, sehingga konfigurasi perangkat dan dataset harus sesuai dengan lingkungan yang dipakai.

## File hasil evaluasi

Skrip evaluasi membuat header CSV jika file belum ada, kemudian menambahkan satu baris setiap kali kategori uji ditekan. Kolomnya:

| Kolom | Arti |
|---|---|
| `timestamp` | Waktu pencatatan lokal dalam format ISO. |
| `registered_subject` | Label subjek referensi. |
| `probe_subject` | Label subjek yang sedang diuji. |
| `test_category`, `test_note` | Kategori dan keterangan kondisi pengujian. |
| `cosine_similarity` | Similarity embedding probe terhadap embedding referensi. |
| `liveness_status`, `liveness_score` | Prediksi liveness dan skor kelas terpilih. |
| `detect_ms` | Waktu deteksi wajah. |
| `align_embed_ms` | Waktu alignment dan ekstraksi embedding. |
| `liveness_ms` | Waktu inferensi liveness. |
| `total_process_ms` | Total waktu pemrosesan yang diukur. |

Angka yang sudah ada di CSV merupakan observasi dari sesi tertentu, bukan hasil evaluasi statistik yang mewakili semua kondisi. Beberapa baris dapat mencatat hasil pemrosesan yang sama jika tombol kategori ditekan berulang kali sebelum hasil frame berubah.

## Catatan teknis

- Program memakai kamera lokal dan menampilkan video secara langsung; pastikan izin kamera dan GUI tersedia.
- Detector RetinaFace dan beberapa skrip memilih wajah pertama, sedangkan demo liveness mandiri memproses seluruh wajah yang terdeteksi.
- `MATCH_THRESHOLD = 0.80` di `face_recognition_system.py` bersifat konfigurasi sementara. Jangan menganggapnya sebagai ambang tervalidasi atau membandingkannya dengan ambang dari model/dataset lain tanpa kalibrasi.
- Nama dan isi folder `models/` serta `resources/anti_spoof_models/` harus sesuai dengan yang diharapkan kode. Beberapa skrip memilih file ONNX pertama yang ditemukan, sehingga hindari menyimpan beberapa model ONNX yang tidak dimaksudkan di folder tersebut.
- CSV hasil evaluasi dapat memuat pengenal subjek yang diketik pengguna. Lindungi file tersebut sesuai kebijakan privasi dan hapus/anonimkan data identitas sebelum dibagikan.
- Komponen `src/anti_spoof_predict.py` tampak sebagai jalur lama/terpisah dari program liveness yang sekarang dipakai. File resource Caffe yang dirujuknya belum tersedia pada struktur proyek ini.