import 'dart:math';

import 'package:material_ui/material_ui.dart';

import '../theme.dart';

// The marigold mark: petals in marigold around a peacock green centre, on a rani pink tile.
class Logo extends StatelessWidget {
  const Logo({super.key, this.size = 40, this.corner = .28, this.tile = true, this.scale = 1});
  final double size;
  // For app icons: corner 0 draws a square tile, tile false draws the flower alone, scale shrinks the flower.
  final double corner, scale;
  final bool tile;
  @override
  Widget build(BuildContext context) => SizedBox(
    width: size,
    height: size,
    child: CustomPaint(painter: _LogoPainter(corner, tile, scale)),
  );
}

class _LogoPainter extends CustomPainter {
  _LogoPainter(this.corner, this.tile, this.scale);
  final bool tile;
  final double corner, scale;
  @override
  void paint(Canvas canvas, Size size) {
    final c = Offset(size.width / 2, size.height / 2);
    final r = size.width / 2 * scale;
    if (tile) {
      canvas.drawRRect(
        RRect.fromRectAndRadius(Offset.zero & size, Radius.circular(size.width * corner)),
        Paint()
          ..shader = const LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [UC.rani, UC.rani700]).createShader(Offset.zero & size),
      );
    }
    final petal = Paint()..color = UC.gold;
    final petal2 = Paint()..color = const Color(0xFFFFC94D);
    for (var i = 0; i < 8; i++) {
      final a = i * pi / 4;
      canvas.drawCircle(c + Offset(cos(a), sin(a)) * r * .36, r * .2, i.isEven ? petal : petal2);
    }
    canvas.drawCircle(c, r * .2, Paint()..color = const Color(0xFFFFE9B0));
    canvas.drawCircle(c, r * .1, Paint()..color = UC.peacock);
  }

  @override
  bool shouldRepaint(covariant _LogoPainter old) => old.corner != corner || old.tile != tile || old.scale != scale;
}
