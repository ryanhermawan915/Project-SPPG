import '../../core/constants/api_constants.dart';
import '../../core/services/api_client.dart';
import '../../core/services/token_storage.dart';
import '../../core/services/user_session.dart';
import '../models/user_model.dart';

class AuthRepository {
  AuthRepository._();

  /// POST /auth/login -> simpan token, lalu ambil data akun.
  static Future<void> login({
    required String nip,
    required String password,
  }) async {
    final data = await ApiClient.post(
      ApiConstants.login,
      body: {'nip': nip, 'password': password},
    );

    final map = data is Map<String, dynamic> ? data : <String, dynamic>{};
    final token = (map['token'] ?? map['access_token'])?.toString();

    if (token == null || token.isEmpty) {
      throw const ApiException(
        'Login gagal: token tidak diterima dari server.',
      );
    }

    await TokenStorage.save(token);

    // Kalau respons login sudah membawa data user, pakai langsung.
    final user = map['user'];

    if (user is Map<String, dynamic>) {
      UserSession.user.value = UserModel.fromJson(user);
    } else {
      await me();
    }
  }

  /// GET /auth/me -> isi [UserSession.user].
  static Future<UserModel> me() async {
    final data = await ApiClient.get(ApiConstants.me);
    final map = data is Map<String, dynamic> ? data : <String, dynamic>{};

    final user = UserModel.fromJson(
      map['user'] is Map<String, dynamic>
          ? map['user'] as Map<String, dynamic>
          : map,
    );

    UserSession.user.value = user;
    return user;
  }

  /// POST /auth/profile-photo -> upload foto profil.
  static Future<UserModel> uploadProfilePhoto({
    required String filePath,
  }) async {
    final data = await ApiClient.postMultipart(
      ApiConstants.profilePhoto,
      fileField: 'photo',
      filePath: filePath,
    );

    if (data is! Map<String, dynamic>) {
      throw const ApiException(
        'Respons upload foto dari server tidak valid.',
      );
    }

    final userData = data['user'];

    if (userData is! Map<String, dynamic>) {
      throw const ApiException(
        'Data pengguna tidak ditemukan dalam respons upload foto.',
      );
    }

    final photoUrl = userData['photo_url']?.toString();

    if (photoUrl == null || photoUrl.isEmpty) {
      throw const ApiException(
        'URL foto profil tidak diterima dari server.',
      );
    }

    final currentUser = UserSession.user.value;

    if (currentUser == null) {
      throw const ApiException(
        'Sesi pengguna tidak ditemukan. Silakan login kembali.',
      );
    }

    // Perbarui foto tanpa mengubah informasi profil lainnya.
    final updatedUser = currentUser.copyWith(
      fotoProfil: photoUrl,
    );

    UserSession.user.value = updatedUser;

    return updatedUser;
  }

  /// POST /auth/change-password
  static Future<void> changePassword({
    required String oldPassword,
    required String newPassword,
    required String confirmPassword,
  }) async {
    await ApiClient.post(ApiConstants.changePassword, body: {
      'current_password': oldPassword,
      'new_password': newPassword,
      'new_password_confirmation': confirmPassword,
    });
  }

  /// POST /auth/logout.
  /// Token tetap dihapus di HP walaupun request gagal.
  static Future<void> logout() async {
    try {
      await ApiClient.post(ApiConstants.logout);
    } on ApiException {
      // Diabaikan.
    } finally {
      await TokenStorage.clear();
      UserSession.user.value = null;
    }
  }
}
