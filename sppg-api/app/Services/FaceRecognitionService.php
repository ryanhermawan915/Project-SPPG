<?php

namespace App\Services;

use App\Exceptions\FaceServiceException;
use App\Models\FaceProfile;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\Client\Response;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;

/**
 * Penghubung ke API SPPG Face Recognition (Flask, app.py).
 * Endpoint yang dipakai: POST /api/verify dan POST /api/enroll.
 * (Pendaftaran wajah oleh admin ada di EmployeeController.)
 */
class FaceRecognitionService
{
    /**
     * Cocokkan foto presensi dengan embedding referensi pegawai.
     * Hasil mengikuti respons API: matched, reason, message, similarity,
     * liveness_status, liveness_score, dan seterusnya.
     */
    public function verify(UploadedFile $image, array $referenceEmbedding): array
    {
        try {
            $response = $this->request()
                ->attach(
                    'image',
                    file_get_contents($image->getRealPath()),
                    $image->getClientOriginalName() ?: 'photo.jpg'
                )
                ->post($this->url('/api/verify'), [
                    'reference_embeddings' => json_encode($referenceEmbedding),
                ]);
        } catch (ConnectionException $e) {
            throw $this->unavailable();
        }

        return $this->parse($response);
    }

    /**
     * Periksa satu foto: ada satu wajah yang jelas dan asli?
     * Memakai /api/enroll dengan satu gambar, tanpa menyimpan apa pun.
     */
    public function inspect(UploadedFile $image): array
    {
        try {
            $response = $this->request()
                ->attach(
                    'images',
                    file_get_contents($image->getRealPath()),
                    $image->getClientOriginalName() ?: 'photo.jpg'
                )
                ->post($this->url('/api/enroll'));
        } catch (ConnectionException $e) {
            throw $this->unavailable();
        }

        $item = $this->parse($response)['data']['items'][0] ?? [];

        $message = $item['message'] ?? null;
        $valid = (bool) ($item['valid'] ?? false);
        $reason = $item['reason'] ?? null;
        $multiple = is_string($message)
            && str_contains(strtolower($message), 'lebih dari satu');

        // Wajah ditemukan tapi gagal liveness tetap dihitung "satu wajah"
        $oneFace = $valid || $reason === 'spoof_detected';

        return [
            'valid' => $valid,
            'face_detected' => $oneFace,
            'faces_count' => $multiple ? 2 : ($oneFace ? 1 : 0),
            'liveness_status' => $item['liveness_status'] ?? null,
            'message' => $message,
        ];
    }

    /**
     * Baca embedding referensi (512 angka) yang disimpan terenkripsi
     * saat admin mendaftarkan wajah. Null jika tidak ada atau rusak.
     */
    public function referenceEmbedding(FaceProfile $profile): ?array
    {
        if (empty($profile->reference_path)) {
            return null;
        }

        $disk = Storage::disk('private');

        if (! $disk->exists($profile->reference_path)) {
            return null;
        }

        try {
            $decoded = json_decode(
                Crypt::decryptString($disk->get($profile->reference_path)),
                true,
                512,
                JSON_THROW_ON_ERROR
            );
        } catch (\Throwable $e) {
            return null;
        }

        return is_array($decoded) && count($decoded) === 512 ? $decoded : null;
    }

    private function request(): PendingRequest
    {
        return Http::withHeaders([
                'X-API-KEY' => (string) config('services.face_recognition.api_key'),
            ])
            ->acceptJson()
            ->timeout((int) config('services.face_recognition.timeout', 120));
    }

    private function url(string $path): string
    {
        return rtrim((string) config('services.face_recognition.url'), '/') . $path;
    }

    private function parse(Response $response): array
    {
        if ($response->status() === 401) {
            throw new FaceServiceException(
                'Kunci API layanan wajah tidak cocok. Samakan FACE_API_KEY di Laravel dan di Python.'
            );
        }

        if (! $response->successful()) {
            throw new FaceServiceException(
                $response->json('message')
                    ?: 'Layanan pengenalan wajah bermasalah (kode ' . $response->status() . ').'
            );
        }

        return (array) $response->json();
    }

    private function unavailable(): FaceServiceException
    {
        return new FaceServiceException(
            'Layanan pengenalan wajah tidak dapat dihubungi. Pastikan app.py sedang berjalan.'
        );
    }
}
