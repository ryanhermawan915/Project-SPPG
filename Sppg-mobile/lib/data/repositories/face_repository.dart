import '../../core/constants/api_constants.dart';
import '../../core/services/api_client.dart';

class FaceCheckResult {
  final bool faceDetected;
  final int facesCount;
  final String? livenessStatus;

  const FaceCheckResult({
    required this.faceDetected,
    required this.facesCount,
    this.livenessStatus,
  });
}

class FaceRepository {
  FaceRepository._();

  /// POST /face/check
  /// Foto dikirim ke server, deteksi wajah dilakukan di sana
  /// (bukan di perangkat), jadi bisa dipakai di Android, iOS, Windows, dan web.
  static Future<FaceCheckResult> check(String photoPath) async {
    final data = await ApiClient.postMultipart(
      ApiConstants.faceCheck,
      fileField: 'photo',
      filePath: photoPath,
    );
    final map = data is Map ? data.cast<String, dynamic>() : <String, dynamic>{};
    return FaceCheckResult(
      faceDetected: map['face_detected'] == true,
      facesCount: (map['faces_count'] as num?)?.toInt() ?? 0,
      livenessStatus: map['liveness_status']?.toString(),
    );
  }
}
