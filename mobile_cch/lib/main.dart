import 'package:flutter/material.dart';
import 'app/router.dart';
import 'app/theme/app_theme.dart';

void main() {
  runApp(const CobranzaApp());
}

class CobranzaApp extends StatelessWidget {
  const CobranzaApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp.router(
      title: 'Cobranza en campo',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.light,
      routerConfig: router,
    );
  }
}