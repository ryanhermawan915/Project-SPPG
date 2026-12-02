import 'package:flutter/material.dart';
import 'core/theme/app_theme.dart';
import 'presentation/routes/app_router.dart';

/// Dipakai untuk pindah ke halaman login dari luar widget (saat token habis).
final GlobalKey<NavigatorState> navigatorKey = GlobalKey<NavigatorState>();

class SppgApp extends StatelessWidget {
  final bool isLoggedIn;
  const SppgApp({super.key, required this.isLoggedIn});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'SPPG',
      navigatorKey: navigatorKey,
      debugShowCheckedModeBanner: false,
      theme: AppTheme.lightTheme,
      initialRoute: isLoggedIn ? AppRoutes.home : AppRoutes.splash,
      routes: AppRoutes.routes,
    );
  }
}