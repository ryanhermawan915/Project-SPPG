import 'package:camera/camera.dart';
import 'package:flutter/material.dart';
import '../../../core/constants/app_colors.dart';
import '../../../core/services/camera_helper.dart';
import '../../../core/services/api_client.dart';
import '../../../data/repositories/face_repository.dart';
import '../../routes/app_router.dart';

class FaceScanPage extends StatefulWidget {
  const FaceScanPage({super.key});

  @override
  State<FaceScanPage> createState() => _FaceScanPageState();
}

class _FaceScanPageState extends State<FaceScanPage> {
  CameraController? _cameraController;
  bool _isCameraInitialized = false;
  bool _isOpeningCamera = false;
  String? _cameraError;
  bool _isScanning = false;
  bool _isScanned = false;
  String? _message;

  @override
  void initState() {
    super.initState();
    _initCamera();
  }

  Future<void> _initCamera() async {
    if (_isOpeningCamera) return;
    _isOpeningCamera = true;
    if (mounted) setState(() => _cameraError = null);

    try {
      final controller = await CameraHelper.open();
      if (!mounted) {
        // Halaman sudah ditutup: lepas kamera supaya tidak terkunci.
        await CameraHelper.release(controller);
        return;
      }
      setState(() {
        _cameraController = controller;
        _isCameraInitialized = true;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _cameraController = null;
        _isCameraInitialized = false;
        _cameraError = CameraHelper.friendlyMessage(e);
      });
    } finally {
      _isOpeningCamera = false;
    }
  }

  Future<void> _scan() async {
    if (_cameraController == null) return;
    setState(() {
      _isScanning = true;
      _message = null;
    });
    try {
      final photo = await _cameraController!.takePicture();
      // Wajah diperiksa oleh server, bukan di perangkat
      final result = await FaceRepository.check(photo.path);
      if (!mounted) return;
      if (!result.faceDetected) {
        setState(() {
          _message = 'Wajah tidak terdeteksi. Coba lagi.';
        });
      } else if (result.facesCount > 1) {
        setState(() {
          _message = 'Terdeteksi lebih dari 1 wajah. Pastikan hanya Anda.';
        });
      } else {
        setState(() => _isScanned = true);
      }
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() => _message = e.message);
    } catch (e) {
      if (!mounted) return;
      setState(() => _message = 'Gagal scan: $e');
    } finally {
      if (mounted) setState(() => _isScanning = false);
    }
  }

  void _finish() {
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text('Wajah terdeteksi dengan baik.'),
        backgroundColor: AppColors.success,
      ),
    );
    Navigator.pushNamedAndRemoveUntil(
      context,
      AppRoutes.home,
      (route) => false,
    );
  }

  @override
  void dispose() {
    _cameraController?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Registrasi Wajah'),
        // Tombol back untuk kembali ke halaman Registrasi
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () {
            // Kembali ke halaman sebelumnya (Registrasi)
            Navigator.pop(context);
          },
        ),
      ),
      body: SafeArea(
        child: Padding(
          padding: const EdgeInsets.all(16),
          child: Column(
            children: [
              Text(
                'Posisikan wajah Anda di dalam bingkai',
                style: TextStyle(color: AppColors.textSecondary, fontSize: 14),
              ),
              const SizedBox(height: 16),
              Expanded(
                child: AspectRatio(
                  aspectRatio: 3 / 4,
                  child: Container(
                    decoration: BoxDecoration(
                      color: Colors.black,
                      borderRadius: BorderRadius.circular(24),
                      border: Border.all(
                        color: _isScanned ? AppColors.success : AppColors.primary,
                        width: 3,
                      ),
                    ),
                    clipBehavior: Clip.antiAlias,
                    child: _isCameraInitialized && _cameraController != null
                        ? Stack(
                            fit: StackFit.expand,
                            children: [
                              CameraPreview(_cameraController!),
                              Center(
                                child: Container(
                                  width: 220,
                                  height: 280,
                                  decoration: BoxDecoration(
                                    border: Border.all(
                                      color: Colors.white.withValues(alpha: 0.6),
                                      width: 2,
                                    ),
                                    borderRadius: BorderRadius.circular(120),
                                  ),
                                ),
                              ),
                              if (_isScanned)
                                Container(
                                  color: Colors.green.withValues(alpha: 0.25),
                                  child: const Center(
                                    child: Icon(
                                      Icons.check_circle,
                                      color: Colors.white,
                                      size: 96,
                                    ),
                                  ),
                                ),
                            ],
                          )
                        : _cameraError != null
                            ? Padding(
                                padding: const EdgeInsets.all(20),
                                child: Column(
                                  mainAxisAlignment: MainAxisAlignment.center,
                                  children: [
                                    const Icon(Icons.videocam_off,
                                        color: Colors.white70, size: 40),
                                    const SizedBox(height: 12),
                                    Text(
                                      _cameraError!,
                                      textAlign: TextAlign.center,
                                      style: const TextStyle(
                                        color: Colors.white,
                                        fontSize: 13,
                                      ),
                                    ),
                                    const SizedBox(height: 12),
                                    OutlinedButton.icon(
                                      onPressed: _initCamera,
                                      icon: const Icon(Icons.refresh,
                                          color: Colors.white),
                                      label: const Text(
                                        'Coba Lagi',
                                        style: TextStyle(color: Colors.white),
                                      ),
                                      style: OutlinedButton.styleFrom(
                                        side: const BorderSide(
                                            color: Colors.white54),
                                      ),
                                    ),
                                  ],
                                ),
                              )
                            : const Center(
                                child: CircularProgressIndicator(
                                    color: Colors.white),
                              ),
                  ),
                ),
              ),
              if (_message != null) ...[
                const SizedBox(height: 12),
                Text(
                  _message!,
                  textAlign: TextAlign.center,
                  style: const TextStyle(color: AppColors.danger, fontSize: 12),
                ),
              ],
              const SizedBox(height: 16),
              SizedBox(
                width: double.infinity,
                height: 52,
                child: ElevatedButton(
                  onPressed: _isScanned
                      ? _finish
                      : (_isScanning || !_isCameraInitialized)
                          ? null
                          : _scan,
                  style: ElevatedButton.styleFrom(
                    backgroundColor:
                        _isScanned ? AppColors.success : AppColors.primary,
                  ),
                  child: _isScanning
                      ? const CircularProgressIndicator(color: Colors.white)
                      : Text(_isScanned ? 'Selesai & Masuk' : 'Mulai Scan'),
                ),
              ),
              const SizedBox(height: 12),
              Text(
                'Pastikan wajah terlihat jelas',
                style: TextStyle(fontSize: 12, color: AppColors.textSecondary),
              ),
            ],
          ),
        ),
      ),
    );
  }
}