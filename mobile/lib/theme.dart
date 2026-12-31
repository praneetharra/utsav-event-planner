import 'package:material_ui/material_ui.dart';

// Colours from the website's design system (styles.css): rani pink leads, marigold is the accent,
// peacock green supports.
class UC {
  static const rani = Color(0xFFC2185B);
  static const rani600 = Color(0xFFA8124D);
  static const rani700 = Color(0xFF870F3F);
  static const rani900 = Color(0xFF4A0A24);
  static const rani50 = Color(0xFFFDF1F6);
  static const rani100 = Color(0xFFFADBE8);
  static const gold = Color(0xFFF4A81D);
  static const gold600 = Color(0xFFB87304);
  static const gold50 = Color(0xFFFFF7E6);
  static const peacock = Color(0xFF0E6B5C);
  static const peacock50 = Color(0xFFE7F5F1);
  static const ok = Color(0xFF0F8A5F);
  static const warn = Color(0xFFB45309);
  static const danger = Color(0xFFC62828);
}

// Colours that change between light and dark, read with `context.u`.
@immutable
class UPalette extends ThemeExtension<UPalette> {
  final Color ink, ink2, muted, faint, line, bg, surface, surface2, surface3;
  final Color rani, rani50, rani100, gold, gold50, goldInk, peacock, peacock50, ok, ok50, warn, warn50, danger, danger50;
  const UPalette({
    required this.ink,
    required this.ink2,
    required this.muted,
    required this.faint,
    required this.line,
    required this.bg,
    required this.surface,
    required this.surface2,
    required this.surface3,
    required this.rani,
    required this.rani50,
    required this.rani100,
    required this.gold,
    required this.gold50,
    required this.goldInk,
    required this.peacock,
    required this.peacock50,
    required this.ok,
    required this.ok50,
    required this.warn,
    required this.warn50,
    required this.danger,
    required this.danger50,
  });

  static const light = UPalette(
    ink: Color(0xFF1F1420),
    ink2: Color(0xFF463843),
    muted: Color(0xFF76666F),
    faint: Color(0xFFA3949C),
    line: Color(0xFFEEE5EA),
    bg: Color(0xFFF8F4F6),
    surface: Color(0xFFFFFFFF),
    surface2: Color(0xFFFBF8FA),
    surface3: Color(0xFFF4EEF1),
    rani: UC.rani,
    rani50: UC.rani50,
    rani100: UC.rani100,
    gold: UC.gold,
    gold50: UC.gold50,
    goldInk: UC.gold600,
    peacock: UC.peacock,
    peacock50: UC.peacock50,
    ok: UC.ok,
    ok50: Color(0xFFE6F6EF),
    warn: UC.warn,
    warn50: Color(0xFFFFF4E5),
    danger: UC.danger,
    danger50: Color(0xFFFDECEC),
  );
  static const dark = UPalette(
    ink: Color(0xFFF6EEF2),
    ink2: Color(0xFFDCCBD4),
    muted: Color(0xFFAD9AA5),
    faint: Color(0xFF7F6D77),
    line: Color(0xFF34262E),
    bg: Color(0xFF140D11),
    surface: Color(0xFF1D1418),
    surface2: Color(0xFF22181D),
    surface3: Color(0xFF2A1E24),
    rani: Color(0xFFE4407F),
    rani50: Color(0xFF2D1220),
    rani100: Color(0xFF43172D),
    gold: UC.gold,
    gold50: Color(0xFF2B2010),
    goldInk: Color(0xFFF2B84B),
    peacock: Color(0xFF2FB39B),
    peacock50: Color(0xFF0F2723),
    ok: Color(0xFF3CCF91),
    ok50: Color(0xFF0F2A20),
    warn: Color(0xFFF0A34A),
    warn50: Color(0xFF2D1F0D),
    danger: Color(0xFFFF7B7B),
    danger50: Color(0xFF321315),
  );

  @override
  UPalette copyWith() => this;
  @override
  UPalette lerp(ThemeExtension<UPalette>? other, double t) => t < .5 ? this : (other as UPalette? ?? this);
}

extension UPaletteX on BuildContext {
  UPalette get u => Theme.of(this).extension<UPalette>() ?? UPalette.light;
}

const kDisplay = 'Fraunces';
const kSans = 'PlusJakartaSans';

TextStyle display(double size, {Color? color, FontWeight w = FontWeight.w600, double height = 1.12}) =>
    TextStyle(fontFamily: kDisplay, fontSize: size, fontWeight: w, height: height, color: color, letterSpacing: -.2);

ThemeData buildTheme(Brightness b) {
  final p = b == Brightness.dark ? UPalette.dark : UPalette.light;
  final scheme = ColorScheme.fromSeed(seedColor: UC.rani, brightness: b).copyWith(
    primary: p.rani,
    onPrimary: Colors.white,
    secondary: p.gold,
    onSecondary: const Color(0xFF2A1A00),
    tertiary: p.peacock,
    surface: p.surface,
    onSurface: p.ink,
    onSurfaceVariant: p.muted,
    outline: p.line,
    outlineVariant: p.line,
    error: p.danger,
    primaryContainer: p.rani50,
    onPrimaryContainer: b == Brightness.dark ? p.ink : UC.rani700,
    surfaceContainerHighest: p.surface3,
    surfaceContainerHigh: p.surface2,
    surfaceContainer: p.surface2,
    surfaceContainerLow: p.surface,
    surfaceContainerLowest: p.surface,
  );
  final base = ThemeData(useMaterial3: true, colorScheme: scheme, brightness: b, fontFamily: kSans);
  final t = base.textTheme;
  final radius = BorderRadius.circular(14);
  return base.copyWith(
    scaffoldBackgroundColor: p.bg,
    extensions: [p],
    textTheme: t.copyWith(
      headlineLarge: display(30, color: p.ink),
      headlineMedium: display(26, color: p.ink),
      headlineSmall: display(22, color: p.ink),
      titleLarge: display(20, color: p.ink),
      titleMedium: TextStyle(fontFamily: kSans, fontSize: 16, fontWeight: FontWeight.w700, color: p.ink),
      titleSmall: TextStyle(fontFamily: kSans, fontSize: 14, fontWeight: FontWeight.w700, color: p.ink),
      bodyLarge: TextStyle(fontFamily: kSans, fontSize: 15.5, height: 1.5, color: p.ink),
      bodyMedium: TextStyle(fontFamily: kSans, fontSize: 14.5, height: 1.45, color: p.ink2),
      bodySmall: TextStyle(fontFamily: kSans, fontSize: 13, height: 1.4, color: p.muted),
      labelLarge: const TextStyle(fontFamily: kSans, fontSize: 14.5, fontWeight: FontWeight.w700),
    ),
    appBarTheme: AppBarTheme(
      backgroundColor: p.bg,
      surfaceTintColor: Colors.transparent,
      foregroundColor: p.ink,
      elevation: 0,
      scrolledUnderElevation: .5,
      centerTitle: false,
      titleTextStyle: display(20, color: p.ink),
    ),
    cardTheme: CardThemeData(
      color: p.surface,
      elevation: 0,
      margin: EdgeInsets.zero,
      surfaceTintColor: Colors.transparent,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(20),
        side: BorderSide(color: p.line),
      ),
    ),
    dividerTheme: DividerThemeData(color: p.line, space: 1, thickness: 1),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        backgroundColor: p.rani,
        foregroundColor: Colors.white,
        minimumSize: const Size(48, 50),
        padding: const EdgeInsets.symmetric(horizontal: 20),
        shape: RoundedRectangleBorder(borderRadius: radius),
        textStyle: const TextStyle(fontFamily: kSans, fontWeight: FontWeight.w700, fontSize: 15),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        foregroundColor: p.ink,
        minimumSize: const Size(48, 50),
        padding: const EdgeInsets.symmetric(horizontal: 18),
        side: BorderSide(color: p.line, width: 1.4),
        shape: RoundedRectangleBorder(borderRadius: radius),
        textStyle: const TextStyle(fontFamily: kSans, fontWeight: FontWeight.w700, fontSize: 15),
      ),
    ),
    textButtonTheme: TextButtonThemeData(
      style: TextButton.styleFrom(
        foregroundColor: p.rani,
        textStyle: const TextStyle(fontFamily: kSans, fontWeight: FontWeight.w700),
      ),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: p.surface,
      isDense: true,
      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
      labelStyle: TextStyle(color: p.muted, fontWeight: FontWeight.w600),
      floatingLabelStyle: TextStyle(color: p.rani, fontWeight: FontWeight.w700),
      hintStyle: TextStyle(color: p.faint),
      border: OutlineInputBorder(
        borderRadius: radius,
        borderSide: BorderSide(color: p.line, width: 1.4),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: radius,
        borderSide: BorderSide(color: p.line, width: 1.4),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: radius,
        borderSide: BorderSide(color: p.rani, width: 1.8),
      ),
      disabledBorder: OutlineInputBorder(
        borderRadius: radius,
        borderSide: BorderSide(color: p.line),
      ),
    ),
    chipTheme: base.chipTheme.copyWith(
      backgroundColor: p.surface,
      selectedColor: p.rani50,
      side: BorderSide(color: p.line),
      shape: const StadiumBorder(),
      labelStyle: TextStyle(fontFamily: kSans, fontWeight: FontWeight.w600, color: p.ink2, fontSize: 13.5),
      showCheckmark: false,
    ),
    navigationBarTheme: NavigationBarThemeData(
      backgroundColor: p.surface,
      surfaceTintColor: Colors.transparent,
      indicatorColor: p.rani50,
      height: 68,
      elevation: 0,
      labelTextStyle: WidgetStateProperty.resolveWith(
        (s) => TextStyle(
          fontFamily: kSans,
          fontSize: 12,
          fontWeight: s.contains(WidgetState.selected) ? FontWeight.w800 : FontWeight.w600,
          color: s.contains(WidgetState.selected) ? p.rani : p.muted,
        ),
      ),
      iconTheme: WidgetStateProperty.resolveWith((s) => IconThemeData(color: s.contains(WidgetState.selected) ? p.rani : p.muted)),
    ),
    bottomSheetTheme: BottomSheetThemeData(
      backgroundColor: p.surface,
      surfaceTintColor: Colors.transparent,
      showDragHandle: true,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(26))),
    ),
    dialogTheme: DialogThemeData(
      backgroundColor: p.surface,
      surfaceTintColor: Colors.transparent,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
    ),
    snackBarTheme: SnackBarThemeData(
      behavior: SnackBarBehavior.floating,
      backgroundColor: b == Brightness.dark ? const Color(0xFF3A2A32) : const Color(0xFF2A1A24),
      contentTextStyle: const TextStyle(fontFamily: kSans, color: Colors.white, fontWeight: FontWeight.w600),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
    ),
    segmentedButtonTheme: SegmentedButtonThemeData(
      style: SegmentedButton.styleFrom(
        selectedBackgroundColor: p.rani50,
        selectedForegroundColor: b == Brightness.dark ? p.ink : UC.rani700,
        side: BorderSide(color: p.line),
        textStyle: const TextStyle(fontFamily: kSans, fontWeight: FontWeight.w700, fontSize: 13),
      ),
    ),
    checkboxTheme: CheckboxThemeData(shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(6))),
    listTileTheme: ListTileThemeData(
      iconColor: p.muted,
      titleTextStyle: TextStyle(fontFamily: kSans, fontSize: 15, fontWeight: FontWeight.w700, color: p.ink),
    ),
  );
}
