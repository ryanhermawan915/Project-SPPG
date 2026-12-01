<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AuthPasswordTest extends TestCase
{
    use RefreshDatabase;

    private function createEmployee(): User
    {
        return User::factory()->create([
            'role' => 'employee',
            'account_status' => 'active',
            'password' => 'PasswordSementara123!',
            'must_change_password' => true,
        ]);
    }

    private function loginAs(User $user): string
    {
        $response = $this->postJson('/api/v1/auth/login', [
            'email' => $user->email,
            'password' => 'PasswordSementara123!',
        ]);

        $response->assertOk();

        $token = $response->json('access_token');

        $this->assertIsString($token);

        return $token;
    }

    public function test_employee_can_login_with_temporary_password(): void
    {
        $user = $this->createEmployee();

        $response = $this->postJson('/api/v1/auth/login', [
            'email' => $user->email,
            'password' => 'PasswordSementara123!',
        ]);

        $response->assertOk()
            ->assertJsonPath('user.must_change_password', true)
            ->assertJsonPath('user.account_status', 'active')
            ->assertJsonStructure([
                'access_token',
                'token_type',
                'user',
            ]);
    }

    public function test_employee_cannot_access_dashboard_before_changing_password(): void
    {
        $user = $this->createEmployee();
        $token = $this->loginAs($user);

        $this->withToken($token)
            ->getJson('/api/v1/dashboard')
            ->assertForbidden()
            ->assertJsonPath('must_change_password', true);
    }

    public function test_employee_can_access_me_before_changing_password(): void
    {
        $user = $this->createEmployee();
        $token = $this->loginAs($user);

        $this->withToken($token)
            ->getJson('/api/v1/auth/me')
            ->assertOk()
            ->assertJsonPath('data.must_change_password', true);
    }

    public function test_employee_can_change_temporary_password(): void
    {
        $user = $this->createEmployee();
        $token = $this->loginAs($user);

        $this->withToken($token)
            ->postJson('/api/v1/auth/change-password', [
                'current_password' => 'PasswordSementara123!',
                'new_password' => 'PasswordBaru123!',
                'new_password_confirmation' => 'PasswordBaru123!',
            ])
            ->assertOk()
            ->assertJsonPath('must_change_password', false);

        $user->refresh();

        $this->assertFalse($user->must_change_password);
        $this->assertTrue(Hash::check('PasswordBaru123!', $user->password));
        $this->assertNotNull($user->password_changed_at);
    }

    public function test_employee_cannot_change_password_with_wrong_current_password(): void
    {
        $user = $this->createEmployee();
        $token = $this->loginAs($user);

        $this->withToken($token)
            ->postJson('/api/v1/auth/change-password', [
                'current_password' => 'PasswordSalah123!',
                'new_password' => 'PasswordBaru123!',
                'new_password_confirmation' => 'PasswordBaru123!',
            ])
            ->assertUnprocessable()
            ->assertJsonPath('message', 'Password saat ini tidak sesuai.');
    }


    public function test_employee_cannot_reuse_current_password(): void
    {
        $user = $this->createEmployee();
        $token = $this->loginAs($user);

        $this->withToken($token)
            ->postJson('/api/v1/auth/change-password', [
                'current_password' => 'PasswordSementara123!',
                'new_password' => 'PasswordSementara123!',
                'new_password_confirmation' => 'PasswordSementara123!',
            ])
            ->assertUnprocessable()
            ->assertJsonPath(
                'message',
                'Password baru harus berbeda dari password saat ini.'
            );
    }

    public function test_employee_cannot_use_password_shorter_than_eight_characters(): void
    {
        $user = $this->createEmployee();
        $token = $this->loginAs($user);

        $this->withToken($token)
            ->postJson('/api/v1/auth/change-password', [
                'current_password' => 'PasswordSementara123!',
                'new_password' => '1234567',
                'new_password_confirmation' => '1234567',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('new_password');
    }

    public function test_inactive_employee_cannot_login(): void
    {
        $user = $this->createEmployee();

        $user->update([
            'account_status' => 'inactive',
        ]);

        $this->postJson('/api/v1/auth/login', [
            'email' => $user->email,
            'password' => 'PasswordSementara123!',
        ])
            ->assertForbidden()
            ->assertJsonPath(
                'message',
                'Akun sedang dinonaktifkan.'
            )
            ->assertJsonPath('account_status', 'inactive');
    }
}

