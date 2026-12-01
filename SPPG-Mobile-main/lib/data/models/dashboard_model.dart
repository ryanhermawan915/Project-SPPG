import '../../core/utils/json_helper.dart';

/// Hasil GET /dashboard.
class DashboardModel {
  /// Persentase kehadiran Jan-Des (12 angka, 0-100).
  final List<int> chartData;
  final String semester;
  final String tahunAjaran;

  DashboardModel({
    required this.chartData,
    required this.semester,
    required this.tahunAjaran,
  });

  factory DashboardModel.fromJson(Map<String, dynamic> json) {
    final raw = pick(json, [
      'attendance_chart',
      'monthly_attendance',
      'chart',
      'grafik_kehadiran',
    ]);

    // Dukung dua bentuk: [100, 50, ...] atau [{"month": 1, "percentage": 100}, ...]
    final values = List<int>.filled(12, 0);
    if (raw is List) {
      for (var i = 0; i < raw.length && i < 12; i++) {
        final item = raw[i];
        if (item is num) {
          values[i] = item.round();
        } else if (item is Map) {
          final m = item.cast<String, dynamic>();
          final month = pick(m, ['month', 'bulan']);
          final pct = pick(m, ['percentage', 'persentase', 'value']);
          final idx = (month is num ? month.toInt() : i + 1) - 1;
          if (idx >= 0 && idx < 12 && pct is num) values[idx] = pct.round();
        }
      }
    }

    return DashboardModel(
      chartData: values,
      semester: pickString(json, ['semester'], fallback: '-'),
      tahunAjaran:
          pickString(json, ['academic_year', 'tahun_ajaran'], fallback: '-'),
    );
  }
}
