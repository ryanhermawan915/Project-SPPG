import 'package:shared_preferences/shared_preferences.dart';

/// Menyimpan token login. Key 'isLoggedIn' tetap diisi supaya
/// main.dart dan splash_page.dart tidak perlu diubah.
class TokenStorage {
  TokenStorage._();

  static const _tokenKey = 'auth_token';
  static const _loggedInKey = 'isLoggedIn';

  static Future<void> save(String token) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_tokenKey, token);
    await prefs.setBool(_loggedInKey, true);
  }

  static Future<String?> read() async {
    final prefs = await SharedPreferences.getInstance();
    return prefs.getString(_tokenKey);
  }

  static Future<void> clear() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_tokenKey);
    await prefs.setBool(_loggedInKey, false);
  }
}
