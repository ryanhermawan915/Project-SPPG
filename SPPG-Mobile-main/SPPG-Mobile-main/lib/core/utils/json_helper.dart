/// Helper kecil untuk membaca JSON dari backend.
/// Mencoba beberapa nama key (snake_case / Bahasa Indonesia) supaya
/// gampang disesuaikan kalau nama field di backend berbeda.
dynamic pick(Map<String, dynamic> json, List<String> keys) {
  for (final k in keys) {
    final v = json[k];
    if (v != null) return v;
  }
  return null;
}

String pickString(Map<String, dynamic> json, List<String> keys,
    {String fallback = ''}) {
  final v = pick(json, keys);
  return v == null ? fallback : v.toString();
}

/// Membaca tanggal/jam. Mendukung "2026-10-06T06:54:38", "2026-10-06 06:54:38"
/// dan jam saja "06:54:38" (digabung dengan [baseDate]).
DateTime? parseDateTime(dynamic value, {DateTime? baseDate}) {
  if (value == null) return null;
  final s = value.toString().trim();
  if (s.isEmpty) return null;

  final timeOnly = RegExp(r'^(\d{1,2}):(\d{2})(?::(\d{2}))?$').firstMatch(s);
  if (timeOnly != null) {
    final base = baseDate ?? DateTime.now();
    return DateTime(
      base.year,
      base.month,
      base.day,
      int.parse(timeOnly.group(1)!),
      int.parse(timeOnly.group(2)!),
      int.parse(timeOnly.group(3) ?? '0'),
    );
  }
  final parsed = DateTime.tryParse(s);
  return parsed?.toLocal();
}

String formatApiDate(DateTime d) {
  final m = d.month.toString().padLeft(2, '0');
  final day = d.day.toString().padLeft(2, '0');
  return '${d.year}-$m-$day';
}

/// Kalau data berupa list langsung, atau dibungkus (misal pagination: {data: [...]}).
List<dynamic> asList(dynamic data) {
  if (data is List) return data;
  if (data is Map) {
    for (final k in ['data', 'items', 'results']) {
      final v = data[k];
      if (v is List) return v;
    }
  }
  return const [];
}
