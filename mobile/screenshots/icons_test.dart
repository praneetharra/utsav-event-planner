// Renders the app icon artwork to build/icons/*.png (then tool/make_icons.py sizes it for Android and iOS).
// Run with: flutter test screenshots/icons_test.dart
import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/rendering.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:utsavdost/widgets/logo.dart';

void main() {
  Future<void> render(WidgetTester t, String name, Widget w, double size) async {
    final key = GlobalKey();
    t.view.physicalSize = Size(size, size);
    t.view.devicePixelRatio = 1;
    addTearDown(t.view.reset);
    await t.pumpWidget(
      Center(
        child: RepaintBoundary(
          key: key,
          child: SizedBox(width: size, height: size, child: w),
        ),
      ),
    );
    await t.runAsync(() async {
      final b = key.currentContext!.findRenderObject()! as RenderRepaintBoundary;
      final img = await b.toImage();
      final png = await img.toByteData(format: ui.ImageByteFormat.png);
      Directory('build/icons').createSync(recursive: true);
      File('build/icons/$name.png').writeAsBytesSync(png!.buffer.asUint8List());
    });
  }

  testWidgets('full square icon (iOS, Play Store)', (t) => render(t, 'icon-square', const Logo(size: 1024, corner: 0, scale: .86), 1024));
  testWidgets('rounded icon (older Android)', (t) => render(t, 'icon-round', const Logo(size: 1024, corner: .22, scale: .86), 1024));
  testWidgets('adaptive foreground (Android 8+)', (t) => render(t, 'icon-foreground', const Logo(size: 1024, tile: false, scale: .5), 1024));
}
