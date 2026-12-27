
/// Semua alamat API aplikasi SPPG.
/// Backend menggunakan Laravel.
class ApiConstants {
  ApiConstants._();

  /// Base URL backend Laravel.
  ///
  /// Google Chrome / Flutter Web:
  /// http://127.0.0.1:8000
  ///
  /// Android Emulator:
  /// http://10.0.2.2:8000
  ///
  /// HP Android asli:
  /// http://IP-KOMPUTER:8000
  ///
  /// Bisa diganti melalui:
  /// flutter run --dart-define=API_BASE_URL=http://127.0.0.1:8000

  static const String baseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'http://127.0.0.1:8000',
  );

  /// Prefix API Laravel
  static const String prefix = '/api/v1';

  /// URL dasar API
  static String get apiUrl => '$baseUrl$prefix';

  // ==========================================
  // A. AUTHENTICATION
  // ==========================================

  static const String login = '/auth/login';
  static const String me = '/auth/me';
  static const String changePassword = '/auth/change-password';
  static const String logout = '/auth/logout';
   static const String profilePhoto = '/auth/profile-photo';

  // ==========================================
  // B. PRESENSI PEGAWAI
  // ==========================================

  static const String checkIn = '/attendance/check-in';
  static const String checkOut = '/attendance/check-out';
  static const String attendanceToday = '/attendance/today';
  static const String attendanceHistory = '/attendance/history';

  // ==========================================
  // C. PENGAJUAN IZIN DAN SAKIT
  // ==========================================

  static const String leaveRequests = '/leave-requests';

  // ==========================================
  // D. DASHBOARD
  // ==========================================

  static const String dashboard = '/dashboard';

  // ==========================================
  // E. FACE RECOGNITION
  // ==========================================

  static const String faceCheck = '/face/check';

  // ==========================================
  // F. LOKASI SEKOLAH
  // ==========================================

  static const String schoolLocation = '/school-location';
}
