import 'package:flutter/material.dart';
import '../pages/auth/login_page.dart';
import '../pages/auth/forgot_pass_page.dart';
import '../pages/face_registration/face_scan_page.dart';
import '../pages/home/home_page.dart';
import '../pages/splash/splash_page.dart';
import '../pages/profile/change_pass_page.dart';


class AppRoutes {
  static const String splash = '/splash';
  static const String login = '/login';
  static const String forgot = '/forgot';
  static const String register = '/register';
  static const String faceRegistration = '/face-registration';
  static const String home = '/home';
  static const String changePass = '/change-pass';

  static Map<String, WidgetBuilder> get routes => {
        splash: (_) => const SplashPage(),
        login: (_) => const LoginPage(),
        faceRegistration: (_) => const FaceScanPage(),
        home: (_) => const HomePage(),
        forgot: (_) => const ForgotPassPage(),
        changePass: (_) => const ChangePassPage(),
      };
}