import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';

import '../../../core/constants/app_colors.dart';
import '../../../core/services/user_session.dart';
import '../../../data/models/user_model.dart';
import '../../../data/repositories/auth_repository.dart';
import '../../routes/app_router.dart';

class ProfilePage extends StatefulWidget {
  const ProfilePage({super.key});

  @override
  State<ProfilePage> createState() => _ProfilePageState();
}

class _ProfilePageState extends State<ProfilePage> {
  bool _isLogoutHovered = false;
  bool _isGantiPassHovered = false;
  bool _isUploadingPhoto = false;

  final ImagePicker _imagePicker = ImagePicker();

  Future<void> _pickAndUploadProfilePhoto() async {
    if (_isUploadingPhoto) return;

    try {
      // Buka galeri atau file picker.
      final XFile? pickedImage = await _imagePicker.pickImage(
        source: ImageSource.gallery,
        imageQuality: 85,
        maxWidth: 1200,
      );

      // Pengguna membatalkan pemilihan foto.
      if (pickedImage == null) return;

      if (!mounted) return;

      setState(() {
        _isUploadingPhoto = true;
      });

      // Upload foto ke backend Laravel.
      await AuthRepository.uploadProfilePhoto(
        filePath: pickedImage.path,
      );

      if (!mounted) return;

      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Foto profil berhasil diperbarui.'),
          backgroundColor: AppColors.success,
        ),
      );
    } catch (e) {
      if (!mounted) return;

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('Gagal memperbarui foto profil: $e'),
          backgroundColor: AppColors.danger,
          duration: const Duration(seconds: 4),
        ),
      );
    } finally {
      if (mounted) {
        setState(() {
          _isUploadingPhoto = false;
        });
      }
    }
  }

  Future<void> _logout(BuildContext context) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Keluar Akun'),
        content: const Text('Apakah Anda yakin ingin keluar?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Batal'),
          ),
          ElevatedButton(
            onPressed: () => Navigator.pop(ctx, true),
            style: ElevatedButton.styleFrom(
              backgroundColor: AppColors.danger,
              minimumSize: const Size(80, 40),
            ),
            child: const Text('Keluar'),
          ),
        ],
      ),
    );

    if (confirm == true) {
      await AuthRepository.logout();

      if (context.mounted) {
        Navigator.pushNamedAndRemoveUntil(
          context,
          AppRoutes.login,
          (route) => false,
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return ValueListenableBuilder<UserModel?>(
      valueListenable: UserSession.user,
      builder: (context, value, _) =>
          _buildContent(context, value ?? UserModel.empty()),
    );
  }

  Widget _buildProfileAvatar(UserModel user) {
    final photoUrl = user.fotoProfil;

    return GestureDetector(
      onTap: _isUploadingPhoto ? null : _pickAndUploadProfilePhoto,
      child: Stack(
        alignment: Alignment.center,
        children: [
          CircleAvatar(
            radius: 30,
            backgroundColor: Colors.grey[300],
            backgroundImage: photoUrl != null && photoUrl.isNotEmpty
                ? NetworkImage(photoUrl)
                : const NetworkImage(
                    'https://i.pravatar.cc/150?img=11',
                  ),
          ),

          // Ikon kamera untuk menandakan foto bisa diganti.
          Positioned(
            right: 0,
            bottom: 0,
            child: Container(
              width: 22,
              height: 22,
              decoration: BoxDecoration(
                color: AppColors.primary,
                shape: BoxShape.circle,
                border: Border.all(
                  color: Colors.white,
                  width: 2,
                ),
              ),
              child: const Icon(
                Icons.camera_alt,
                color: Colors.white,
                size: 12,
              ),
            ),
          ),

          // Loading saat foto sedang diunggah.
          if (_isUploadingPhoto)
            Container(
              width: 60,
              height: 60,
              decoration: BoxDecoration(
                color: Colors.black54,
                shape: BoxShape.circle,
              ),
              child: const Padding(
                padding: EdgeInsets.all(18),
                child: CircularProgressIndicator(
                  strokeWidth: 2,
                  color: Colors.white,
                ),
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildContent(BuildContext context, UserModel user) {
    return Scaffold(
      backgroundColor: const Color(0xFFF5F7FA),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: Column(
            children: [
              // KARTU HEADER PROFIL
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(16),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withValues(alpha: 0.04),
                      blurRadius: 8,
                      offset: const Offset(0, 2),
                    ),
                  ],
                ),
                child: Column(
                  children: [
                    // Baris Atas: Foto, Nama, Panah
                    Row(
                      children: [
                        _buildProfileAvatar(user),
                        const SizedBox(width: 14),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                user.nama,
                                style: const TextStyle(
                                  fontSize: 18,
                                  fontWeight: FontWeight.bold,
                                  color: Colors.black87,
                                ),
                              ),
                              const SizedBox(height: 2),
                              Text(
                                user.nip,
                                style: TextStyle(
                                  fontSize: 13,
                                  color: Colors.grey[600],
                                ),
                              ),
                              const SizedBox(height: 4),
                              Text(
                                _isUploadingPhoto
                                    ? 'Mengunggah foto...'
                                    : 'Ketuk foto untuk mengganti',
                                style: TextStyle(
                                  fontSize: 11,
                                  color: _isUploadingPhoto
                                      ? AppColors.primary
                                      : Colors.grey[500],
                                ),
                              ),
                            ],
                          ),
                        ),
                        const Icon(
                          Icons.chevron_right,
                          color: Colors.black54,
                        ),
                      ],
                    ),
                    const Divider(height: 24),

                    // Baris Bawah: Status & Badge
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          'Status Guru Aktif',
                          style: TextStyle(
                            fontSize: 13,
                            fontWeight: FontWeight.w500,
                            color: Colors.grey[800],
                          ),
                        ),
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 10,
                            vertical: 4,
                          ),
                          decoration: BoxDecoration(
                            color: AppColors.success,
                            borderRadius: BorderRadius.circular(20),
                          ),
                          child: const Text(
                            'Aktif',
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.bold,
                              color: Colors.white,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 16),

              // KARTU DETAIL INFORMASI
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 16,
                  vertical: 8,
                ),
                decoration: BoxDecoration(
                  color: Colors.white,
                  borderRadius: BorderRadius.circular(16),
                  boxShadow: [
                    BoxShadow(
                      color: Colors.black.withValues(alpha: 0.04),
                      blurRadius: 8,
                      offset: const Offset(0, 2),
                    ),
                  ],
                ),
                child: Column(
                  children: [
                    _InfoRow(label: 'NIP', value: user.nip),
                    _InfoRow(label: 'Nama', value: user.nama),
                    _InfoRow(
                      label: 'Jenis Kelamin',
                      value: user.jenisKelamin,
                    ),
                    _InfoRow(label: 'Email', value: user.email),
                    _InfoRow(label: 'No HP', value: user.noHp),
                    _InfoRow(
                      label: 'Jabatan',
                      value: user.mataJabatan,
                      isLast: true,
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 16),

              // TOMBOL GANTI PASSWORD
              MouseRegion(
                onEnter: (_) {
                  setState(() => _isGantiPassHovered = true);
                },
                onExit: (_) {
                  setState(() => _isGantiPassHovered = false);
                },
                child: GestureDetector(
                  onTapDown: (_) {
                    setState(() => _isGantiPassHovered = true);
                  },
                  onTapUp: (_) {
                    setState(() => _isGantiPassHovered = false);
                  },
                  onTapCancel: () {
                    setState(() => _isGantiPassHovered = false);
                  },
                  onTap: () {
                    Navigator.pushNamed(
                      context,
                      AppRoutes.changePass,
                    );
                  },
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 200),
                    padding: const EdgeInsets.symmetric(
                      horizontal: 16,
                      vertical: 16,
                    ),
                    decoration: BoxDecoration(
                      color: _isGantiPassHovered
                          ? AppColors.primary.withValues(alpha: 0.1)
                          : Colors.white,
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(
                        color: _isGantiPassHovered
                            ? AppColors.primary.withValues(alpha: 0.3)
                            : Colors.transparent,
                      ),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withValues(alpha: 0.04),
                          blurRadius: 8,
                          offset: const Offset(0, 2),
                        ),
                      ],
                    ),
                    child: Row(
                      children: [
                        Icon(
                          Icons.lock_outline,
                          color: AppColors.primary,
                          size: 22,
                        ),
                        const SizedBox(width: 12),
                        Text(
                          'Ganti Password',
                          style: TextStyle(
                            fontSize: 14,
                            fontWeight: FontWeight.w600,
                            color: _isGantiPassHovered
                                ? AppColors.primary
                                : Colors.black87,
                          ),
                        ),
                        const Spacer(),
                        Icon(
                          Icons.chevron_right,
                          color: _isGantiPassHovered
                              ? AppColors.primary
                              : Colors.black54,
                        ),
                      ],
                    ),
                  ),
                ),
              ),
              const SizedBox(height: 5),

              // TOMBOL KELUAR AKUN
              MouseRegion(
                onEnter: (_) {
                  setState(() => _isLogoutHovered = true);
                },
                onExit: (_) {
                  setState(() => _isLogoutHovered = false);
                },
                child: GestureDetector(
                  onTapDown: (_) {
                    setState(() => _isLogoutHovered = true);
                  },
                  onTapUp: (_) {
                    setState(() => _isLogoutHovered = false);
                  },
                  onTapCancel: () {
                    setState(() => _isLogoutHovered = false);
                  },
                  onTap: () => _logout(context),
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 200),
                    padding: const EdgeInsets.symmetric(
                      horizontal: 16,
                      vertical: 16,
                    ),
                    decoration: BoxDecoration(
                      color: _isLogoutHovered
                          ? AppColors.danger.withValues(alpha: 0.1)
                          : Colors.white,
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(
                        color: _isLogoutHovered
                            ? AppColors.danger.withValues(alpha: 0.3)
                            : Colors.transparent,
                      ),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withValues(alpha: 0.04),
                          blurRadius: 8,
                          offset: const Offset(0, 2),
                        ),
                      ],
                    ),
                    child: Row(
                      children: [
                        Icon(
                          Icons.logout,
                          color: AppColors.danger,
                          size: 22,
                        ),
                        const SizedBox(width: 12),
                        Text(
                          'Keluar Akun',
                          style: TextStyle(
                            fontSize: 14,
                            fontWeight: FontWeight.w600,
                            color: _isLogoutHovered
                                ? AppColors.danger
                                : Colors.black87,
                          ),
                        ),
                        const Spacer(),
                        Icon(
                          Icons.chevron_right,
                          color: _isLogoutHovered
                              ? AppColors.danger
                              : Colors.black54,
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

// WIDGET BARIS INFORMASI
class _InfoRow extends StatelessWidget {
  final String label;
  final String value;
  final bool isLast;

  const _InfoRow({
    required this.label,
    required this.value,
    this.isLast = false,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.symmetric(vertical: 14),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              SizedBox(
                width: 110,
                child: Text(
                  label,
                  style: TextStyle(
                    fontSize: 13,
                    color: Colors.grey[600],
                  ),
                ),
              ),
              Expanded(
                child: Text(
                  value,
                  textAlign: TextAlign.right,
                  style: const TextStyle(
                    fontSize: 13,
                    fontWeight: FontWeight.w600,
                    color: Colors.black87,
                  ),
                ),
              ),
            ],
          ),
        ),
        if (!isLast) const Divider(height: 1, thickness: 0.5),
      ],
    );
  }
}
