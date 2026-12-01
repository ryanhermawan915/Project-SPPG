import 'package:flutter/foundation.dart';
import '../../data/models/user_model.dart';

/// Data akun yang sedang login (hasil GET /auth/me).
/// Halaman yang butuh data user cukup mendengarkan [user].
class UserSession {
  UserSession._();

  static final ValueNotifier<UserModel?> user = ValueNotifier<UserModel?>(null);
}
