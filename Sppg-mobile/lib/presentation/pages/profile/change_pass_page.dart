import 'package:flutter/material.dart';
import '../../../core/services/api_client.dart';
import '../../../data/repositories/auth_repository.dart';
import '../../widgets/custom_button.dart';
import '../../widgets/custom_text_field.dart';

class ChangePassPage extends StatefulWidget {
  const ChangePassPage({super.key});

  @override
  State<ChangePassPage> createState() => _ChangePassPageState();
}

class _ChangePassPageState extends State<ChangePassPage> {
  final _oldPassController = TextEditingController();
  final _newPassController = TextEditingController();
  final _confirmPassController = TextEditingController();

  bool _obscureOld = true;
  bool _obscureNew = true;
  bool _obscureConfirm = true;
  bool _isLoading = false;

  static const int _minLength = 6;

  void _showMessage(String message) {
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..showSnackBar(SnackBar(content: Text(message)));
  }

  /// Mengembalikan pesan error, atau null kalau semua input valid.
  String? _validate() {
    final oldPass = _oldPassController.text;
    final newPass = _newPassController.text;
    final confirmPass = _confirmPassController.text;

    if (oldPass.isEmpty || newPass.isEmpty || confirmPass.isEmpty) {
      return 'Semua kolom wajib diisi';
    }
    if (newPass.length < _minLength) {
      return 'Password baru minimal $_minLength karakter';
    }
    if (newPass == oldPass) {
      return 'Password baru tidak boleh sama dengan password lama';
    }
    if (newPass != confirmPass) {
      return 'Konfirmasi password tidak cocok';
    }
    return null;
  }

  Future<void> _handleConfirm() async {
    FocusScope.of(context).unfocus();

    final error = _validate();
    if (error != null) {
      _showMessage(error);
      return;
    }

    setState(() => _isLoading = true);

    try {
      await AuthRepository.changePassword(
        oldPassword: _oldPassController.text,
        newPassword: _newPassController.text,
        confirmPassword: _confirmPassController.text,
      );
    } on ApiException catch (e) {
      // Contoh: password lama salah -> tampilkan pesan dari server
      if (!mounted) return;
      setState(() => _isLoading = false);
      _showMessage(e.message);
      return;
    }

    if (!mounted) return;
    setState(() => _isLoading = false);

    await showDialog<void>(
      context: context,
      barrierDismissible: false,
      builder: (ctx) => AlertDialog(
        content: const Text('Password berhasil diganti'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Ok'),
          ),
        ],
      ),
    );

    if (!mounted) return;
    Navigator.pop(context); // kembali ke halaman profil
  }

  @override
  void dispose() {
    _oldPassController.dispose();
    _newPassController.dispose();
    _confirmPassController.dispose();
    super.dispose();
  }

  Icon _eyeIcon(bool obscure) => Icon(
        obscure ? Icons.visibility_off : Icons.visibility,
        size: 20,
        color: Colors.grey,
      );

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFFF7F7F7),
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        elevation: 0,
        foregroundColor: Colors.black87,
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.symmetric(horizontal: 30),
          child: Column(
            children: [
              const Text(
                'Ganti Password',
                style: TextStyle(
                  fontSize: 28,
                  fontWeight: FontWeight.w400,
                  fontFamily: 'Serif', // pastikan sudah terdaftar di pubspec.yaml
                  color: Colors.black87,
                ),
              ),
              const SizedBox(height: 40),

              // Password lama
              CustomTextField(
                hintText: 'Password Lama',
                controller: _oldPassController,
                obscureText: _obscureOld,
                suffixIcon: _eyeIcon(_obscureOld),
                onSuffixIconPressed: () =>
                    setState(() => _obscureOld = !_obscureOld),
              ),
              const SizedBox(height: 16),

              // Password baru
              CustomTextField(
                hintText: 'Password Baru',
                controller: _newPassController,
                obscureText: _obscureNew,
                suffixIcon: _eyeIcon(_obscureNew),
                onSuffixIconPressed: () =>
                    setState(() => _obscureNew = !_obscureNew),
              ),
              const SizedBox(height: 16),

              // Konfirmasi password baru
              CustomTextField(
                hintText: 'Konfirmasi Password Baru',
                controller: _confirmPassController,
                obscureText: _obscureConfirm,
                suffixIcon: _eyeIcon(_obscureConfirm),
                onSuffixIconPressed: () =>
                    setState(() => _obscureConfirm = !_obscureConfirm),
              ),
              const SizedBox(height: 32),

              // Tombol confirm
              CustomButton(
                text: 'Confirm',
                onPressed: _handleConfirm,
                isLoading: _isLoading,
              ),
              const SizedBox(height: 24),
            ],
          ),
        ),
      ),
    );
  }
}