<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class EmployeeController extends Controller
{
    /**
     * Membuat akun pegawai baru.
     */
    public function store(Request $request): JsonResponse
    {
        if ($request->user()->role !== 'admin') {
            return response()->json([
                'message' => 'Akses ditolak.',
            ], 403);
        }

        // Normalisasi email sebelum validasi.
        $request->merge([
            'email' => strtolower(trim($request->input('email', ''))),
        ]);

        // Validasi data karyawan.
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|max:255|unique:users,email',
            'employee_number' => 'nullable|string|max:50|unique:employee_profiles,employee_number',
            'position' => 'nullable|string|max:100',
            'phone' => 'nullable|string|max:20',
            'address' => 'nullable|string',
        ]);

        // Buat password sementara secara acak.
        $temporaryPassword = Str::random(12);

        // Simpan akun dan profil karyawan dalam satu transaksi.
        $employee = DB::transaction(function () use ($validated, $temporaryPassword) {
            $user = User::create([
                'name' => $validated['name'],
                'email' => $validated['email'],
                'password' => $temporaryPassword,
                'role' => 'employee',
                'account_status' => 'active',
                'must_change_password' => true,
            ]);

            $user->employeeProfile()->create([
                'employee_number' => $validated['employee_number'] ?? null,
                'position' => $validated['position'] ?? null,
                'phone' => $validated['phone'] ?? null,
                'address' => $validated['address'] ?? null,
            ]);

            return $user;
        });

        return response()->json([
            'message' => 'Akun karyawan berhasil dibuat.',
            'data' => [
                'id' => $employee->id,
                'name' => $employee->name,
                'email' => $employee->email,
                'role' => $employee->role,
                'account_status' => $employee->account_status,
                'must_change_password' => $employee->must_change_password,
                'temporary_password' => $temporaryPassword,
            ],
        ], 201);
    }

    /**
     * Menampilkan daftar seluruh pegawai.
     */
    public function index(Request $request): JsonResponse
    {
        // Pastikan hanya admin yang dapat mengakses endpoint ini.
        if ($request->user()->role !== 'admin') {
            return response()->json([
                'message' => 'Akses ditolak. Hanya admin yang diizinkan.',
            ], 403);
        }

        $employees = User::with('employeeProfile')
            ->where('role', 'employee')
            ->orderBy('name')
            ->paginate(min(max((int) $request->query('per_page', 10), 1), 100));

        return response()->json([
            'message' => 'Daftar pegawai berhasil diambil.',
            'data' => $employees->getCollection()->map(function ($employee) {
                $profile = $employee->employeeProfile;

                return [
                    'id' => $employee->id,
                    'name' => $employee->name,
                    'email' => $employee->email,
                    'account_status' => $employee->account_status,
                    'employee_number' => $profile?->employee_number,
                    'position' => $profile?->position,
                    'phone' => $profile?->phone,
                    'address' => $profile?->address,
                    'created_at' => $employee->created_at
                        ?->copy()
                        ->timezone(config('app.timezone'))
                        ->toIso8601String(),
                ];
            }),
            'pagination' => [
                'current_page' => $employees->currentPage(),
                'last_page' => $employees->lastPage(),
                'per_page' => $employees->perPage(),
                'total' => $employees->total(),
            ],
        ]);
    }

    /**
     * Menampilkan detail seorang pegawai.
     */
    public function show(Request $request, int $userId): JsonResponse
    {
        // Hanya admin yang boleh mengakses detail pegawai.
        if ($request->user()->role !== 'admin') {
            return response()->json([
                'message' => 'Akses ditolak. Hanya admin yang diizinkan.',
            ], 403);
        }

        $employee = User::with([
            'employeeProfile',
            'faceProfile.images',
        ])
            ->where('role', 'employee')
            ->find($userId);

        if (! $employee) {
            return response()->json([
                'message' => 'Data pegawai tidak ditemukan.',
            ], 404);
        }

        $profile = $employee->employeeProfile;
        $faceProfile = $employee->faceProfile;

        return response()->json([
            'message' => 'Detail pegawai berhasil diambil.',
            'data' => [
                'id' => $employee->id,
                'name' => $employee->name,
                'email' => $employee->email,
                'role' => $employee->role,
                'account_status' => $employee->account_status,
                'employee_number' => $profile?->employee_number,
                'position' => $profile?->position,
                'phone' => $profile?->phone,
                'address' => $profile?->address,
                'created_at' => $employee->created_at
                    ?->copy()
                    ->timezone(config('app.timezone'))
                    ->toIso8601String(),

                'face_profile' => $faceProfile ? [
                    'id' => $faceProfile->id,
                    'is_active' => $faceProfile->is_active,
                    'model_version' => $faceProfile->model_version,
                    'registered_at' => $faceProfile->registered_at
                        ?->copy()
                        ->timezone(config('app.timezone'))
                        ->toIso8601String(),
                    'total_images' => $faceProfile->images->count(),
                    'images' => $faceProfile->images->map(function ($image) {
                        return [
                            'id' => $image->id,
                            'angle' => $image->angle,
                            'created_at' => $image->created_at
                                ?->copy()
                                ->timezone(config('app.timezone'))
                                ->toIso8601String(),
                        ];
                    })->values(),
                ] : null,
            ],
        ]);
    }

    /**
     * Memperbarui data pegawai.
     */
    public function update(Request $request, int $userId): JsonResponse
    {
        if ($request->user()->role !== 'admin') {
            return response()->json([
                'message' => 'Akses ditolak. Hanya admin yang diizinkan.',
            ], 403);
        }

        $employee = User::with('employeeProfile')
            ->where('role', 'employee')
            ->find($userId);

        if (! $employee) {
            return response()->json([
                'message' => 'Data pegawai tidak ditemukan.',
            ], 404);
        }

        // Normalisasi email sebelum validasi jika email dikirim.
        if ($request->has('email')) {
            $request->merge([
                'email' => strtolower(trim($request->input('email'))),
            ]);
        }

        $validated = $request->validate([
            'name' => 'sometimes|required|string|max:255',
            'email' => [
                'sometimes',
                'required',
                'email',
                'max:255',
                \Illuminate\Validation\Rule::unique('users', 'email')
                    ->ignore($employee->id),
            ],
            'employee_number' => [
                'sometimes',
                'nullable',
                'string',
                'max:50',
                \Illuminate\Validation\Rule::unique(
                    'employee_profiles',
                    'employee_number'
                )->ignore($employee->employeeProfile?->id),
            ],
            'position' => 'sometimes|nullable|string|max:100',
            'phone' => 'sometimes|nullable|string|max:30',
            'address' => 'sometimes|nullable|string|max:1000',
        ]);

        DB::transaction(function () use ($employee, $validated) {
            if (array_key_exists('name', $validated)) {
                $employee->name = $validated['name'];
            }

            if (array_key_exists('email', $validated)) {
                $employee->email = $validated['email'];
            }

            $employee->save();

            $profileData = array_intersect_key($validated, array_flip([
                'employee_number',
                'position',
                'phone',
                'address',
            ]));

            if (! empty($profileData)) {
                $employee->employeeProfile()->updateOrCreate(
                    ['user_id' => $employee->id],
                    $profileData
                );
            }
        });

        $employee->refresh()->load('employeeProfile');
        $profile = $employee->employeeProfile;

        return response()->json([
            'message' => 'Data pegawai berhasil diperbarui.',
            'data' => [
                'id' => $employee->id,
                'name' => $employee->name,
                'email' => $employee->email,
                'role' => $employee->role,
                'account_status' => $employee->account_status,
                'employee_number' => $profile?->employee_number,
                'position' => $profile?->position,
                'phone' => $profile?->phone,
                'address' => $profile?->address,
            ],
        ]);
    }

    /**
     * Menghapus data pegawai.
     */
    public function destroy(Request $request, int $userId): JsonResponse
    {
        // Pastikan hanya admin yang dapat menghapus pegawai.
        if ($request->user()->role !== 'admin') {
            return response()->json([
                'message' => 'Akses ditolak. Hanya admin yang diizinkan.',
            ], 403);
        }

        // Cari pegawai berdasarkan ID.
        $employee = User::where('role', 'employee')
            ->with([
                'employeeProfile',
                'faceProfile.images',
            ])
            ->find($userId);

        if (! $employee) {
            return response()->json([
                'message' => 'Data pegawai tidak ditemukan.',
            ], 404);
        }

        // Kumpulkan lokasi file wajah untuk dibersihkan setelah transaksi.
        $faceProfile = $employee->faceProfile;

        $filePaths = [];

        if ($faceProfile) {
            $filePaths = array_filter([
                ...$faceProfile->images
                    ->pluck('image_path')
                    ->all(),
                $faceProfile->reference_path,
            ]);
        }

        try {
            DB::transaction(function () use ($employee, $faceProfile) {

                // Hapus data foto wajah.
                if ($faceProfile) {
                    $faceProfile->images()->delete();
                    $faceProfile->delete();
                }

                // Hapus profil pegawai.
                $employee->employeeProfile()->delete();

                // Cabut seluruh token login pegawai.
                $employee->tokens()->delete();

                // Hapus akun pegawai.
                $employee->delete();
            });

        } catch (\Illuminate\Database\QueryException $exception) {

            Log::warning('Penghapusan pegawai gagal karena relasi database.', [
                'employee_id' => $userId,
            ]);

            return response()->json([
                'message' => 'Data pegawai tidak dapat dihapus karena masih memiliki data terkait. Periksa relasi database terlebih dahulu.',
            ], 409);
        }

        // Hapus file foto dan embedding setelah transaksi berhasil.
        foreach ($filePaths as $path) {
            if (Storage::disk('private')->exists($path)) {
                if (! Storage::disk('private')->delete($path)) {
                    Log::warning('Gagal membersihkan file wajah pegawai.', [
                        'employee_id' => $userId,
                        'path' => $path,
                    ]);
                }
            }
        }

        return response()->json([
            'message' => 'Data pegawai berhasil dihapus.',
            'data' => [
                'id' => $userId,
            ],
        ]);
    }

    /**
     * Mengunggah foto referensi wajah pegawai.
     */
    public function uploadFaceImages(Request $request, int $userId): JsonResponse
    {
        if ($request->user()->role !== 'admin') {
            return response()->json([
                'message' => 'Akses ditolak. Hanya admin yang diizinkan.',
            ], 403);
        }

        $employee = User::where('role', 'employee')->find($userId);

        if (! $employee) {
            return response()->json([
                'message' => 'Data pegawai tidak ditemukan.',
            ], 404);
        }

        // Setiap pegawai wajib memiliki enam foto dengan urutan yang ditentukan.
        $requiredAngles = [
            'depan',
            'kiri',
            'kanan',
            'atas',
            'bawah',
            'senyum',
        ];

        $validated = $request->validate([
            'images' => 'required|array|size:6',
            'images.*' => 'required|image|mimes:jpg,jpeg,png,webp|max:5120',
            'angles' => 'required|array|size:6',
            'angles.*' => 'required|string|distinct|in:depan,kiri,kanan,atas,bawah,senyum',
        ]);

        if (array_values($validated['angles']) !== $requiredAngles) {
            return response()->json([
                'message' => 'Urutan foto wajah tidak sesuai. Gunakan urutan depan, kiri, kanan, atas, bawah, dan senyum.',
            ], 422);
        }

        $faceApiUrl = rtrim(config('services.face_recognition.url'), '/');
        $apiKey = config('services.face_recognition.api_key');

        if (empty($apiKey)) {
            return response()->json([
                'message' => 'Konfigurasi API Face Recognition belum tersedia.',
            ], 503);
        }

        // Periksa ketersediaan Python dan versi model.
        try {
            $healthResponse = Http::timeout(10)
                ->get($faceApiUrl . '/health');

            if (! $healthResponse->successful()
                || empty($healthResponse->json('model'))) {
                return response()->json([
                    'message' => 'Layanan Face Recognition tidak siap.',
                ], 503);
            }

            $modelVersion = $healthResponse->json('model');

            // Kirim enam foto ke Python untuk proses enrollment.
            $pythonRequest = Http::timeout(
                (int) config('services.face_recognition.timeout', 120)
            )->withHeaders([
                'X-API-KEY' => $apiKey,
            ]);

            foreach ($request->file('images') as $image) {
                $contents = file_get_contents($image->getRealPath());

                if ($contents === false) {
                    return response()->json([
                        'message' => 'Gagal membaca salah satu foto wajah.',
                    ], 422);
                }

                $pythonRequest = $pythonRequest->attach(
                    'images',
                    $contents,
                    $image->getClientOriginalName()
                );
            }

            $pythonResponse = $pythonRequest->post(
                $faceApiUrl . '/api/enroll',
                []
            );

        } catch (\Illuminate\Http\Client\ConnectionException $exception) {
            Log::error('Koneksi ke Face Recognition gagal.', [
                'employee_id' => $employee->id,
            ]);

            return response()->json([
                'message' => 'Tidak dapat terhubung ke layanan Face Recognition.',
            ], 503);
        }

        $pythonData = $pythonResponse->json();
        $enrollment = $pythonData['data'] ?? [];

        // Pastikan Python berhasil memproses keenam foto.
        if (
            ! $pythonResponse->successful()
            || ($pythonData['status'] ?? null) !== 'success'
            || ($enrollment['total_images'] ?? 0) !== 6
            || ($enrollment['valid_count'] ?? 0) !== 6
            || ! is_array($enrollment['items'] ?? null)
            || count($enrollment['items']) !== 6
        ) {
            $failedItems = collect($enrollment['items'] ?? [])
                ->where('valid', false)
                ->map(fn ($item) => [
                    'index' => $item['index'] ?? null,
                    'reason' => $item['reason'] ?? null,
                    'message' => $item['message'] ?? 'Foto tidak lolos pemeriksaan.',
                ])
                ->values();

            return response()->json([
                'message' => $pythonData['message']
                    ?? 'Enrollment gagal. Pastikan keenam foto berhasil diproses.',
                'failed_images' => $failedItems,
            ], 422);
        }

        foreach ($enrollment['items'] as $item) {
            if (($item['valid'] ?? false) !== true) {
                return response()->json([
                    'message' => 'Terdapat foto yang tidak lolos pemeriksaan wajah.',
                ], 422);
            }
        }

        // Validasi embedding hasil Python.
        $embedding = $enrollment['mean_embedding'] ?? null;

        if (
            ! is_array($embedding)
            || count($embedding) !== 512
        ) {
            return response()->json([
                'message' => 'Embedding wajah yang diterima tidak valid.',
            ], 422);
        }

        foreach ($embedding as $value) {
            if (! is_numeric($value) || ! is_finite((float) $value)) {
                return response()->json([
                    'message' => 'Terdapat nilai embedding yang tidak valid.',
                ], 422);
            }
        }

        // Ambil profil lama agar tetap bisa dipertahankan jika proses gagal.
        $oldProfile = $employee->faceProfile()
            ->with('images')
            ->first();

        $oldImagePaths = $oldProfile
            ? $oldProfile->images->pluck('image_path')->all()
            : [];

        $oldReferencePath = $oldProfile?->reference_path;

        $newStoredPaths = [];
        $newReferencePath = null;

        try {
            // Simpan enam foto ke private storage.
            foreach ($request->file('images') as $index => $image) {
                $path = $image->store(
                    "face-profiles/{$employee->id}",
                    'private'
                );

                if (! $path) {
                    throw new \RuntimeException('Gagal menyimpan foto wajah.');
                }

                $newStoredPaths[] = $path;
            }

            // Simpan embedding dalam bentuk terenkripsi.
            $newReferencePath = sprintf(
                'face-profiles/%s/reference_%s.enc',
                $employee->id,
                Str::uuid()
            );

            $encryptedEmbedding = Crypt::encryptString(
                json_encode($embedding, JSON_THROW_ON_ERROR)
            );

            if (! Storage::disk('private')->put(
                $newReferencePath,
                $encryptedEmbedding
            )) {
                throw new \RuntimeException('Gagal menyimpan embedding wajah.');
            }

            $newStoredPaths[] = $newReferencePath;

            // Perbarui database setelah semua file berhasil disiapkan.
            $faceProfile = DB::transaction(function () use (
                $employee,
                $request,
                $newStoredPaths,
                $newReferencePath,
                $modelVersion
            ) {
                $faceProfile = $employee->faceProfile()->firstOrCreate(
                    [],
                    ['is_active' => false]
                );

                $faceProfile->images()->delete();

                foreach ($request->file('images') as $index => $image) {
                    $faceProfile->images()->create([
                        'image_path' => $newStoredPaths[$index],
                        'angle' => $request->input("angles.{$index}"),
                    ]);
                }

                $faceProfile->update([
                    'reference_path' => $newReferencePath,
                    'model_version' => $modelVersion,
                    'registered_at' => now(),
                    'is_active' => true,
                ]);

                return $faceProfile;
            });

        } catch (\Throwable $exception) {
            // Bersihkan file baru jika penyimpanan atau transaksi gagal.
            foreach ($newStoredPaths as $path) {
                Storage::disk('private')->delete($path);
            }

            throw $exception;
        }

        // Hapus foto dan embedding lama setelah database berhasil diperbarui.
        $oldPaths = array_filter([
            ...$oldImagePaths,
            $oldReferencePath,
        ]);

        foreach ($oldPaths as $path) {
            if (! in_array($path, $newStoredPaths, true)) {
                Storage::disk('private')->delete($path);
            }
        }

        $faceProfile->load('images');

        return response()->json([
            'message' => 'Registrasi wajah berhasil. Keenam foto lolos pemeriksaan.',
            'data' => [
                'employee_id' => $employee->id,
                'face_profile_id' => $faceProfile->id,
                'total_images' => $faceProfile->images->count(),
                'valid_count' => 6,
                'model_version' => $faceProfile->model_version,
                'is_active' => $faceProfile->is_active,
                'images' => $faceProfile->images->map(function ($image) {
                    return [
                        'id' => $image->id,
                        'angle' => $image->angle,
                        'created_at' => $image->created_at
                            ?->copy()
                            ->timezone(config('app.timezone'))
                            ->toIso8601String(),
                    ];
                }),
            ],
        ], 201);
    }

    /**
     * Menampilkan file foto wajah pegawai.
     */
    public function showFaceImage(
        Request $request,
        int $userId,
        int $imageId
    ) {
        // Hanya admin yang boleh melihat foto wajah.
        if ($request->user()->role !== 'admin') {
            return response()->json([
                'message' => 'Akses ditolak. Hanya admin yang diizinkan.',
            ], 403);
        }

        // Cari pegawai berdasarkan ID.
        $employee = User::where('role', 'employee')->find($userId);

        if (! $employee) {
            return response()->json([
                'message' => 'Data pegawai tidak ditemukan.',
            ], 404);
        }

        // Ambil foto yang benar-benar dimiliki pegawai tersebut.
        $faceImage = $employee->faceProfile
            ? $employee->faceProfile->images()->find($imageId)
            : null;

        if (! $faceImage) {
            return response()->json([
                'message' => 'Foto wajah tidak ditemukan.',
            ], 404);
        }

        $imagePath = $faceImage->image_path;
        $disk = Storage::disk('private');

        // Pastikan file tersedia di private storage.
        if (! $disk->exists($imagePath)) {
            return response()->json([
                'message' => 'File foto wajah tidak ditemukan.',
            ], 404);
        }

        // Ambil tipe file gambar.
        $mimeType = $disk->mimeType($imagePath);

        // Ambil ukuran file.
        $fileSize = $disk->size($imagePath);

        // Kirim gambar sebagai respons stream.
        return response()->stream(
            function () use ($disk, $imagePath) {
                $stream = $disk->readStream($imagePath);

                if ($stream === false) {
                    return;
                }

                fpassthru($stream);
                fclose($stream);
            },
            200,
            [
                'Content-Type' => $mimeType,
                'Content-Length' => $fileSize,
                'Cache-Control' => 'private, no-store',
                'X-Content-Type-Options' => 'nosniff',
            ]
        );
    }

    /**
     * Menghapus foto wajah pegawai.
     */
    public function deleteFaceImage(
        Request $request,
        int $userId,
        int $imageId
    ): JsonResponse {
        // Hanya admin yang boleh menghapus foto wajah.
        if ($request->user()->role !== 'admin') {
            return response()->json([
                'message' => 'Akses ditolak. Hanya admin yang diizinkan.',
            ], 403);
        }

        $employee = User::where('role', 'employee')->find($userId);

        if (! $employee) {
            return response()->json([
                'message' => 'Data pegawai tidak ditemukan.',
            ], 404);
        }

        $faceProfile = $employee->faceProfile;

        if (! $faceProfile) {
            return response()->json([
                'message' => 'Profil wajah pegawai tidak ditemukan.',
            ], 404);
        }

        $faceImage = $faceProfile->images()->find($imageId);

        if (! $faceImage) {
            return response()->json([
                'message' => 'Foto wajah tidak ditemukan.',
            ], 404);
        }

        $imagePath = $faceImage->image_path;

        // Hapus data foto dan perbarui profil dalam transaksi database.
        $result = DB::transaction(function () use ($faceImage, $faceProfile) {
            $faceImage->delete();

            $totalImages = $faceProfile->images()->count();

            // Reset status registrasi karena kumpulan foto referensi berubah.
            $faceProfile->update([
                'is_active' => false,
                'reference_path' => null,
                'model_version' => null,
                'registered_at' => null,
            ]);

            return [
                'total_images' => $totalImages,
                'is_active' => false,
            ];
        });

        // Hapus file fisik setelah transaksi database berhasil.
        $fileCleanupPending = false;

        if (Storage::disk('private')->exists($imagePath)) {
            if (! Storage::disk('private')->delete($imagePath)) {
                $fileCleanupPending = true;

                Log::warning('Gagal menghapus file foto wajah.', [
                    'employee_id' => $employee->id,
                    'image_id' => $imageId,
                    'image_path' => $imagePath,
                ]);
            }
        }

        return response()->json([
            'message' => 'Foto wajah berhasil dihapus.',
            'data' => [
                'employee_id' => $employee->id,
                'face_profile_id' => $faceProfile->id,
                'deleted_image_id' => $imageId,
                'total_images' => $result['total_images'],
                'is_active' => $result['is_active'],
                'file_cleanup_pending' => $fileCleanupPending,
            ],
        ]);
    }

    /**
     * Menonaktifkan akun pegawai.
     */
    public function deactivate(Request $request, int $userId): JsonResponse
    {
        if ($request->user()->role !== 'admin') {
            return response()->json([
                'message' => 'Akses ditolak. Hanya admin yang diizinkan.',
            ], 403);
        }

        $employee = User::where('role', 'employee')->find($userId);

        if (! $employee) {
            return response()->json([
                'message' => 'Data pegawai tidak ditemukan.',
            ], 404);
        }

        if ($employee->account_status !== 'active') {
            return response()->json([
                'message' => 'Hanya akun aktif yang dapat dinonaktifkan.',
            ], 422);
        }

        $employee->update([
            'account_status' => 'inactive',
        ]);

        // Cabut token agar sesi login yang sudah ada tidak tetap aktif.
        $employee->tokens()->delete();

        return response()->json([
            'message' => 'Akun pegawai berhasil dinonaktifkan.',
            'data' => [
                'id' => $employee->id,
                'name' => $employee->name,
                'account_status' => $employee->account_status,
            ],
        ]);
    }

    /**
     * Mengaktifkan kembali akun pegawai.
     */
    public function activate(Request $request, int $userId): JsonResponse
    {
        if ($request->user()->role !== 'admin') {
            return response()->json([
                'message' => 'Akses ditolak. Hanya admin yang diizinkan.',
            ], 403);
        }

        $employee = User::where('role', 'employee')->find($userId);

        if (! $employee) {
            return response()->json([
                'message' => 'Data pegawai tidak ditemukan.',
            ], 404);
        }

        if ($employee->account_status !== 'inactive') {
            return response()->json([
                'message' => 'Hanya akun nonaktif yang dapat diaktifkan kembali.',
            ], 422);
        }

        $employee->update([
            'account_status' => 'active',
        ]);

        return response()->json([
            'message' => 'Akun pegawai berhasil diaktifkan kembali.',
            'data' => [
                'id' => $employee->id,
                'name' => $employee->name,
                'account_status' => $employee->account_status,
            ],
        ]);
    }
}