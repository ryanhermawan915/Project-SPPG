<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\AttendanceEvent;
use App\Models\AttendanceRecord;
use App\Models\WorkSchedule;
use App\Services\GeofenceService;
use Illuminate\Http\Request;
use App\Services\FaceRecognitionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

class AttendanceController extends Controller
{
    protected GeofenceService $geofenceService;

    protected FaceRecognitionService $faceService;

    public function __construct(
        GeofenceService $geofenceService,
        FaceRecognitionService $faceService
    ) {
        $this->geofenceService = $geofenceService;
        $this->faceService = $faceService;
    }

    // Presensi berangkat
    public function checkIn(Request $request)
    {
        // 1. Ambil pengguna yang sedang login
        $user = $request->user();

        // 2. Periksa status akun
        if (
            $user->role !== 'employee' ||
            $user->account_status !== 'active'
        ) {
            return response()->json([
                'message' => 'Akun tidak memiliki akses presensi.',
            ], 403);
        }

        // 3. Validasi koordinat GPS
        $validated = $request->validate([
            'latitude' => [
                'required',
                'numeric',
                'between:-90,90',
            ],
            'photo' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:8192'],
            'longitude' => [
                'required',
                'numeric',
                'between:-180,180',
            ],
        ]);

        // 4. Periksa profil wajah aktif
        $faceProfile = $user->faceProfile()
            ->where('is_active', true)
            ->first();

        if (!$faceProfile) {
            return response()->json([
                'message' => 'Profil wajah belum terdaftar atau tidak aktif.',
            ], 403);
        }

        // 5. Periksa lokasi pegawai
        $geofence = $this->geofenceService->check(
            (float) $validated['latitude'],
            (float) $validated['longitude']
        );

        if (!$geofence['is_inside']) {
            return response()->json([
                'message' => $geofence['message'],
                'data' => $geofence,
            ], 403);
        }

        // 6. Ambil waktu dan hari sekarang
        $now = Carbon::now();
        $today = $now->toDateString();
        $dayOfWeek = $now->dayOfWeek;

        // 7. Cari jadwal kerja aktif untuk hari ini
        $workSchedule = WorkSchedule::where(
            'day_of_week',
            $dayOfWeek
        )
            ->where('is_active', true)
            ->first();

        if (!$workSchedule) {
            return response()->json([
                'message' => 'Tidak ada jadwal kerja aktif untuk hari ini.',
            ], 422);
        }

        // 8. Periksa apakah sudah check-in hari ini
        $existingAttendance = AttendanceRecord::where(
            'user_id',
            $user->id
        )
            ->whereDate('attendance_date', $today)
            ->first();

        if ($existingAttendance && $existingAttendance->check_in_time) {
            return response()->json([
                'message' => 'Anda sudah melakukan check-in hari ini.',
            ], 409);
        }

        // 9. Hitung batas toleransi keterlambatan
        $startTime = Carbon::parse($workSchedule->start_time);

        $lateDeadline = $startTime->copy()->addMinutes(
            $workSchedule->late_tolerance_minutes
        );

        // 10. Tentukan status sementara
        $attendanceStatus = $now->greaterThan($lateDeadline)
            ? 'late'
            : 'present';

        // 11. Verifikasi wajah lewat layanan face recognition
        $face = $this->verifyFace($request, $faceProfile);

        if ($face instanceof JsonResponse) {
            return $face;
        }

        // 12. Simpan data presensi dan event check-in
        $attendance = DB::transaction(function () use (
            $user,
            $workSchedule,
            $existingAttendance,
            $today,
            $now,
            $attendanceStatus,
            $validated,
            $face
        ) {
            $record = $existingAttendance ?? new AttendanceRecord([
                'user_id' => $user->id,
                'attendance_date' => $today,
            ]);

            $record->work_schedule_id = $workSchedule->id;
            $record->check_in_time = $now->format('H:i:s');
            $record->status = $attendanceStatus;
            $record->save();

            AttendanceEvent::create([
                'attendance_record_id' => $record->id,
                'event_type' => 'check_in',
                'recorded_at' => $now,
                'latitude' => $validated['latitude'],
                'longitude' => $validated['longitude'],
                'verification_method' => 'face_recognition',
                'verification_status' => 'verified',
                'notes' => $this->faceNotes($face),
            ]);

            return $record;
        });

        return response()->json([
            'message' => $attendanceStatus === 'late'
                ? 'Check-in berhasil (terlambat).'
                : 'Check-in berhasil.',
            'data' => $this->attendancePayload(
                $attendance->fresh('workSchedule'),
                $face,
                $geofence
            ),
        ], 201);
    }

    // Presensi pulang
public function checkOut(Request $request)
{
    // 1. Ambil pengguna yang sedang login
    $user = $request->user();

    // 2. Periksa status akun
    if (
        $user->role !== 'employee' ||
        $user->account_status !== 'active'
    ) {
        return response()->json([
            'message' => 'Akun tidak memiliki akses presensi.',
        ], 403);
    }

    // 3. Validasi koordinat GPS
    $validated = $request->validate([
        'latitude' => [
            'required',
            'numeric',
            'between:-90,90',
        ],
        'photo' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:8192'],
        'longitude' => [
            'required',
            'numeric',
            'between:-180,180',
        ],
    ]);

    // 4. Periksa profil wajah aktif
    $faceProfile = $user->faceProfile()
        ->where('is_active', true)
        ->first();

    if (!$faceProfile) {
        return response()->json([
            'message' => 'Profil wajah belum terdaftar atau tidak aktif.',
        ], 403);
    }

    // 5. Periksa lokasi pegawai
    $geofence = $this->geofenceService->check(
        (float) $validated['latitude'],
        (float) $validated['longitude']
    );

    if (!$geofence['is_inside']) {
        return response()->json([
            'message' => $geofence['message'],
            'data' => $geofence,
        ], 403);
    }

    // 6. Ambil waktu dan tanggal sekarang
    $now = Carbon::now();
    $today = $now->toDateString();

    // 7. Cari catatan check-in hari ini
    $attendance = AttendanceRecord::where('user_id', $user->id)
        ->whereDate('attendance_date', $today)
        ->first();

    if (!$attendance || !$attendance->check_in_time) {
        return response()->json([
            'message' => 'Anda belum melakukan check-in hari ini.',
        ], 409);
    }

    // 8. Periksa apakah sudah check-out
    if ($attendance->check_out_time) {
        return response()->json([
            'message' => 'Anda sudah melakukan check-out hari ini.',
        ], 409);
    }

    // 9. Ambil jadwal kerja
    $workSchedule = $attendance->workSchedule;

    if (!$workSchedule) {
        return response()->json([
            'message' => 'Jadwal kerja untuk presensi ini tidak ditemukan.',
        ], 422);
    }

    // 10. Tentukan waktu selesai jadwal
    $endTime = $now->copy()->setTimeFromTimeString(
        $workSchedule->end_time
    );

    $checkoutTiming = $now->lessThan($endTime)
        ? 'before_schedule_end'
        : 'at_or_after_schedule_end';

    // 11. Verifikasi wajah lewat layanan face recognition
    $face = $this->verifyFace($request, $faceProfile);

    if ($face instanceof JsonResponse) {
        return $face;
    }

    // 12. Simpan data check-out dan event
    DB::transaction(function () use ($attendance, $now, $validated, $face) {
        $attendance->check_out_time = $now->format('H:i:s');
        $attendance->save();

        AttendanceEvent::create([
            'attendance_record_id' => $attendance->id,
            'event_type' => 'check_out',
            'recorded_at' => $now,
            'latitude' => $validated['latitude'],
            'longitude' => $validated['longitude'],
            'verification_method' => 'face_recognition',
            'verification_status' => 'verified',
            'notes' => $this->faceNotes($face),
        ]);
    });

    return response()->json([
        'message' => $checkoutTiming === 'before_schedule_end'
            ? 'Check-out berhasil (sebelum jam pulang).'
            : 'Check-out berhasil.',
        'data' => $this->attendancePayload(
            $attendance->fresh('workSchedule'),
            $face,
            $geofence
        ),
    ], 200);
}

// Riwayat presensi pegawai
public function history(Request $request)
{
    // 1. Ambil pengguna yang sedang login
    $user = $request->user();

    // 2. Periksa status akun
    if (
        $user->role !== 'employee' ||
        $user->account_status !== 'active'
    ) {
        return response()->json([
            'message' => 'Akun tidak memiliki akses riwayat presensi.',
        ], 403);
    }

    // 3. Validasi filter tanggal
    $validated = $request->validate([
        'start_date' => ['nullable', 'date_format:Y-m-d'],
        'end_date' => [
            'nullable',
            'date_format:Y-m-d',
            'after_or_equal:start_date',
        ],
    ]);

    // 4. Ambil riwayat presensi milik pengguna
    $query = AttendanceRecord::with('workSchedule')
        ->where('user_id', $user->id);

    // 5. Terapkan filter tanggal mulai
    if (!empty($validated['start_date'])) {
        $query->whereDate(
            'attendance_date',
            '>=',
            $validated['start_date']
        );
    }

    // 6. Terapkan filter tanggal akhir
    if (!empty($validated['end_date'])) {
        $query->whereDate(
            'attendance_date',
            '<=',
            $validated['end_date']
        );
    }

    // 7. Ambil data dengan pagination
    $attendance = $query
        ->orderByDesc('attendance_date')
        ->paginate(10);

    // 8. Format data sebelum dikirim
    $data = $attendance->getCollection()->map(function ($item) {
        return [
            'id' => $item->id,
            'attendance_date' => $item->attendance_date->format('Y-m-d'),
            'check_in_time' => $item->check_in_time,
            'check_out_time' => $item->check_out_time,
            'status' => $item->status,
            'notes' => $item->notes,

            'work_schedule' => $item->workSchedule ? [
                'id' => $item->workSchedule->id,
                'name' => $item->workSchedule->name,
                'start_time' => $item->workSchedule->start_time,
                'end_time' => $item->workSchedule->end_time,
                'late_tolerance_minutes' => $item->workSchedule->late_tolerance_minutes,
            ] : null,

            'created_at' => $item->created_at
                ?->copy()
                ->timezone(config('app.timezone'))
                ->toIso8601String(),

            'updated_at' => $item->updated_at
                ?->copy()
                ->timezone(config('app.timezone'))
                ->toIso8601String(),
        ];
    });

    // 9. Kirim respons
    return response()->json([
        'message' => 'Riwayat presensi berhasil diambil.',
        'data' => $data,
        'pagination' => [
            'current_page' => $attendance->currentPage(),
            'last_page' => $attendance->lastPage(),
            'per_page' => $attendance->perPage(),
            'total' => $attendance->total(),
        ],
    ], 200);
}

// Mengambil status presensi pegawai hari ini
public function today(Request $request)
{
    // 1. Ambil pengguna yang sedang login
    $user = $request->user();

    // 2. Periksa status akun
    if (
        $user->role !== 'employee' ||
        $user->account_status !== 'active'
    ) {
        return response()->json([
            'message' => 'Akun tidak memiliki akses presensi.',
        ], 403);
    }

    // 3. Ambil tanggal hari ini berdasarkan timezone aplikasi
    $today = Carbon::now()->toDateString();

    // 4. Cari data presensi milik pengguna hari ini
    $attendance = AttendanceRecord::with('workSchedule')
        ->where('user_id', $user->id)
        ->whereDate('attendance_date', $today)
        ->first();

    // 5. Format data presensi
    $data = $attendance ? [
        'id' => $attendance->id,
        'attendance_date' => $attendance->attendance_date->format('Y-m-d'),
        'check_in_time' => $attendance->check_in_time,
        'check_out_time' => $attendance->check_out_time,
        'status' => $attendance->status,
        'notes' => $attendance->notes,

        'work_schedule' => $attendance->workSchedule ? [
            'id' => $attendance->workSchedule->id,
            'name' => $attendance->workSchedule->name,
            'start_time' => $attendance->workSchedule->start_time,
            'end_time' => $attendance->workSchedule->end_time,
            'late_tolerance_minutes' => $attendance->workSchedule->late_tolerance_minutes,
        ] : null,

        'created_at' => $attendance->created_at
            ?->copy()
            ->timezone(config('app.timezone'))
            ->toIso8601String(),

        'updated_at' => $attendance->updated_at
            ?->copy()
            ->timezone(config('app.timezone'))
            ->toIso8601String(),
    ] : null;

    // 6. Kirim respons
    return response()->json([
        'message' => 'Data presensi hari ini berhasil diambil.',
        'date' => $today,
        'data' => $data,
    ], 200);
}

    /**
     * Verifikasi foto presensi lewat layanan face recognition.
     * Mengembalikan JsonResponse jika gagal, atau array hasil jika lolos.
     */
    private function verifyFace(Request $request, $faceProfile): array|JsonResponse
    {
        $embeddings = $faceProfile->images()
            ->whereNotNull('embedding')
            ->get()
            ->pluck('embedding')
            ->filter()
            ->values()
            ->all();

        if (empty($embeddings)) {
            return response()->json([
                'message' => 'Data wajah belum diproses. Hubungi admin untuk mengunggah ulang foto wajah.',
            ], 403);
        }

        $result = $this->faceService->verify($request->file('photo'), $embeddings);

        if (! ($result['face_detected'] ?? false)) {
            return response()->json([
                'message' => 'Wajah tidak terdeteksi. Pastikan wajah terlihat jelas dan cahaya cukup.',
            ], 422);
        }

        if (($result['faces_count'] ?? 0) > 1) {
            return response()->json([
                'message' => 'Terdeteksi lebih dari satu wajah. Pastikan hanya Anda yang terlihat.',
            ], 422);
        }

        if (
            config('services.face.require_liveness')
            && ($result['liveness_status'] ?? null) !== 'REAL'
        ) {
            return response()->json([
                'message' => 'Verifikasi keaslian wajah gagal. Gunakan wajah asli, bukan foto atau layar.',
            ], 403);
        }

        if (! ($result['matched'] ?? false)) {
            return response()->json([
                'message' => 'Wajah tidak cocok dengan data yang terdaftar.',
            ], 403);
        }

        return $result;
    }

    private function faceNotes(array $face): string
    {
        return sprintf(
            'Similarity %.4f, liveness %s (%.3f)',
            (float) ($face['similarity'] ?? 0),
            $face['liveness_status'] ?? '-',
            (float) ($face['liveness_score'] ?? 0)
        );
    }

    private function attendancePayload(
        AttendanceRecord $record,
        array $face,
        array $geofence
    ): array {
        return [
            'id' => $record->id,
            'attendance_date' => $record->attendance_date->format('Y-m-d'),
            'check_in_time' => $record->check_in_time,
            'check_out_time' => $record->check_out_time,
            'status' => $record->status,
            'notes' => $record->notes,
            'face_verification' => [
                'matched' => true,
                'similarity' => round((float) ($face['similarity'] ?? 0), 4),
                'liveness_status' => $face['liveness_status'] ?? null,
                'liveness_score' => round((float) ($face['liveness_score'] ?? 0), 4),
            ],
            'geofence' => $geofence,
        ];
    }

}
