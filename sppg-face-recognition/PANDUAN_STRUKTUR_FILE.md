# Panduan Struktur File Face Recognition SPPG

Dokumen ini menjelaskan fungsi file yang ada di `sppg-face-recognition`, termasuk skrip demo, layanan Flask, kode training, model, dan resource. Daftar ini mengikuti isi direktori saat dokumen dibuat; file cache Python dijelaskan terpisah karena bukan source code.

## Gambaran alur layanan Flask

Untuk integrasi dengan aplikasi utama, komponen yang relevan adalah:

```text
app.py
  └── face_service.py
        ├── models/mbf.onnx
        ├── liveness_detection.py
        │     ├── src/model_lib/MiniFASNet.py
        │     ├── src/generate_patches.py
        │     ├── src/utility.py
        │     └── resources/anti_spoof_models/*.pth
        └── retinaface (library eksternal)
```

`app.py` menyediakan endpoint HTTP. `face_service.py` menjalankan deteksi, alignment, embedding, liveness, enrollment, dan verifikasi. File model ONNX dan bobot anti-spoof adalah aset yang dimuat oleh kode; file bobot bukan endpoint dan bukan data embedding pegawai.

## File di direktori utama

| File | Fungsi dan tugas |
|---|---|
| `README.md` | Panduan umum proyek, instalasi, demo, training, dan evaluasi. Beberapa bagian menyebut skrip evaluasi/CSV yang tidak ditemukan pada inventaris direktori saat dokumen ini dibuat; cocokkan instruksi README dengan file aktual sebelum menjalankannya. |
| `app.py` | Aplikasi Flask untuk layanan wajah. Menyediakan `GET /health`, `POST /api/enroll`, dan `POST /api/verify`, membaca file gambar dari request, memvalidasi parameter, lalu meneruskan pemrosesan ke `FaceAttendanceService`. |
| `face_service.py` | Logika utama layanan wajah: memuat model ONNX, mendeteksi wajah dengan RetinaFace, melakukan alignment dan ekstraksi embedding, menjalankan liveness, menghitung embedding rata-rata untuk enrollment, serta membandingkan embedding saat verifikasi. |
| `liveness_detection.py` | Kelas `LivenessDetection` untuk memuat bobot MiniFASNet, memotong area wajah, menjalankan prediksi, dan menghasilkan status `REAL` atau `FAKE`. File ini juga memiliki demo webcam mandiri. |
| `face_recognition_system.py` | Demo webcam gabungan untuk enrollment dan verifikasi identitas. Menggunakan MobileFaceNet, RetinaFace, dan liveness; embedding referensi disimpan sementara di memori selama aplikasi berjalan. |
| `face_matching.py` | Demo webcam untuk alignment, ekstraksi embedding, dan perbandingan cosine similarity. Berguna untuk mencoba matching tanpa alur Flask dan tanpa pemeriksaan liveness penuh. |
| `mobilefacenet.py` | Demo webcam yang menunjukkan deteksi wajah, alignment 112 x 112, preprocessing, pemanggilan MobileFaceNet ONNX, dan ekstraksi embedding. |
| `face_alignment.py` | Demo webcam untuk mengubah posisi wajah berdasarkan lima landmark RetinaFace ke crop standar 112 x 112. |
| `retinaface_camera.py` | Demo deteksi wajah langsung dari webcam; menampilkan bounding box, confidence, dan landmark. |
| `main.py` | Pratinjau webcam sederhana. Hanya membaca dan menampilkan gambar dari kamera; bukan entry point layanan API atau sistem recognition lengkap. |
| `check_model.py` | Utilitas pemeriksaan model ONNX: memuat file `*.onnx` pertama di `models/` dan mencetak informasi input/output, seperti nama, shape, dan tipe. |
| `test_endpoint.py` | Halaman web lokal untuk mencoba endpoint Flask dari browser dengan kamera atau file gambar. Bertindak sebagai proxy pengujian untuk `/api/enroll` dan `/api/verify`; bukan API utama aplikasi dan bukan pengganti autentikasi backend. |
| `requirements.txt` | Daftar dependency Python untuk API, pemrosesan gambar, inferensi ONNX, liveness/training PyTorch, dan utilitas terkait. |

### Endpoint dan format request Flask

Endpoint yang didefinisikan oleh proyek pada `app.py`:

| Method dan path | Input utama | Kegunaan |
|---|---|---|
| `GET /health` | Tidak ada | Memeriksa status Flask dan model yang dimuat. |
| `POST /api/enroll` | Multipart `images` (beberapa file) atau `image` | Membuat embedding untuk foto pendaftaran; hasil mencakup `mean_embedding` jika ada gambar valid. |
| `POST /api/verify` | Multipart `image` atau `images`, serta `reference_embeddings` dalam bentuk JSON string | Membandingkan wajah baru dengan embedding referensi dan mengembalikan hasil match/liveness. |

Alamat host dan port saat dijalankan langsung ditentukan oleh `app.run(...)` di `app.py` (bind `0.0.0.0`, port `5000`). `0.0.0.0` adalah alamat bind; client biasanya mengakses IP/hostname server, misalnya `http://127.0.0.1:5000` jika client berjalan di mesin yang sama.

## File di `src/`

### Modul anti-spoof dan training

| File | Fungsi dan tugas |
|---|---|
| `src/anti_spoof_predict.py` | Implementasi prediktor anti-spoof dari pipeline terpisah/legacy. Memuat model MiniFASNet dan menjalankan prediksi. Kelas `Detection` di file ini mengharapkan model detector Caffe di `resources/detection_model/`; file Caffe tersebut tidak ada pada inventaris saat dokumen dibuat. `liveness_detection.py` adalah implementasi yang dipakai oleh layanan saat ini. |
| `src/default_config.py` | Menyediakan konfigurasi default training, lalu menyesuaikannya dengan argumen perangkat dan ukuran patch serta menyiapkan direktori log/checkpoint. |
| `src/generate_patches.py` | Kelas cropper untuk membentuk area crop dari bounding box sesuai skala dan ukuran input model anti-spoof. Dipakai oleh `liveness_detection.py`. |
| `src/train_main.py` | Kelas `TrainMain` untuk training `MultiFTNet`, menghitung loss klasifikasi dan feature-map, menjalankan optimizer/scheduler, mencatat metrik, dan menyimpan checkpoint. File ini mendefinisikan training, tetapi tidak memiliki entry point CLI mandiri. |
| `src/utility.py` | Helper training/inferensi anti-spoof: waktu, penguraian nama model, perhitungan ukuran/kernel input, dan pembuatan direktori. |

### Data loading dan transformasi

| File | Fungsi dan tugas |
|---|---|
| `src/data_io/dataset_folder.py` | Membaca dataset berstruktur folder kelas menggunakan `ImageFolder`, memuat gambar, dan membuat target feature/Fourier map untuk training. |
| `src/data_io/dataset_loader.py` | Menyusun dataset menjadi `DataLoader` training serta mengatur transformasi dan batching. |
| `src/data_io/functional.py` | Fungsi dasar manipulasi gambar dan tensor, seperti konversi, resize, crop, flip, normalisasi, perubahan warna, dan rotasi. |
| `src/data_io/transform.py` | Kumpulan transformasi berbentuk class/composition yang digunakan oleh pipeline dataset dan anti-spoof. |

### Arsitektur neural network

| File | Fungsi dan tugas |
|---|---|
| `src/model_lib/MiniFASNet.py` | Definisi blok neural network dan varian MiniFASNet (V1/V2, termasuk varian SE) untuk klasifikasi anti-spoof. |
| `src/model_lib/MultiFTNet.py` | Mendefinisikan jaringan MultiFTNet dan generator feature/Fourier map yang digunakan dalam pipeline training anti-spoof. |

## Model dan bobot

| Path | Fungsi dan tugas |
|---|---|
| `models/mbf.onnx` | File bobot MobileFaceNet dalam format ONNX yang digunakan untuk menghasilkan embedding wajah. `face_service.py` mencari file ONNX di folder `models/`. |
| `resources/anti_spoof_models/2.7_80x80_MiniFASNetV2.pth` | Bobot MiniFASNetV2 untuk prediksi liveness pada input 80 x 80. |
| `resources/anti_spoof_models/4_0_0_80x80_MiniFASNetV1SE.pth` | Bobot MiniFASNetV1SE untuk prediksi liveness pada input 80 x 80. |

Jangan menyimpan embedding pegawai di folder model. Embedding adalah data referensi per pegawai dan sebaiknya disimpan oleh backend utama dengan kontrol akses yang sesuai.

## File cache Python

File berikut dibuat otomatis oleh Python dan bukan source code yang perlu diedit:

| Path | Keterangan |
|---|---|
| `src/__pycache__/generate_patches.cpython-313.pyc` | Cache bytecode dari `src/generate_patches.py`. |
| `src/__pycache__/utility.cpython-313.pyc` | Cache bytecode dari `src/utility.py`. |
| `src/model_lib/__pycache__/MiniFASNet.cpython-313.pyc` | Cache bytecode dari `src/model_lib/MiniFASNet.py`. |

Python dapat membuat ulang file cache ini saat modul dijalankan.

## Rekomendasi penggunaan dan pemeliharaan

- Untuk integrasi aplikasi, jalankan `app.py` sebagai layanan Flask; skrip demo webcam lain ditujukan untuk eksperimen lokal dan biasanya membutuhkan kamera/GUI.
- Jangan menganggap `main.py`, `face_matching.py`, atau `face_recognition_system.py` sebagai API Flask. Endpoint HTTP berada di `app.py`.
- Jangan menaruh URL layanan Laravel atau logika database pegawai di modul model. Laravel sebaiknya menjadi perantara yang mengirim foto dan embedding referensi ke endpoint Flask.
- `test_endpoint.py` menjalankan web test interface pada port default `5001` dan meneruskan request ke Flask pada `FACE_API_URL` (default `http://127.0.0.1:5000`). Gunakan hanya untuk pengujian lokal.
- Batasi akses jaringan ke endpoint Flask; `app.py` saat ini tidak menambahkan autentikasi endpoint. Jangan mengekspos layanan development langsung ke internet.
- Skrip di `src/` merupakan jalur training/anti-spoof yang berbeda dari inferensi MobileFaceNet ONNX. Periksa dependency, dataset, dan resource yang diperlukan sebelum menjalankan training atau jalur legacy.
- Saat mengganti model ONNX, periksa input/output, preprocessing, dimensi embedding, dan kompatibilitas versi sebelum mengganti file yang dipakai layanan.
