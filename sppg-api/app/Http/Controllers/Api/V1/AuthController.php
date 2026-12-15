<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    /**
     * Login pegawai atau admin yang sudah aktif.
     */
    public function login(Request $request): JsonResponse
    {
        // Login bisa memakai email (aplikasi admin) atau NIP (aplikasi mobile)
        $validated = $request->validate([
            'email' => 'required_without:nip|nullable|email',
            'nip' => 'required_without:email|nullable|string|max:50',
            'password' => 'required|string',
            'device_name' => 'nullable|string|max:100',
        ]);

        if (! empty($validated['nip'])) {
            $user = User::whereHas('employeeProfile', function ($query) use ($validated) {
                $query->where('employee_number', trim($validated['nip']));
            })->first();
        } else {
            $user = User::where('email', strtolower(trim($validated['email'])))->first();
        }

        if (! $user || ! Hash::check(
            $validated['password'],
            $user->password
        )) {
            return response()->json([
                'message' => 'Email atau password tidak sesuai.',
            ], 401);
        }

        if ($user->account_status !== 'active') {
            return response()->json([
                'message' => 'Akun sedang dinonaktifkan.',
                'account_status' => $user->account_status,
            ], 403);
        }

        $token = $user->createToken(
            $validated['device_name'] ?? 'sppg-mobile'
        )->plainTextToken;

        $profile = $user->employeeProfile;

        return response()->json([
            'message' => 'Login berhasil.',
            'token_type' => 'Bearer',
            'access_token' => $token,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'is_face_registered' => (bool) $user->faceProfile?->is_active,
                'account_status' => $user->account_status,
                'must_change_password' => $user->must_change_password,
                'employee_profile' => $profile ? [
                    'employee_number' => $profile->employee_number,
                    'position' => $profile->position,
                    'phone' => $profile->phone,
                    'address' => $profile->address,
                ] : null,
            ],
        ]);
    }

    /**
     * Mengambil data pengguna yang sedang login.
     */
    public function me(Request $request): JsonResponse
    {
        $user = $request->user();
        $profile = $user->employeeProfile;

        return response()->json([
            'data' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'is_face_registered' => (bool) $user->faceProfile?->is_active,
                'account_status' => $user->account_status,
                'must_change_password' => $user->must_change_password,
                'employee_profile' => $profile ? [
                    'employee_number' => $profile->employee_number,
                    'position' => $profile->position,
                    'phone' => $profile->phone,
                    'address' => $profile->address,
                ] : null,
            ],
        ]);
    }

        /**
     * Mengganti password sementara atau password akun.
     */
    public function changePassword(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'current_password' => 'required|string',
            'new_password' => 'required|string|min:8|confirmed',
        ]);

        $user = $request->user();

        if (! Hash::check($validated['current_password'], $user->password)) {
            return response()->json([
                'message' => 'Password saat ini tidak sesuai.',
            ], 422);
        }

        if (Hash::check($validated['new_password'], $user->password)) {
            return response()->json([
                'message' => 'Password baru harus berbeda dari password saat ini.',
            ], 422);
        }

        $user->password = $validated['new_password'];
        $user->must_change_password = false;
        $user->password_changed_at = now();
        $user->save();

        return response()->json([
            'message' => 'Password berhasil diperbarui.',
            'must_change_password' => false,
        ]);
    }

    /**
     * Menghapus token yang digunakan saat logout.
     */
    public function logout(Request $request): JsonResponse
    {
        $request->user()->currentAccessToken()?->delete();

        return response()->json([
            'message' => 'Logout berhasil.',
        ]);
    }

    public function logoutAll(Request $request): JsonResponse
    {
        $request->user()->tokens()->delete();

        return response()->json([
            'message' => 'Semua sesi berhasil diakhiri.',
        ]);
    }
}
