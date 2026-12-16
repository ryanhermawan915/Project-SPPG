<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\SchoolLocation;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;

class SchoolLocationController extends Controller
{
    /**
     * GET /api/v1/admin/school-location
     * 404 jika belum dikonfigurasi → frontend pakai DEFAULT_LOCATION.
     */
    public function show()
    {
        $location = SchoolLocation::first();

        if (!$location) {
            return response()->json([
                'message' => 'School location not configured.',
            ], 404);
        }

        return response()->json([
            'data' => $this->transform($location),
        ]);
    }

    /**
     * PUT /api/v1/admin/school-location
     * Update atau buat data lokasi sekolah.
     */
    public function update(Request $request)
    {
        $validator = Validator::make($request->all(), [
            'name'          => 'required|string|max:255',
            'address'       => 'nullable|string|max:500',
            'latitude'      => 'required|numeric|between:-90,90',
            'longitude'     => 'required|numeric|between:-180,180',
            'radius_meters' => 'required|integer|min:1|max:100000',
            'is_active'     => 'sometimes|boolean',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'message' => 'Validation failed.',
                'errors'  => $validator->errors(),
            ], 422);
        }

        $data = $validator->validated();

        $location = SchoolLocation::first();

        if (!$location) {
            $location = new SchoolLocation();
            $data['is_active'] = $data['is_active'] ?? false;
        }

        $location->fill($data);
        $location->save();

        return response()->json([
            'message' => 'School location updated.',
            'data'    => $this->transform($location->fresh()),
        ]);
    }

    /**
     * Mapping model → JSON yang diharapkan frontend:
     * name, address, latitude, longitude, radius_meters, is_active.
     */
    private function transform(SchoolLocation $location): array
    {
        return [
            'id'            => $location->id,
            'name'          => $location->name,
            'address'       => $location->address,
            'latitude'      => (float) $location->latitude,
            'longitude'     => (float) $location->longitude,
            'radius_meters' => (int) $location->radius_meters,
            'is_active'     => (bool) $location->is_active,
            'created_at'    => $location->created_at,
            'updated_at'    => $location->updated_at,
        ];
    }
}