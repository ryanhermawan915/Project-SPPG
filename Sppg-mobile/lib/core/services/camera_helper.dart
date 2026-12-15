import 'package:camera/camera.dart';

/// Membuka dan melepas kamera dengan aman.
class CameraHelper {
  CameraHelper._();

  /// Membuka kamera. Semua kamera dicoba satu per satu sampai ada yang berhasil:
  /// kamera depan dulu, lalu kamera lain, dan kamera inframerah (IR, biasanya
  /// untuk Windows Hello, tidak bisa dipakai browser) paling akhir.
  /// Tiap kamera dicoba dengan resolusi medium lalu low. Controller yang gagal
  /// selalu dilepas supaya kamera tidak "terkunci" untuk percobaan berikutnya.
  static Future<CameraController> open() async {
    final cameras = await availableCameras();
    if (cameras.isEmpty) {
      throw CameraException('noCamera', 'Kamera tidak ditemukan.');
    }

    final irPattern = RegExp(r'\bIR\b|infrared', caseSensitive: false);
    bool isIr(CameraDescription c) => irPattern.hasMatch(c.name);
    bool isFront(CameraDescription c) =>
        c.lensDirection == CameraLensDirection.front;

    final candidates = <CameraDescription>[
      ...cameras.where((c) => !isIr(c) && isFront(c)),
      ...cameras.where((c) => !isIr(c) && !isFront(c)),
      ...cameras.where(isIr),
    ];

    Object? lastError;
    for (final description in candidates) {
      for (final preset in [ResolutionPreset.medium, ResolutionPreset.low]) {
        final controller = CameraController(
          description,
          preset,
          enableAudio: false,
        );
        try {
          await controller.initialize();
          return controller;
        } catch (e) {
          lastError = e;
          await release(controller);
        }
      }
    }
    throw lastError!;
  }

  /// Melepas kamera tanpa melempar error.
  static Future<void> release(CameraController? controller) async {
    if (controller == null) return;
    try {
      await controller.dispose();
    } catch (_) {
      // Controller yang gagal initialize bisa melempar error saat dispose.
    }
  }

  /// Pesan yang mudah dipahami untuk pengguna.
  static String friendlyMessage(Object error) {
    if (error is CameraException) {
      final code = error.code;
      if (code == 'cameraNotReadable' || code.contains('NotReadable')) {
        return 'Kamera sedang dipakai aplikasi atau tab lain. '
            'Tutup aplikasi/tab yang memakai kamera, lalu coba lagi.';
      }
      if (code == 'cameraPermission' || code.startsWith('CameraAccess')) {
        return 'Izin kamera ditolak. Izinkan akses kamera di pengaturan '
            'perangkat atau browser, lalu coba lagi.';
      }
      if (code == 'noCamera' || code == 'cameraNotFound') {
        return 'Kamera tidak ditemukan di perangkat ini.';
      }
      return 'Kamera gagal dibuka (${error.description ?? code}).';
    }
    return 'Kamera gagal dibuka: $error';
  }
}
