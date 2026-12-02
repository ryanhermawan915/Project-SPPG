import '../../core/constants/api_constants.dart';
import '../../core/services/api_client.dart';
import '../models/dashboard_model.dart';

class DashboardRepository {
  DashboardRepository._();

  /// GET /dashboard
  static Future<DashboardModel> get() async {
    final data = await ApiClient.get(ApiConstants.dashboard);
    return DashboardModel.fromJson(
        data is Map<String, dynamic> ? data : <String, dynamic>{});
  }
}
