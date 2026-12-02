import 'package:flutter/material.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'app.dart';
import 'core/services/api_client.dart';
import 'core/services/token_storage.dart';
import 'core/services/user_session.dart';
import 'presentation/routes/app_router.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await initializeDateFormatting('id_ID', null);
  // Kalau server membalas 401 (token habis), hapus sesi lalu kembali ke login.
  ApiClient.onUnauthorized = () async {
    await TokenStorage.clear();
    UserSession.user.value = null;
    navigatorKey.currentState
        ?.pushNamedAndRemoveUntil(AppRoutes.login, (route) => false);
  };

  final prefs = await SharedPreferences.getInstance();
  final isLoggedIn = prefs.getBool('isLoggedIn') ?? false;
  runApp(SppgApp(isLoggedIn: isLoggedIn));
}
