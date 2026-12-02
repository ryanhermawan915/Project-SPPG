import '../../core/constants/api_constants.dart';
import '../../core/services/api_client.dart';
import '../../core/utils/json_helper.dart';
import '../models/attendance_model.dart';

class AttendanceRepository {
  AttendanceRepository._();

  /// POST /attendance/check-in (foto wajah + koordinat)
  static Future<AttendanceModel?> checkIn({
    required String photoPath,
    required double latitude,
    required double longitude,
  }) {
    return _submit(ApiConstants.checkIn, photoPath, latitude, longitude);
  }

  /// POST /attendance/check-out (foto wajah + koordinat)
  static Future<AttendanceModel?> checkOut({
    required String photoPath,
    required double latitude,
    required double longitude,
  }) {
    return _submit(ApiConstants.checkOut, photoPath, latitude, longitude);
  }

  static Future<AttendanceModel?> _submit(
    String path,
    String photoPath,
    double latitude,
    double longitude,
  ) async {
    final data = await ApiClient.postMultipart(
      path,
      fields: {
        'latitude': latitude.toString(),
        'longitude': longitude.toString(),
      },
      fileField: 'photo',
      filePath: photoPath,
    );
    return data is Map<String, dynamic> && data.isNotEmpty
        ? AttendanceModel.fromJson(data)
        : null;
  }

  /// GET /attendance/today. Null kalau hari ini belum ada presensi.
  static Future<AttendanceModel?> today() async {
    final data = await ApiClient.get(ApiConstants.attendanceToday);
    return data is Map<String, dynamic> && data.isNotEmpty
        ? AttendanceModel.fromJson(data)
        : null;
  }

  /// GET /attendance/history, bisa difilter satu tanggal.
  static Future<List<AttendanceModel>> history({DateTime? date}) async {
    final data = await ApiClient.get(
      ApiConstants.attendanceHistory,
      query: date == null ? null : {'date': formatApiDate(date)},
    );
    return asList(data)
        .whereType<Map>()
        .map((e) => AttendanceModel.fromJson(e.cast<String, dynamic>()))
        .toList();
  }
}
