<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\AttendanceController;
use App\Http\Controllers\Api\V1\FaceController;
use App\Http\Controllers\Api\V1\SchoolAreaController;
use App\Http\Controllers\Api\V1\LeaveRequestController;
use App\Http\Controllers\Api\V1\DashboardController;

use App\Http\Controllers\Api\V1\Admin\EmployeeController;
use App\Http\Controllers\Api\V1\Admin\WorkScheduleController;
use App\Http\Controllers\Api\V1\Admin\AcademicPeriodController;
use App\Http\Controllers\Api\V1\Admin\SchoolLocationController;
use App\Http\Controllers\Api\V1\Admin\LeaveRequestController as AdminLeaveRequestController;
use App\Http\Controllers\Api\V1\Admin\AttendanceController as AdminAttendanceController;
use App\Http\Controllers\Api\V1\Admin\DashboardController as AdminDashboardController;
use App\Http\Controllers\Api\V1\Admin\AttendanceRecapController;


// =====================================================
// AUTHENTICATION
// =====================================================

Route::prefix('v1/auth')->group(function () {

    // Login
    Route::post('/login', [AuthController::class, 'login']);

    // Foto profil (nama file acak, hanya milik user terkait)
    Route::get('/profile-photo/{userId}/{filename}', [
        AuthController::class,
        'showProfilePhoto'
    ])->whereNumber('userId');

    Route::middleware('auth:sanctum')->group(function () {

        Route::get('/me', [AuthController::class, 'me']);

        Route::post('/profile-photo', [
            AuthController::class,
            'updateProfilePhoto'
        ]);
                
        Route::post('/change-password', [
            AuthController::class,
            'changePassword'
        ]);

        Route::post('/logout', [
            AuthController::class,
            'logout'
        ]);

        Route::post('/logout-all', [
            AuthController::class,
            'logoutAll'
        ]);

    });
});


// =====================================================
// ADMIN
// =====================================================

Route::prefix('v1/admin')
    ->middleware(['auth:sanctum', 'password.changed'])
    ->group(function () {

        // -------------------------------------------------
        // ADMIN DASHBOARD
        // -------------------------------------------------

        Route::get('/dashboard', [
            AdminDashboardController::class,
            'index'
        ]);

        Route::get('/dashboard/monthly-attendance', [
            AdminDashboardController::class,
            'monthlyAttendance'
        ]);


        // -------------------------------------------------
        // EMPLOYEE MANAGEMENT
        // -------------------------------------------------

        Route::post('/employees', [
            EmployeeController::class,
            'store'
        ]);

        Route::get('/employees', [
            EmployeeController::class,
            'index'
        ]);

        Route::get('/employees/{userId}', [
            EmployeeController::class,
            'show'
        ]);

        Route::put('/employees/{userId}', [
            EmployeeController::class,
            'update'
        ]);

        Route::patch('/employees/{userId}/deactivate', [
            EmployeeController::class,
            'deactivate'
        ]);

        Route::patch('/employees/{userId}/activate', [
            EmployeeController::class,
            'activate'
        ]);

        // HAPUS DATA PEGAWAI
        Route::delete('/employees/{userId}', [
            EmployeeController::class,
            'destroy'
        ]);


        // -------------------------------------------------
        // WORK SCHEDULES
        // -------------------------------------------------

        Route::get('/work-schedules', [
            WorkScheduleController::class,
            'index'
        ]);

        Route::post('/work-schedules', [
            WorkScheduleController::class,
            'store'
        ]);

        Route::get('/work-schedules/{id}', [
            WorkScheduleController::class,
            'show'
        ]);

        Route::put('/work-schedules/{id}', [
            WorkScheduleController::class,
            'update'
        ]);

        Route::patch('/work-schedules/{id}/activate', [
            WorkScheduleController::class,
            'activate'
        ]);

        Route::patch('/work-schedules/{id}/deactivate', [
            WorkScheduleController::class,
            'deactivate'
        ]);


        // -------------------------------------------------
        // ACADEMIC PERIODS
        // -------------------------------------------------

        Route::get('/academic-periods', [
            AcademicPeriodController::class,
            'index'
        ]);

        Route::post('/academic-periods', [
            AcademicPeriodController::class,
            'store'
        ]);

        Route::get('/academic-periods/{id}', [
            AcademicPeriodController::class,
            'show'
        ]);

        Route::put('/academic-periods/{id}', [
            AcademicPeriodController::class,
            'update'
        ]);

        Route::patch('/academic-periods/{id}/activate', [
            AcademicPeriodController::class,
            'activate'
        ]);

        Route::patch('/academic-periods/{id}/deactivate', [
            AcademicPeriodController::class,
            'deactivate'
        ]);


        // -------------------------------------------------
        // SCHOOL LOCATION
        // -------------------------------------------------

        Route::get('/school-location', [
            SchoolLocationController::class,
            'show'
        ]);

        Route::put('/school-location', [
            SchoolLocationController::class,
            'update'
        ]);


        // -------------------------------------------------
        // ADMIN LEAVE REQUESTS
        // -------------------------------------------------

        Route::prefix('leave-requests')->group(function () {

            Route::get('/', [
                AdminLeaveRequestController::class,
                'index'
            ]);

            Route::get('/{id}', [
                AdminLeaveRequestController::class,
                'show'
            ]);

            Route::patch('/{id}/approve', [
                AdminLeaveRequestController::class,
                'approve'
            ]);

            Route::patch('/{id}/reject', [
                AdminLeaveRequestController::class,
                'reject'
            ]);

            Route::get('/{id}/attachment', [
                AdminLeaveRequestController::class,
                'downloadAttachment'
            ]);

        });


        // -------------------------------------------------
        // ADMIN ATTENDANCE
        // -------------------------------------------------

        Route::prefix('attendances')->group(function () {

            Route::get('/', [
                AdminAttendanceController::class,
                'index'
            ]);

            Route::get('/{id}', [
                AdminAttendanceController::class,
                'show'
            ]);

            Route::patch('/{id}/status', [
                AdminAttendanceController::class,
                'updateStatus'
            ]);

        });


        // -------------------------------------------------
        // ADMIN ATTENDANCE RECAP
        // -------------------------------------------------

        Route::get('/attendance-recap', [
            AttendanceRecapController::class,
            'index'
        ]);


        // -------------------------------------------------
        // EMPLOYEE FACE IMAGES
        // -------------------------------------------------

        Route::post(
            '/employees/{userId}/face-images',
            [EmployeeController::class, 'uploadFaceImages']
        );

        Route::get(
            '/employees/{userId}/face-images/{imageId}',
            [EmployeeController::class, 'showFaceImage']
        );

        Route::delete(
            '/employees/{userId}/face-images/{imageId}',
            [EmployeeController::class, 'deleteFaceImage']
        );

    });


// =====================================================
// ATTENDANCE (EMPLOYEE)
// =====================================================

Route::prefix('v1/attendance')
    ->middleware(['auth:sanctum', 'password.changed'])
    ->group(function () {

        Route::post('/check-in', [
            AttendanceController::class,
            'checkIn'
        ]);

        Route::post('/check-out', [
            AttendanceController::class,
            'checkOut'
        ]);

        Route::get('/today', [
            AttendanceController::class,
            'today'
        ]);

        Route::get('/history', [
            AttendanceController::class,
            'history'
        ]);

    });


// =====================================================
// LEAVE REQUESTS (EMPLOYEE)
// =====================================================

Route::prefix('v1/leave-requests')
    ->middleware(['auth:sanctum', 'password.changed'])
    ->group(function () {

        Route::post('/', [
            LeaveRequestController::class,
            'store'
        ]);

        Route::get('/', [
            LeaveRequestController::class,
            'index'
        ]);

        Route::get('/{id}', [
            LeaveRequestController::class,
            'show'
        ]);

    });


// =====================================================
// SCHOOL LOCATION (EMPLOYEE)
// =====================================================

Route::prefix('v1/school-location')
    ->middleware(['auth:sanctum', 'password.changed'])
    ->group(function () {

        Route::get('/', [
            SchoolAreaController::class,
            'show'
        ]);

    });


// =====================================================
// FACE CHECK (EMPLOYEE)
// =====================================================

Route::prefix('v1/face')
    ->middleware(['auth:sanctum', 'password.changed'])
    ->group(function () {

        Route::post('/check', [
            FaceController::class,
            'check'
        ]);

    });


// =====================================================
// DASHBOARD (EMPLOYEE)
// =====================================================

Route::middleware(['auth:sanctum', 'password.changed'])
    ->group(function () {

        // Dashboard utama employee
        Route::get('/v1/dashboard', [
            DashboardController::class,
            'index'
        ]);

        // Statistik presensi bulanan employee
        Route::get('/v1/dashboard/monthly-attendance', [
            DashboardController::class,
            'monthlyAttendance'
        ]);

    });
