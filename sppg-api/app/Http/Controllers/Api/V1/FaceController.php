<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Services\FaceRecognitionService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class FaceController extends Controller
{
    public function __construct(protected FaceRecognitionService $faceService)
    {
    }

    /**
     * Cek apakah foto berisi satu wajah yang jelas.
     * Tidak mencocokkan identitas dan tidak menyimpan apa pun.
     */
    public function check(Request $request): JsonResponse
    {
        $request->validate([
            'photo' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:8192'],
        ]);

        $result = $this->faceService->embed($request->file('photo'));

        $count = (int) ($result['faces_count'] ?? 0);

        return response()->json([
            'message' => 'Foto berhasil diperiksa.',
            'data' => [
                'face_detected' => (bool) ($result['face_detected'] ?? false),
                'faces_count' => $count,
                'liveness_status' => $result['liveness_status'] ?? null,
                'liveness_score' => $result['liveness_score'] ?? null,
            ],
        ]);
    }
}
