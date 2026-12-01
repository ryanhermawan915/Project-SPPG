<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\SchoolLocation;
use Illuminate\Http\Request;

class SchoolLocationController extends Controller
{
    private function ensureAdmin(Request $request)
    {
        if ($request->user()->role !== 'admin') {
            return response()->json([
                'message' => 'Akses hanya untuk admin.',
            ], 403);
        }

        return null;
    }

    private function formatLocation(SchoolLocation $location): array
    {
        return [
            'id' => $location->id,
            'name' => $location->name,
            'address' => $location->address,
            'latitude' => $location->latitude,
            'longitude' => $location->longitude,
            'radius_meters' => (int) $location->radius_meters,
            'is_active' => (bool) $location->is_active,
            'created_at' => $location->created_at
                ?->copy()
                ->timezone(config('app.timezone'))
                ->toIso8601String(),
            'updated_at' => $location->updated_at
                ?->copy()
                ->timezone(config('app.timezone'))
                ->toIso8601String(),
        ];
    }

    // Melihat konfigurasi lokasi sekolah
    public function show(Request $request)
    {
        if ($response = $this->ensureAdmin($request)) {
            return $response;
        }

        $location = SchoolLocation::first();

        if (!$location) {
            return response()->json([
                'message' => 'Lokasi sekolah belum dikonfigurasi.',
            ], 404);
        }

        return response()->json([
            'message' => 'Data lokasi sekolah berhasil diambil.',
            'data' => $this->formatLocation($location),
        ]);
    }

    // Memperbarui konfigurasi lokasi sekolah
    public function update(Request $request)
    {
        if ($response = $this->ensureAdmin($request)) {
            return $response;
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'address' => ['nullable', 'string'],
            'latitude' => ['required', 'numeric', 'between:-90,90'],
            'longitude' => ['required', 'numeric', 'between:-180,180'],
            'radius_meters' => ['required', 'integer', 'min:1'],
        ]);

        $location = SchoolLocation::first();

        if (!$location) {
            $location = SchoolLocation::create($validated);
        } else {
            $location->update($validated);
        }

        return response()->json([
            'message' => 'Konfigurasi lokasi sekolah berhasil diperbarui.',
            'data' => $this->formatLocation($location),
        ]);
    }
}
