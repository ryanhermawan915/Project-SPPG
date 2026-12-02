<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

class AdminUserSeeder extends Seeder
{
    public function run(): void
    {
        User::updateOrCreate(
            ['email' => 'admin@sppg.local'],
            [
                'name' => 'Administrator SPPG',
                'password' => 'AdminSPPG123!',
                'role' => 'admin',
                'account_status' => 'active',
                'must_change_password' => false,
            ]
        );
    }
}
