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
     * Cek apakah foto berisi satu wajah yang jelas dan asli.
     * Tidak mencocokkan identitas dan tidak menyimpan apa pun.
     */
    public function check(Request $request): JsonResponse
    {
        $request->validate([
            'photo' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:8192'],
        ]);

        $result = $this->faceService->inspect($request->file('photo'));

        return response()->json([
            'message' => 'Foto berhasil diperiksa.',
            'data' => [
                'face_detected' => $result['valid'],
                'faces_count' => $result['faces_count'],
                'liveness_status' => $result['liveness_status'],
                'detail' => $result['message'],
            ],
        ]);
    }
}
