/// Semua alamat API ada di sini. Ubah [baseUrl] sesuai server backend.
class ApiConstants {
  ApiConstants._();

  /// Emulator Android: pakai 10.0.2.2 untuk mengakses localhost komputer.
  /// HP asli: pakai IP komputer (contoh http://192.168.1.10:8000) atau domain server.
  ///
  /// Bisa diganti tanpa mengedit file ini, misalnya untuk HP asli:
  /// flutter run --dart-define=API_BASE_URL=http://192.168.20.62:8000
  static const String baseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'http://10.0.2.2:8000',
  );
  static const String prefix = '/api/v1';

  // A. Auth
  static const String login = '/auth/login';
  static const String me = '/auth/me';
  static const String changePassword = '/auth/change-password';
  static const String logout = '/auth/logout';

  // G. Presensi pegawai
  static const String checkIn = '/attendance/check-in';
  static const String checkOut = '/attendance/check-out';
  static const String attendanceToday = '/attendance/today';
  static const String attendanceHistory = '/attendance/history';

  // I. Pengajuan izin dan sakit
  static const String leaveRequests = '/leave-requests';

  // J. Dashboard
  static const String dashboard = '/dashboard';

  // K. Cek wajah (diproses server)
  static const String faceCheck = '/face/check';

  // L. Lokasi sekolah (titik dan radius area presensi dari server)
  static const String schoolLocation = '/school-location';
}
