<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\LeaveRequest;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class LeaveRequestController extends Controller
{
    
// Mengajukan izin atau sakit
public function store(Request $request)
{
    $user = $request->user();

    // Periksa status akun
    if (
        $user->role !== 'employee' ||
        $user->account_status !== 'active'
    ) {
        return response()->json([
            'message' => 'Akun tidak memiliki akses pengajuan.',
        ], 403);
    }

    // Validasi data pengajuan
    $validated = $request->validate([
        'request_type' => [
            'required',
            'in:permission,sick',
        ],
        'start_date' => [
            'required',
            'date_format:Y-m-d',
        ],
        'end_date' => [
            'required',
            'date_format:Y-m-d',
            'after_or_equal:start_date',
        ],
        'reason' => [
            'required',
            'string',
            'max:2000',
        ],
        'attachment' => [
            'nullable',
            'file',
            'mimes:pdf,jpg,jpeg,png',
            'max:5120',
        ],
    ]);

    // Periksa bentrok tanggal pengajuan
    $hasConflict = LeaveRequest::where('user_id', $user->id)
        ->whereIn('status', ['pending', 'approved'])
        ->whereDate('start_date', '<=', $validated['end_date'])
        ->whereDate('end_date', '>=', $validated['start_date'])
        ->exists();

    if ($hasConflict) {
        return response()->json([
            'message' => 'Tanggal pengajuan bertabrakan dengan pengajuan lain yang masih pending atau sudah disetujui.',
        ], 422);
    }

    // Simpan lampiran jika tersedia
    $attachmentPath = null;

    if ($request->hasFile('attachment')) {
        $attachmentPath = $request->file('attachment')
            ->store('leave-attachments', 'private');

        if (!$attachmentPath) {
            return response()->json([
                'message' => 'Lampiran gagal disimpan.',
            ], 500);
        }
    }

    try {
        // Simpan data pengajuan ke database
        $leaveRequest = DB::transaction(function () use (
            $user,
            $validated,
            $attachmentPath
        ) {
            return $user->leaveRequests()->create([
                'request_type' => $validated['request_type'],
                'start_date' => $validated['start_date'],
                'end_date' => $validated['end_date'],
                'reason' => $validated['reason'],
                'attachment_path' => $attachmentPath,
                'status' => 'pending',
            ]);
        });
    } catch (\Throwable $e) {
        // Hapus file jika penyimpanan database gagal
        if ($attachmentPath) {
            Storage::disk('private')->delete($attachmentPath);
        }

        throw $e;
    }

    
    return response()->json([
        'message' => 'Pengajuan berhasil dikirim dan menunggu persetujuan admin.',
        'data' => [
            'id' => $leaveRequest->id,
            'request_type' => $leaveRequest->request_type,
            'start_date' => $leaveRequest->start_date?->format('Y-m-d'),
            'end_date' => $leaveRequest->end_date?->format('Y-m-d'),
            'reason' => $leaveRequest->reason,
            'has_attachment' => !empty($leaveRequest->attachment_path),
            'status' => $leaveRequest->status,
            'created_at' => $leaveRequest->created_at
                        ?->copy()
                ->timezone(config('app.timezone'))
                ->toIso8601String(),
        ],
    ], 201);

}


    
// Menampilkan riwayat pengajuan pegawai

public function index(Request $request)
{
    $user = $request->user();

    // Periksa status akun
    if (
        $user->role !== 'employee' ||
        $user->account_status !== 'active'
    ) {
        return response()->json([
            'message' => 'Akun tidak memiliki akses riwayat pengajuan.',
        ], 403);
    }

    // Validasi filter
    $validated = $request->validate([
        'start_date' => ['nullable', 'date_format:Y-m-d'],
        'end_date' => [
            'nullable',
            'date_format:Y-m-d',
            'after_or_equal:start_date',
        ],
        'status' => [
            'nullable',
            'in:pending,approved,rejected',
        ],
    ]);

    // Ambil pengajuan milik pegawai yang login
    $query = LeaveRequest::with('reviewer')
        ->where('user_id', $user->id);

    if (!empty($validated['start_date'])) {
        $query->whereDate(
            'start_date',
            '>=',
            $validated['start_date']
        );
    }

    if (!empty($validated['end_date'])) {
        $query->whereDate(
            'end_date',
            '<=',
            $validated['end_date']
        );
    }

    if (!empty($validated['status'])) {
        $query->where(
            'status',
            $validated['status']
        );
    }

    $leaveRequests = $query
        ->orderByDesc('created_at')
        ->paginate(10);

    // Atur data yang boleh ditampilkan
    $data = $leaveRequests->getCollection()->map(function ($item) {
        return [
            'id' => $item->id,
            'request_type' => $item->request_type,
            'start_date' => $item->start_date?->format('Y-m-d'),
            'end_date' => $item->end_date?->format('Y-m-d'),
            'reason' => $item->reason,
            'has_attachment' => !empty($item->attachment_path),
            'status' => $item->status,
            'review_notes' => $item->review_notes,
            'reviewer' => $item->reviewer?->name,
            'reviewed_at' => $item->reviewed_at
                ?->copy()
                ->timezone(config('app.timezone'))
                ->toIso8601String(),
            'created_at' => $item->created_at
                ?->copy()
                ->timezone(config('app.timezone'))
                ->toIso8601String(),
        ];
    });

    return response()->json([
        'message' => 'Riwayat pengajuan berhasil diambil.',
        'data' => $data,
        'pagination' => [
            'current_page' => $leaveRequests->currentPage(),
            'last_page' => $leaveRequests->lastPage(),
            'per_page' => $leaveRequests->perPage(),
            'total' => $leaveRequests->total(),
        ],
    ], 200);
}

    // Menampilkan detail satu pengajuan
   
public function show(Request $request, $id)
{
    $user = $request->user();

    // Periksa status akun
    if (
        $user->role !== 'employee' ||
        $user->account_status !== 'active'
    ) {
        return response()->json([
            'message' => 'Akun tidak memiliki akses detail pengajuan.',
        ], 403);
    }

    // Cari pengajuan milik pegawai yang login
    $leaveRequest = $user->leaveRequests()
        ->with('reviewer')
        ->findOrFail($id);

    // Kirim data yang diperlukan saja
    return response()->json([
        'message' => 'Detail pengajuan berhasil diambil.',
        'data' => [
            'id' => $leaveRequest->id,
            'request_type' => $leaveRequest->request_type,
            'start_date' => $leaveRequest->start_date?->format('Y-m-d'),
            'end_date' => $leaveRequest->end_date?->format('Y-m-d'),
            'reason' => $leaveRequest->reason,
            'has_attachment' => !empty($leaveRequest->attachment_path),
            'status' => $leaveRequest->status,
            'review_notes' => $leaveRequest->review_notes,
            'reviewer' => $leaveRequest->reviewer?->name,
            'reviewed_at' => $leaveRequest->reviewed_at
                ?->copy()
                ->timezone(config('app.timezone'))
                ->toIso8601String(),
            'created_at' => $leaveRequest->created_at
                ?->copy()
                ->timezone(config('app.timezone'))
                ->toIso8601String(),
        ],
    ], 200);
}

}