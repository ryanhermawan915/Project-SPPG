import '../../core/constants/api_constants.dart';
import '../../core/services/api_client.dart';
import '../../core/utils/json_helper.dart';
import '../models/message_model.dart';

class LeaveRepository {
  LeaveRepository._();

  /// GET /leave-requests
  static Future<List<MessageModel>> list() async {
    final data = await ApiClient.get(ApiConstants.leaveRequests);
    return asList(data)
        .whereType<Map>()
        .map((e) => MessageModel.fromJson(e.cast<String, dynamic>()))
        .toList();
  }

  /// POST /leave-requests
  ///
  /// Backend memakai: request_type (permission|sick), start_date, end_date
  /// (format yyyy-MM-dd), dan reason. Kolom "subject" tidak ada, jadi subjek
  /// digabung ke baris pertama "reason" (dipisah lagi saat ditampilkan).
  static Future<void> create({
    required MessageType type,
    required String subject,
    required String description,
    required DateTime startDate,
    required DateTime endDate,
  }) async {
    String fmt(DateTime d) => '${d.year.toString().padLeft(4, '0')}-'
        '${d.month.toString().padLeft(2, '0')}-'
        '${d.day.toString().padLeft(2, '0')}';

    await ApiClient.post(ApiConstants.leaveRequests, body: {
      'request_type': type == MessageType.izin ? 'permission' : 'sick',
      'start_date': fmt(startDate),
      'end_date': fmt(endDate),
      'reason': '$subject\n$description',
    });
  }

  /// GET /leave-requests/{id}
  static Future<MessageModel> detail(String id) async {
    final data = await ApiClient.get('${ApiConstants.leaveRequests}/$id');
    return MessageModel.fromJson(
        data is Map<String, dynamic> ? data : <String, dynamic>{});
  }
}
