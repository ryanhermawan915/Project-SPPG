import 'package:flutter/material.dart';
import '../../../core/services/api_client.dart';
import '../../../data/repositories/auth_repository.dart';
import '../../routes/app_router.dart';
import '../../widgets/custom_button.dart';
import '../../widgets/custom_text_field.dart';

class LoginPage extends StatefulWidget {
  const LoginPage({super.key});

  @override
  State<LoginPage> createState() => _LoginPageState();
}

class _LoginPageState extends State<LoginPage> {
  final _nipController = TextEditingController();
  final _passwordController = TextEditingController();
  bool _isLoading = false;

  // State untuk toggle password
  bool _obscurePassword = true;

  Future<void> _handleLogin() async {
    final nip = _nipController.text.trim();
    final password = _passwordController.text;

    if (nip.isEmpty || password.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('NIP dan password wajib diisi')),
      );
      return;
    }

    setState(() => _isLoading = true);
    try {
      await AuthRepository.login(nip: nip, password: password);
      if (!mounted) return;
      Navigator.pushNamedAndRemoveUntil(
        context,
        AppRoutes.home,
        (route) => false,
      );
    } on ApiException catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(e.message)),
      );
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  @override
  void dispose() {
    _nipController.dispose();
    _passwordController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor:
          const Color(0xFF3B5998), // Warna biru gelap background atas
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            // Area Kosong Biru di atas
            const SizedBox(height: 120),

            // Area Putih Melengkung
            Expanded(
              child: Container(
                width: double.infinity,
                decoration: const BoxDecoration(
                  color: Color(0xFFF7F7F7),
                  borderRadius: BorderRadius.only(
                    topLeft: Radius.circular(40),
                    topRight: Radius.circular(40),
                  ),
                ),
                child: SingleChildScrollView(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 30, vertical: 40),
                  child: Column(
                    children: [
                      const SizedBox(height: 10),
                      Center(
                        child: Image.asset(
                          'assets/images/logo_sppg.png',
                          height: 100,
                          fit: BoxFit.contain,
                        ),
                      ),
                      // Judul Login
                      const Text(
                        'Login',
                        style: TextStyle(
                          fontSize: 28,
                          fontWeight: FontWeight.w400,
                          fontFamily: 'Serif', // Menyesuaikan font desain
                          color: Colors.black87,
                        ),
                      ),
                      const SizedBox(height: 40),

                      // Input NIP
                      CustomTextField(
                        hintText: 'Masukkan NIP',
                        controller: _nipController,
                        keyboardType: TextInputType.number,
                      ),
                      const SizedBox(height: 16),

                      // Input Password dengan Toggle
                      CustomTextField(
                        hintText: 'Masukkan Password',
                        controller: _passwordController,
                        obscureText: _obscurePassword,
                        suffixIcon: Icon(
                          _obscurePassword
                              ? Icons.visibility_off
                              : Icons.visibility,
                          size: 20,
                          color: Colors.grey,
                        ),
                        onSuffixIconPressed: () {
                          setState(() {
                            _obscurePassword = !_obscurePassword;
                          });
                        },
                      ),
                      const SizedBox(height: 32),

                      // Tombol Login
                      CustomButton(
                        text: 'Login',
                        onPressed: _handleLogin,
                        isLoading: _isLoading,
                      ),
                      const SizedBox(height: 10),
                      Center(
                        child: TextButton(
                          onPressed: () =>
                              Navigator.pushNamed(context, AppRoutes.forgot),
                          child: Text(
                            'Lupa Password',
                            style: TextStyle(color: Colors.blue),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
