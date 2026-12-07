# Catatan berkas `sppg-api`

## Cakupan dan cara membaca

Dokumen ini mencatat setiap berkas yang ditemukan langsung di direktori `sppg-api` saat inventarisasi dilakukan. Inventaris awal berisi 104 berkas; dokumen ini sendiri menambah jumlah menjadi 105. Berkas metadata internal Git yang berada di direktori induk, serta berkas yang belum ada di direktori ini (misalnya `vendor/`, `node_modules/`, basis data lokal, dan hasil build), bukan bagian dari inventaris.

Catatan berfokus pada tujuan, tanggung jawab, dan hubungan berkas. Untuk `composer.lock`, konfigurasi, dan berkas kerangka kerja, catatan menjelaskan peran isi berkas tanpa menyalin seluruh data mesin atau daftar dependensi.

## Gambaran sistem

`sppg-api` adalah backend Laravel 12 berbasis PHP 8.2 atau lebih baru untuk pengelolaan akun admin/pegawai, presensi, permohonan izin/sakit, jadwal kerja, periode akademik, lokasi sekolah, dan data foto profil wajah. API memiliki prefiks versi `v1`, menggunakan token Laravel Sanctum, dan membatasi penggunaan endpoint terlindungi sampai password sementara diganti.

Alur domain utamanya:

1. `routes/api.php` mendaftarkan endpoint, controller, autentikasi Sanctum, dan middleware `password.changed`.
2. Controller memvalidasi masukan, menerapkan aturan aplikasi, lalu membaca atau mengubah model Eloquent.
3. Migration mendefinisikan tabel dan perubahan skema; seeder/factory menyediakan data awal atau data uji.
4. Lampiran permohonan dan foto wajah diarahkan ke disk privat yang didefinisikan melalui konfigurasi filesystem.
5. Presensi memeriksa jadwal dan lokasi melalui `GeofenceService`. Integrasi verifikasi wajah/pencatatan presensi langsung belum selesai pada alur check-in yang ada; responsnya masih menyatakan bahwa verifikasi belum terintegrasi.

## Daftar semua berkas

### Aplikasi — `app/` (27 berkas)

#### Controller API umum

- `app/Http/Controllers/Api/V1/AuthController.php` — autentikasi. `login` memeriksa email/password dan status akun aktif, membuat token Sanctum, serta mengembalikan ringkasan pengguna/profil pegawai. `me` menampilkan pengguna aktif. `changePassword` memvalidasi password lama, password baru minimal delapan karakter dan konfirmasi, menolak password yang sama, lalu menghapus kewajiban ganti password dan mencatat waktu perubahan. `logout` menghapus token yang sedang digunakan.
- `app/Http/Controllers/Api/V1/AttendanceController.php` — endpoint presensi pegawai: check-in, check-out, presensi hari ini, dan riwayat. Memvalidasi role/status akun dan koordinat; memakai profil wajah aktif, geofence, dan jadwal hari itu sebagai pemeriksaan awal. Check-in saat ini menghitung pratinjau status hadir/terlambat dan secara eksplisit tidak menyimpan record karena verifikasi wajah belum terintegrasi.
- `app/Http/Controllers/Api/V1/DashboardController.php` — ringkasan dan statistik kehadiran bulanan milik pegawai yang sedang masuk; memvalidasi parameter periode dan menyusun hasil berdasarkan data presensi/jadwal.
- `app/Http/Controllers/Api/V1/LeaveRequestController.php` — pembuatan pengajuan izin/sakit oleh pegawai, daftar pengajuan milik sendiri, dan detail pengajuan. Mengelola validasi rentang tanggal/tipe, lampiran di storage privat, dan penyimpanan model.
- `app/Http/Controllers/Controller.php` — kelas dasar controller aplikasi, mewarisi controller dasar Laravel; menjadi induk controller API.

#### Controller admin

- `app/Http/Controllers/Api/V1/Admin/AcademicPeriodController.php` — daftar/detail/buat/ubah periode akademik, aktivasi dan deaktivasi, validasi semester/tanggal, serta pencegahan duplikasi tahun ajaran dan semester. Memastikan akses admin dan mengemas bentuk respons periode.
- `app/Http/Controllers/Api/V1/Admin/AttendanceController.php` — pencarian/daftar presensi admin dengan filter tanggal/rentang/status/pencarian pegawai, detail beserta data terkait, dan perubahan status presensi. Perubahan status dicatat sebagai riwayat perubahan dengan admin dan alasan.
- `app/Http/Controllers/Api/V1/Admin/DashboardController.php` — ringkasan dashboard admin dan statistik presensi bulanan. Mengagregasi akun pegawai aktif, presensi berdasarkan status, jadwal aktif, serta periode akademik yang dipilih/aktif.
- `app/Http/Controllers/Api/V1/Admin/EmployeeController.php` — membuat dan mengelola akun pegawai, melihat daftar/detail, memperbarui profil, mengaktifkan atau menonaktifkan akun, serta mengunggah, menampilkan, dan menghapus foto wajah. Beberapa perubahan akun/profil dilakukan dalam transaksi; foto disimpan di disk privat.
- `app/Http/Controllers/Api/V1/Admin/LeaveRequestController.php` — daftar/detail pengajuan pegawai, unduh lampiran privat, setujui atau tolak pengajuan. Persetujuan dilakukan secara transaksional dan juga menyelaraskan tanggal pengajuan ke data presensi.
- `app/Http/Controllers/Api/V1/Admin/SchoolLocationController.php` — membaca dan memperbarui lokasi sekolah (nama/alamat/koordinat/radius/aktif), dengan pemeriksaan role admin dan format respons tersendiri.
- `app/Http/Controllers/Api/V1/Admin/WorkScheduleController.php` — CRUD jadwal kerja serta aktivasi/deaktivasi. Memvalidasi hari/jam/toleransi dan menjaga agar hari tidak memiliki jadwal aktif ganda.

#### Middleware, model, provider, dan layanan

- `app/Http/Middleware/EnsurePasswordChanged.php` — memblokir permintaan pengguna yang masih wajib mengganti password dengan respons 403; hanya membolehkan route `me`, `change-password`, dan `logout` sampai password diganti.
- `app/Models/AcademicPeriod.php` — model Eloquent periode akademik; menentukan kolom mass assignment dan cast tanggal serta status aktif.
- `app/Models/AttendanceEvent.php` — model kejadian presensi (misalnya event check-in/out), metadata waktu/koordinat/metode dan status verifikasi, serta relasi ke record presensi.
- `app/Models/AttendanceRecord.php` — model record presensi harian, waktu check-in/out, status dan catatan; berelasi ke pengguna, jadwal kerja, event presensi, dan perubahan status.
- `app/Models/AttendanceStatusChange.php` — model audit perubahan status presensi, termasuk admin pengubah, status lama/baru, dan alasan; berelasi ke record dan admin.
- `app/Models/AuditLog.php` — model log audit tindakan/perubahan entitas, termasuk nilai sebelum/sesudah, alamat IP dan user-agent; mengatur cast JSON dan timestamp yang dikelola manual.
- `app/Models/EmployeeProfile.php` — model profil pegawai (nomor pegawai, posisi, telepon, alamat) dan relasi ke pengguna.
- `app/Models/FaceProfile.php` — model profil wajah milik pengguna, status aktif, versi model dan waktu pendaftaran; memiliki banyak gambar profil.
- `app/Models/FaceProfileImage.php` — model metadata gambar profil wajah, seperti lokasi file dan sudut gambar; berelasi ke profil wajah.
- `app/Models/LeaveRequest.php` — model pengajuan izin/sakit beserta rentang tanggal, alasan, status dan data peninjauan. Menyembunyikan `attachment_path` dari serialisasi JSON dan berelasi ke pemohon serta reviewer.
- `app/Models/SchoolLocation.php` — model lokasi sekolah; mengatur kolom yang dapat diisi serta cast koordinat, radius, dan status aktif.
- `app/Models/User.php` — model autentikasi utama, memakai Sanctum, factory, dan notifikasi. Menyembunyikan password/token, melakukan hashing password melalui cast, serta menghubungkan pengguna dengan profil pegawai, profil wajah, presensi, perubahan status presensi, pengajuan, dan log audit.
- `app/Models/WorkSchedule.php` — model jadwal kerja per hari, waktu mulai/selesai, toleransi keterlambatan dan status aktif; berelasi dengan banyak record presensi.
- `app/Providers/AppServiceProvider.php` — provider aplikasi untuk registrasi dan bootstrap service. Kedua hook masih kosong, sehingga belum mendaftarkan binding atau perilaku khusus.
- `app/Services/GeofenceService.php` — memilih lokasi sekolah aktif pertama, menghitung jarak koordinat pengguna ke sekolah dengan rumus Haversine, lalu membandingkan jarak dengan radius. Mengembalikan status di dalam area, jarak, radius, dan pesan; bila lokasi aktif tidak ada hasilnya menyatakan lokasi belum tersedia.

### Bootstrap Laravel — `bootstrap/` (3 berkas)

- `bootstrap/app.php` — merakit aplikasi Laravel, menetapkan berkas route web/API/console dan health check `/up`, mendaftarkan alias middleware `password.changed`, serta menonaktifkan redirect tamu ke halaman login web. Hook penanganan exception masih kosong.
- `bootstrap/cache/.gitignore` — menjaga direktori cache bootstrap tetap ada di Git sambil mengabaikan semua isi selain file `.gitignore`.
- `bootstrap/providers.php` — daftar provider aplikasi yang dimuat Laravel; saat ini menunjuk ke `App\Providers\AppServiceProvider`.

### Konfigurasi aplikasi — `config/` (11 berkas)

- `config/app.php` — nama, lingkungan, debug, URL, zona waktu `Asia/Jakarta`, locale, kunci enkripsi, previous keys, dan konfigurasi maintenance mode.
- `config/auth.php` — guard, provider pengguna, model autentikasi, serta konfigurasi reset password dan kedaluwarsanya.
- `config/cache.php` — store/cache default, koneksi store yang tersedia, prefix, dan konfigurasi cache lock.
- `config/database.php` — koneksi basis data yang didukung (termasuk SQLite/MySQL/PostgreSQL), koneksi migration, dan konfigurasi Redis.
- `config/filesystems.php` — disk penyimpanan lokal/public, symlink publik, dan disk privat untuk berkas yang tidak boleh diakses langsung sebagai aset publik.
- `config/logging.php` — channel log, stack, single/daily, syslog/errorlog, serta pengaturan level dan deprecation logging.
- `config/mail.php` — mailer default, transport yang tersedia, serta alamat/nama pengirim.
- `config/queue.php` — koneksi antrian, driver database/Redis, konfigurasi batch, dan penyimpanan job gagal.
- `config/sanctum.php` — domain stateful, guard, masa kedaluwarsa token, prefix token, dan middleware Sanctum.
- `config/session.php` — driver penyimpanan sesi, masa berlaku, enkripsi, cookie, path/domain, dan opsi garbage collection.
- `config/services.php` — tempat konfigurasi kredensial/integrasi layanan pihak ketiga yang dibaca dari environment; tidak mendefinisikan layanan khusus proyek saat ini.

### Basis data — `database/` (27 berkas)

#### Factory dan seeder

- `database/.gitignore` — mengabaikan berkas database SQLite lokal agar database pengembangan tidak ikut masuk Git.
- `database/factories/UserFactory.php` — factory pengguna dengan nama/email acak, email terverifikasi, password uji default yang di-hash, token ingat acak, dan state `unverified`.
- `database/seeders/AdminUserSeeder.php` — membuat atau memperbarui akun admin dengan email lokal tetap, role admin, status aktif, dan tanpa kewajiban ganti password. Kredensial seed harus diperlakukan sebagai data default pengembangan dan ditinjau sebelum penggunaan nyata.
- `database/seeders/DatabaseSeeder.php` — seeder utama; memanggil `AdminUserSeeder` dan menonaktifkan event model selama seeding.

#### Migration

- `database/migrations/0001_01_01_000000_create_users_table.php` — membuat tabel `users`, tabel token reset password, dan tabel sesi database. Skema awal berisi identitas, email, password, remember token, timestamp, dan data sesi.
- `database/migrations/0001_01_01_000001_create_cache_table.php` — membuat tabel `cache` dan `cache_locks` untuk driver cache database.
- `database/migrations/0001_01_01_000002_create_jobs_table.php` — membuat tabel queue `jobs`, `job_batches`, dan `failed_jobs`.
- `database/migrations/2026_10_21_153048_add_role_and_approval_fields_to_users_table.php` — migration bernama untuk menambahkan role dan data persetujuan, tetapi isi `up`/`down` saat ini hanya closure kosong; tidak mengubah skema.
- `database/migrations/2026_10_21_154907_add_missing_account_fields_to_users_table.php` — migration bernama untuk melengkapi data akun, tetapi isi `up`/`down` saat ini kosong dan tidak mengubah skema.
- `database/migrations/2026_10_22_004339_fix_missing_columns_in_users_table.php` — menambahkan kolom users yang belum ada: role (`admin`/`employee`), account status awal (`pending`/`active`/`rejected`/`inactive`), relasi `approved_by`, dan `approved_at`. Pemeriksaan `hasColumn` membuat `up` dapat menghindari penambahan ulang; `down` sengaja tidak menghapus data/kolom.
- `database/migrations/2026_10_22_004821_create_employee_profiles_table.php` — membuat profil pegawai yang terhubung unik ke user, dengan nomor pegawai unik (kemudian dibuat nullable), posisi, telepon, alamat, dan timestamp.
- `database/migrations/2026_10_22_005127_create_work_schedules_table.php` — membuat jadwal bernama per hari, jam mulai/selesai, toleransi keterlambatan, flag aktif, dan timestamp.
- `database/migrations/2026_10_22_005447_create_school_locations_table.php` — membuat lokasi sekolah dengan nama/alamat, koordinat presisi tujuh desimal, radius default 100 meter, status aktif, dan timestamp.
- `database/migrations/2026_10_22_005744_create_attendance_records_table.php` — membuat record presensi yang terhubung ke user dan jadwal, tanggal, waktu masuk/keluar opsional, status enum, catatan, dan constraint unik untuk mencegah duplikasi presensi pegawai pada tanggal yang sama.
- `database/migrations/2026_10_22_010200_create_attendance_events_table.php` — membuat event presensi terhubung ke record, jenis event, waktu, koordinat opsional, metode/status verifikasi, catatan, dan indeks record/jenis event.
- `database/migrations/2026_10_22_010456_create_face_profiles_table.php` — membuat profil wajah unik per user, path referensi, versi model, waktu registrasi, dan flag aktif default false.
- `database/migrations/2026_10_22_010736_create_leave_requests_table.php` — membuat pengajuan dengan user, tipe, rentang tanggal, alasan/lampiran, status, reviewer, waktu review, catatan review, dan indeks untuk status serta tanggal.
- `database/migrations/2026_10_22_010918_create_audit_logs_table.php` — membuat log audit pengguna/tindakan/entitas, nilai lama/baru JSON, IP, user-agent dan waktu pencatatan, dengan indeks pengguna-waktu serta tipe/id entitas.
- `database/migrations/2026_10_28_062411_create_personal_access_tokens_table.php` — membuat tabel token polymorphic yang diperlukan Sanctum, termasuk nama, token unik, abilities, waktu terakhir dipakai, expiry dan timestamp.
- `database/migrations/2026_10_28_063558_create_academic_periods_table.php` — membuat tabel awal `academic_periods` yang hanya memiliki id dan timestamp; kolom domain ditambahkan oleh migration berikutnya.
- `database/migrations/2026_10_29_090849_add_fields_to_academic_periods_table.php` — menambahkan tahun ajaran, semester `odd`/`even`, tanggal mulai/akhir, flag aktif, serta constraint unik kombinasi tahun ajaran dan semester.
- `database/migrations/2026_11_03_140431_add_password_change_fields_to_users_table.php` — menambahkan flag `must_change_password` default true dan waktu `password_changed_at` nullable ke users; `down` menghapus kedua kolom.
- `database/migrations/2026_11_03_141758_create_face_profile_images_table.php` — membuat daftar foto untuk profil wajah, menyimpan path dan sudut foto, dengan indeks profil/sudut.
- `database/migrations/2026_11_04_052332_make_employee_number_nullable_in_employee_profiles_table.php` — mengubah nomor pegawai agar nullable; migration balik mengembalikan non-null.
- `database/migrations/2026_11_23_020136_update_work_schedules_day_of_week_column.php` — mengubah representasi hari jadwal menjadi angka kecil dengan default dan constraint unik satu jadwal per hari; `down` melepas constraint dan mengembalikan kolom sebelumnya.
- `database/migrations/2026_11_23_102541_create_attendance_status_changes_table.php` — membuat jejak perubahan status presensi, termasuk admin, status lama/baru, alasan wajib, timestamp, dan indeks untuk record/admin.
- `database/migrations/2026_12_01_160946_simplify_account_status_enum_in_users_table.php` — menyederhanakan nilai `account_status` menjadi `active`/`inactive` dengan default aktif; `down` mengembalikan enum lama yang juga mencakup pending/rejected.

### Berkas tingkat akar — 12 berkas (11 berkas proyek dan dokumen ini)

- `.editorconfig` — aturan editor lintas IDE, termasuk indentasi, akhir baris, charset, dan newline akhir.
- `.env.example` — contoh konfigurasi environment untuk aplikasi lokal: app/key, database SQLite, session/cache/queue database, filesystem lokal, logging, mail, Redis/AWS opsional, dan variabel Vite. Salin ke `.env` lalu isi nilai rahasia/lingkungan yang sesuai; jangan menaruh rahasia produksi di file ini.
- `.gitattributes` — aturan Git untuk normalisasi teks dan perlakuan file saat checkout/archive.
- `.gitignore` — daftar file lokal/hasil generate yang tidak dilacak, termasuk environment, cache, dependency, log, dan hasil build.
- `artisan` — entry point CLI Laravel untuk menjalankan command seperti `migrate`, `route:list`, `test`, dan server development.
- `composer.json` — metadata project Composer, batas PHP (`^8.2`), Laravel 12, Sanctum, Tinker, dependensi dev, autoload PSR-4, dan skrip setup/dev/test.
- `composer.lock` — hasil resolusi versi Composer yang mengunci versi persis dependensi runtime dan development agar instalasi konsisten. Dihasilkan/diperbarui oleh Composer; bukan tempat mengubah batas dependensi secara manual.
- `package.json` — manifest npm untuk skrip `vite build` dan `vite`, serta dependensi frontend development Vite, Tailwind CSS, plugin Laravel, Axios, dan concurrently.
- `phpunit.xml` — konfigurasi PHPUnit untuk suite `Unit`/`Feature`, bootstrap autoload, cakupan source `app`, dan environment test dengan SQLite in-memory, cache/session array, queue sync, serta mail array.
- `README.md` — README bawaan Laravel yang menjelaskan framework, tautan belajar, sponsor, kontribusi, keamanan Laravel, dan lisensi. Isinya belum menjadi dokumentasi khusus sistem SPPG.
- `vite.config.js` — konfigurasi Vite dengan plugin Laravel untuk entry CSS/JS, hot refresh, plugin Tailwind, dan pengecualian direktori compiled views dari watcher.
- `CATATAN_FILE.md` — dokumen inventaris ini; memberi gambaran sistem dan fungsi seluruh berkas yang ada pada snapshot proyek.

### Web publik — `public/` (4 berkas)

- `public/.htaccess` — aturan Apache untuk meneruskan URL aplikasi ke `index.php`, mengelola rewrite dan header/keamanan sesuai konfigurasi bawaan Laravel.
- `public/favicon.ico` — file favicon; saat inventarisasi berukuran 0 byte (kosong), sehingga belum berisi ikon yang dapat ditampilkan.
- `public/index.php` — front controller HTTP Laravel: memuat autoloader Composer dan bootstrap aplikasi, lalu meneruskan request ke kernel aplikasi.
- `public/robots.txt` — aturan crawler sederhana dengan `Disallow:` kosong, sehingga tidak melarang crawler mengakses path apa pun.

### Aset dan tampilan — `resources/` (4 berkas)

- `resources/css/app.css` — entry CSS frontend; memuat Tailwind dan/atau CSS dasar yang diproses Vite.
- `resources/js/app.js` — entry JavaScript aplikasi frontend; mengimpor bootstrap JavaScript.
- `resources/js/bootstrap.js` — konfigurasi awal browser untuk Axios dan pengaturan header/request dasar Laravel.
- `resources/views/welcome.blade.php` — halaman welcome bawaan Laravel berisi panduan “Let's get started”, tautan dokumentasi/ekosistem Laravel, logo dan style inline. Ini bukan dashboard SPPG.

### Route — `routes/` (3 berkas)

- `routes/api.php` — definisi 47 deklarasi route API. Grup `/api/v1/auth` menyediakan login publik dan endpoint `me`, ganti password, logout yang terautentikasi. Grup `/api/v1/admin` melindungi dashboard, pegawai/foto wajah, jadwal, periode akademik, lokasi sekolah, pengajuan, dan presensi dengan `auth:sanctum` serta `password.changed`. Grup pegawai menyediakan check-in/out/today/history, pengajuan izin, dan dashboard/statistik bulanan dengan middleware yang sama. Route pendaftaran dinonaktifkan dalam komentar.
- `routes/console.php` — mendefinisikan command Artisan `inspire` yang menampilkan kutipan inspiratif.
- `routes/web.php` — satu route `GET /` yang merender tampilan `welcome`.

### Direktori storage dan placeholder — `storage/` (10 berkas)

Semua berkas di sini adalah `.gitignore`; ia menjaga direktori runtime tetap ada tanpa memasukkan data sementara/unggahan/cache ke repository.

- `storage/app/.gitignore` — mengabaikan isi storage app, tetapi mempertahankan subdirektori `private/`, `public/`, dan file ignore.
- `storage/app/private/.gitignore` — placeholder disk privat; file nyata di direktori ini tidak dilacak Git.
- `storage/app/public/.gitignore` — placeholder disk publik; file nyata tidak dilacak Git.
- `storage/framework/.gitignore` — mengabaikan file hasil bootstrap/compile/cache framework tertentu.
- `storage/framework/cache/.gitignore` — mengabaikan isi cache framework sambil mempertahankan subdirektori `data/` dan placeholder.
- `storage/framework/cache/data/.gitignore` — placeholder data cache; isi cache runtime diabaikan.
- `storage/framework/sessions/.gitignore` — placeholder untuk file sesi lokal; isi runtime diabaikan.
- `storage/framework/testing/.gitignore` — placeholder untuk file sementara proses testing.
- `storage/framework/views/.gitignore` — placeholder compiled Blade views.
- `storage/logs/.gitignore` — placeholder folder log; file log tidak disimpan di Git.

### Pengujian — `tests/` (4 berkas)

- `tests/TestCase.php` — kelas dasar pengujian aplikasi, mewarisi test case Laravel.
- `tests/Feature/AuthPasswordTest.php` — pengujian fitur alur password sementara: login, larangan dashboard sebelum ganti password, akses `me`, ganti password sukses, password lama salah, password baru sama, batas minimal panjang, dan akun nonaktif. Menggunakan database yang di-refresh dan token bearer.
- `tests/Feature/ExampleTest.php` — smoke test bahwa request ke halaman root berhasil (HTTP 200).
- `tests/Unit/ExampleTest.php` — contoh unit test bawaan yang memeriksa assertion boolean sederhana; tidak menguji logika domain.

## Catatan pemeliharaan

- Route admin dilindungi autentikasi dan middleware ganti password, tetapi pemeriksaan role admin sebagian dilakukan di masing-masing controller. Saat menambah endpoint admin, pastikan aturan akses tetap konsisten.
- `EnsurePasswordChanged` membandingkan path request secara literal; bila prefix atau URL route autentikasi diubah, daftar route yang diizinkan perlu diselaraskan.
- Skema `account_status` memiliki riwayat migration: nilai awal menyertakan `pending`/`rejected`, sedangkan migration terbaru hanya menerima `active`/`inactive`. Model, validasi, seeder, dan data deployment harus mengikuti skema hasil seluruh migration.
- Dua migration dengan nama “add fields” di tanggal 21 Oktober saat ini kosong; perubahan nyata terkait akun berada di migration `fix_missing_columns...`.
- Sebelum mengandalkan check-in sebagai pencatatan final, selesaikan verifikasi wajah dan penyimpanan record/event. Respons pratinjau tidak sama dengan presensi yang tercatat.
- Perbarui daftar ini ketika file ditambah/dihapus atau tanggung jawab berkas berubah. Inventaris mencakup 104 file yang ada sebelum dokumen ini dibuat, ditambah dokumen ini sebagai file ke-105.
