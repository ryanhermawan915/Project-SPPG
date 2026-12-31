<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\AttendanceRecord;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AttendanceRecapController extends Controller
{
    public function index(Request $request)
    {
        $admin = $request->user();

        if ($admin->role !== 'admin' || $admin->account_status !== 'active') {
            return response()->json([
                'message' => 'Anda tidak memiliki akses.'
            ], 403);
        }

        $validated = $request->validate([
            'start_date' => ['required', 'date_format:Y-m-d'],
            'end_date' => [
                'required',
                'date_format:Y-m-d',
                'after_or_equal:start_date'
            ],
            'search' => ['nullable', 'string', 'max:100'],
        ]);

        $startDate = $validated['start_date'];
        $endDate = $validated['end_date'];

        $query = User::with('employeeProfile')
            ->where('role', 'employee')
            ->where('account_status', 'active');

        if (!empty($validated['search'])) {
            $search = $validated['search'];

            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhereHas('employeeProfile', function ($profile) use ($search) {
                        $profile->where(
                            'employee_number',
                            'like',
                            "%{$search}%"
                        );
                    });
            });
        }

        $employees = $query->get();

        $attendanceData = AttendanceRecord::query()
            ->select(
                'user_id',
                DB::raw("COUNT(*) as total_presensi"),
                DB::raw("SUM(status = 'present') as hadir"),
                DB::raw("SUM(status = 'late') as terlambat"),
                DB::raw("SUM(status = 'permission') as izin"),
                DB::raw("SUM(status = 'sick') as sakit"),
                DB::raw("SUM(status = 'absent') as alpha")
            )
            ->whereBetween('attendance_date', [
                $startDate,
                $endDate
            ])
            ->groupBy('user_id')
            ->get()
            ->keyBy('user_id');

        $data = $employees->map(function ($employee) use ($attendanceData) {
            $recap = $attendanceData->get($employee->id);

            return [
                'id' => $employee->id,
                'name' => $employee->name,
                'employee_number' => $employee->employeeProfile?->employee_number,
                'position' => $employee->employeeProfile?->position,

                'total_presensi' => (int) ($recap->total_presensi ?? 0),
                'hadir' => (int) ($recap->hadir ?? 0),
                'terlambat' => (int) ($recap->terlambat ?? 0),
                'izin' => (int) ($recap->izin ?? 0),
                'sakit' => (int) ($recap->sakit ?? 0),
                'alpha' => (int) ($recap->alpha ?? 0),
            ];
        });

        return response()->json([
            'message' => 'Rekap presensi berhasil diambil.',
            'periode' => [
                'start_date' => $startDate,
                'end_date' => $endDate,
            ],
            'summary' => [
                'total_pegawai' => $data->count(),
                'hadir' => $data->sum('hadir'),
                'terlambat' => $data->sum('terlambat'),
                'izin' => $data->sum('izin'),
                'sakit' => $data->sum('sakit'),
                'alpha' => $data->sum('alpha'),
            ],
            'data' => $data->values(),
        ]);
    }
}
