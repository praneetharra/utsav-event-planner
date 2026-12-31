import 'dart:io';

import 'package:flutter/services.dart';

// Loads the app's real fonts (and Material icons) into tests, which otherwise draw every letter as a box.
Future<void> loadAppFonts() async {
  Future<void> fam(String name, List<String> files) async {
    final l = FontLoader(name);
    for (final f in files) {
      l.addFont(Future.value(ByteData.sublistView(File(f).readAsBytesSync())));
    }
    await l.load();
  }

  await fam('Fraunces', ['assets/fonts/Fraunces-500.ttf', 'assets/fonts/Fraunces-600.ttf', 'assets/fonts/Fraunces-700.ttf']);
  await fam('PlusJakartaSans', [
    for (final w in [400, 500, 600, 700, 800]) 'assets/fonts/PlusJakartaSans-$w.ttf',
  ]);
  final root = Platform.environment['FLUTTER_ROOT'] ?? '/opt/sdk/flutter';
  final icons = File('$root/bin/cache/artifacts/material_fonts/MaterialIcons-Regular.otf');
  if (icons.existsSync()) await fam('MaterialIcons', [icons.path]);
  final roboto = File('$root/bin/cache/artifacts/material_fonts/Roboto-Regular.ttf');
  if (roboto.existsSync()) await fam('Roboto', [roboto.path]);
}
