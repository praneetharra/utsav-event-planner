// Renders the app's main screens with the demo data into build/screenshots/*.png (tool/shrink_screenshots.py copies them to docs/).
// Run with: flutter test screenshots --update-goldens
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:utsavdost/app.dart';
import 'package:utsavdost/data/store.dart';
import 'package:utsavdost/screens/arrangement_screen.dart';
import 'package:utsavdost/screens/event_screen.dart';
import 'package:utsavdost/screens/portfolio_screen.dart';
import 'package:utsavdost/screens/section_screen.dart';
import 'package:utsavdost/screens/sub_screen.dart';

import '../test/support/fonts.dart';
import '../test/support/memory_backend.dart';

Future<void> settle(WidgetTester t) async {
  for (var i = 0; i < 3; i++) {
    await t.runAsync(() async {
      for (final el in find.byType(Image).evaluate().toList()) {
        final img = el.widget as Image;
        try {
          await precacheImage(img.image, el, onError: (_, _) {});
        } catch (_) {}
      }
    });
    await t.pump(const Duration(milliseconds: 400));
  }
  await t.pump(const Duration(seconds: 1));
}

void main() {
  setUpAll(loadAppFonts);

  Future<AppStore> start(WidgetTester t, {String? email, String role = 'customer', ThemeMode mode = ThemeMode.light}) async {
    t.view.physicalSize = const Size(1080, 2340);
    t.view.devicePixelRatio = 2.625;
    addTearDown(t.view.reset);
    // Draw real shadows (tests normally draw them as outlines).
    debugDisableShadows = false;
    addTearDown(() => debugDisableShadows = true);
    final b = MemoryBackend.demo();
    final s = AppStore(b);
    if (email != null) await t.runAsync(() => s.signIn(email, 'demo123', role));
    s.booting = false;
    await t.pumpWidget(UtsavApp(store: s, themeMode: mode));
    await settle(t);
    return s;
  }

  Future<void> shot(WidgetTester t, String name) => expectLater(find.byType(UtsavApp), matchesGoldenFile('../build/screenshots/$name.png'));

  Future<void> open(WidgetTester t, Widget page) async {
    final nav = t.state<NavigatorState>(find.byType(Navigator).first);
    nav.push(MaterialPageRoute(builder: (_) => page));
    await t.pump();
    await t.pump(const Duration(milliseconds: 500));
    await settle(t);
  }

  testWidgets('welcome', (t) async {
    await start(t);
    await shot(t, '01-welcome');
  });

  testWidgets('customer home', (t) async {
    await start(t, email: 'priya@example.com');
    await shot(t, '02-home');
  });

  testWidgets('event, ceremony, section, vendor details', (t) async {
    final s = await start(t, email: 'priya@example.com');
    final w = s.myEvents.firstWhere((e) => e.type == 'wedding');
    await open(t, EventScreen(eventId: w.id));
    await shot(t, '03-event');
    final sang = w.subs.firstWhere((x) => x.name == 'Sangeeth');
    await open(t, SubScreen(eventId: w.id, subId: sang.id));
    await shot(t, '04-ceremony');
    final ph = sang.sections.firstWhere((c) => c.cat == 'photography');
    await open(t, SectionScreen(eventId: w.id, subId: sang.id, secId: ph.id));
    await shot(t, '05-section');
    final v = ph.vendors.first;
    await open(t, ArrangementScreen(ev: w.id, sub: sang.id, sec: ph.id, pid: v.pid));
    await shot(t, '06-brief');
    await open(t, ArrangementScreen(ev: w.id, sub: sang.id, sec: ph.id, pid: v.pid, startTab: 3));
    await shot(t, '07-messages');
    await open(t, ArrangementScreen(ev: w.id, sub: sang.id, sec: ph.id, pid: v.pid, startTab: 4));
    await shot(t, '08-agreement');
    final guests = sang.sections.firstWhere((c) => c.isGuests);
    await open(t, SectionScreen(eventId: w.id, subId: sang.id, secId: guests.id));
    await shot(t, '09-guests');
  });

  testWidgets('vendor search and portfolio', (t) async {
    final s = await start(t, email: 'priya@example.com');
    await t.tap(find.text('Vendors'));
    await t.pump();
    await settle(t);
    await shot(t, '10-search');
    final p = s.portfolios.firstWhere((x) => x.title == 'Mandap and stage design');
    await open(t, PortfolioScreen(pid: p.id));
    await shot(t, '11-portfolio');
  });

  testWidgets('vendor dashboard', (t) async {
    await start(t, email: 'lens@example.com', role: 'vendor');
    await shot(t, '12-vendor-dashboard');
  });

  testWidgets('dark theme', (t) async {
    await start(t, email: 'priya@example.com', mode: ThemeMode.dark);
    await shot(t, '13-home-dark');
  });
}
