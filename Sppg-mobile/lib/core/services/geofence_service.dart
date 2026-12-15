import 'package:geolocator/geolocator.dart';

import '../constants/api_constants.dart';
import 'api_client.dart';

class GeofenceResult {
  final bool isInside;
  final double distanceMeters;
  final double? userLat;
  final double? userLng;
  final String? errorMessage;

  GeofenceResult({
    required this.isInside,
    required this.distanceMeters,
    this.userLat,
    this.userLng,
    this.errorMessage,
  });
}

/// Titik pusat dan radius area presensi.
class SchoolArea {
  final double latitude;
  final double longitude;
  final double radiusMeters;

  const SchoolArea({
    required this.latitude,
    required this.longitude,
    required this.radiusMeters,
  });
}

class GeofenceService {
  /// Titik sekolah diambil dari server. Nilainya diatur admin di
  /// "Pengaturan Lokasi Presensi", jadi tidak ditulis tetap di aplikasi.
  static Future<SchoolArea> _loadSchoolArea() async {
    final data = await ApiClient.get(ApiConstants.schoolLocation);
    final map = data is Map ? data : <dynamic, dynamic>{};

    final lat = double.tryParse('${map['latitude']}');
    final lng = double.tryParse('${map['longitude']}');
    final radius = double.tryParse('${map['radius_meters']}');

    if (lat == null || lng == null || radius == null) {
      throw const ApiException('Data lokasi sekolah dari server tidak lengkap.');
    }
    return SchoolArea(latitude: lat, longitude: lng, radiusMeters: radius);
  }

  /// Cek apakah user berada dalam radius sekolah
  static Future<GeofenceResult> checkLocation() async {
    try {
      // 1. Ambil titik sekolah dari server
      final area = await _loadSchoolArea();

      // 2. Cek service lokasi aktif?
      final serviceEnabled = await Geolocator.isLocationServiceEnabled();
      if (!serviceEnabled) {
        return GeofenceResult(
          isInside: false,
          distanceMeters: -1,
          errorMessage: 'Layanan lokasi (GPS) tidak aktif. Aktifkan GPS terlebih dahulu.',
        );
      }

      // 3. Cek permission
      LocationPermission permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
        if (permission == LocationPermission.denied) {
          return GeofenceResult(
            isInside: false,
            distanceMeters: -1,
            errorMessage: 'Izin lokasi ditolak. Aplikasi butuh izin lokasi untuk presensi.',
          );
        }
      }

      if (permission == LocationPermission.deniedForever) {
        return GeofenceResult(
          isInside: false,
          distanceMeters: -1,
          errorMessage: 'Izin lokasi ditolak permanen. Buka Settings untuk mengaktifkan.',
        );
      }

      // 4. Ambil posisi user
      final position = await Geolocator.getCurrentPosition(
        desiredAccuracy: LocationAccuracy.high,
      ).timeout(
        const Duration(seconds: 15),
        onTimeout: () => throw Exception('Timeout mendapatkan lokasi'),
      );

      // 5. Hitung jarak ke sekolah
      final distance = Geolocator.distanceBetween(
        position.latitude,
        position.longitude,
        area.latitude,
        area.longitude,
      );

      return GeofenceResult(
        isInside: distance <= area.radiusMeters,
        distanceMeters: distance,
        userLat: position.latitude,
        userLng: position.longitude,
      );
    } on ApiException catch (e) {
      return GeofenceResult(
        isInside: false,
        distanceMeters: -1,
        errorMessage: e.message,
      );
    } catch (e) {
      return GeofenceResult(
        isInside: false,
        distanceMeters: -1,
        errorMessage: 'Gagal cek lokasi: ${e.toString()}',
      );
    }
  }

  /// Jarak manusiawi: "150 m" atau "1.2 km"
  static String formatDistance(double meters) {
    if (meters < 0) return '-';
    if (meters < 1000) return '${meters.toStringAsFixed(0)} m';
    return '${(meters / 1000).toStringAsFixed(2)} km';
  }
}
