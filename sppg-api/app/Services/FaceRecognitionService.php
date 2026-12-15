<?php

namespace App\Services;

use App\Exceptions\FaceServiceException;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Http\Client\Response;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;

/**
 * Penghubung ke layanan SPPG Face Recognition (FastAPI).
 * Aplikasi mobile tidak memanggil layanan ini langsung.
 */
class FaceRecognitionService
{
    /**
     * Foto -> embedding wajah.
     */
    public function embed(UploadedFile $image): array
    {
        try {
            $response = $this->request($image)->post($this->url('/embed'));
        } catch (ConnectionException $e) {
            throw $this->unavailable();
        }

        return $this->parse($response);
    }

    /**
     * Foto presensi dibandingkan dengan daftar embedding terdaftar.
     */
    public function verify(UploadedFile $image, array $embeddings): array
    {
        try {
            $response = $this->request($image)->post($this->url('/verify'), [
                'embeddings' => json_encode($embeddings),
                'threshold' => config('services.face.threshold'),
            ]);
        } catch (ConnectionException $e) {
            throw $this->unavailable();
        }

        return $this->parse($response);
    }

    private function request(UploadedFile $image): PendingRequest
    {
        return Http::withHeaders(['X-API-Key' => (string) config('services.face.key')])
            ->acceptJson()
            ->timeout((int) config('services.face.timeout', 60))
            ->attach(
                'image',
                file_get_contents($image->getRealPath()),
                $image->getClientOriginalName() ?: 'photo.jpg'
            );
    }

    private function url(string $path): string
    {
        return rtrim((string) config('services.face.url'), '/') . $path;
    }

    private function parse(Response $response): array
    {
        if (! $response->successful()) {
            throw new FaceServiceException(
                'Layanan pengenalan wajah bermasalah (kode ' . $response->status() . ').'
            );
        }

        return (array) $response->json();
    }

    private function unavailable(): FaceServiceException
    {
        return new FaceServiceException(
            'Layanan pengenalan wajah tidak dapat dihubungi. Coba lagi beberapa saat.'
        );
    }
}
