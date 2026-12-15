<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\SchoolLocation;
use Illuminate\Http\JsonResponse;

class SchoolAreaController extends Controller
{
    /**
     * Titik pusat dan radius area presensi yang aktif.
     * Nilainya diatur admin di "Pengaturan Lokasi Presensi".
     */
    public function show(): JsonResponse
    {
        $location = SchoolLocation::where('is_active', true)->first();

        if (! $location) {
            return response()->json([
                'message' => 'Lokasi sekolah belum dikonfigurasi atau tidak aktif.',
            ], 404);
        }

        return response()->json([
            'message' => 'Lokasi sekolah berhasil diambil.',
            'data' => [
                'name' => $location->name,
                'latitude' => (float) $location->latitude,
                'longitude' => (float) $location->longitude,
                'radius_meters' => (int) $location->radius_meters,
            ],
        ]);
    }
}
