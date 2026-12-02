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
  static Future<void> create({
    required MessageType type,
    required String subject,
    required String description,
  }) async {
    await ApiClient.post(ApiConstants.leaveRequests, body: {
      'type': type == MessageType.izin ? 'izin' : 'sakit',
      'subject': subject,
      'description': description,
    });
  }

  /// GET /leave-requests/{id}
  static Future<MessageModel> detail(String id) async {
    final data = await ApiClient.get('${ApiConstants.leaveRequests}/$id');
    return MessageModel.fromJson(
        data is Map<String, dynamic> ? data : <String, dynamic>{});
  }
}
