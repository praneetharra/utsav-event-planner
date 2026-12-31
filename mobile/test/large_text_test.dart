import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:utsavdost/app.dart';
import 'package:utsavdost/data/store.dart';
import 'package:utsavdost/screens/arrangement_screen.dart';
import 'package:utsavdost/screens/event_screen.dart';
import 'package:utsavdost/screens/new_event_screen.dart';
import 'package:utsavdost/screens/portfolio_screen.dart';
import 'package:utsavdost/screens/section_screen.dart';
import 'package:utsavdost/screens/sub_screen.dart';

import 'support/fonts.dart';
import 'support/memory_backend.dart';

// Opens every main screen on a small phone with large system text, where layouts break first.
// Any overflow fails the test.
void main() {
  setUpAll(loadAppFonts);

  for (final (w, h, scale) in [(720.0, 1280.0, 1.3), (1080.0, 2340.0, 1.0)]) {
    testWidgets('screens fit at ${w.toInt()}x${h.toInt()}, text x$scale', (t) async {
      t.view.physicalSize = Size(w, h);
      t.view.devicePixelRatio = 2;
      t.platformDispatcher.textScaleFactorTestValue = scale;
      addTearDown(t.view.reset);
      addTearDown(t.platformDispatcher.clearTextScaleFactorTestValue);
      final s = AppStore(MemoryBackend.demo());
      await t.runAsync(() => s.signIn('priya@example.com', 'demo123', 'customer'));
      s.booting = false;
      await t.pumpWidget(UtsavApp(store: s, themeMode: ThemeMode.light));
      await t.pumpAndSettle();
      Future<void> open(Widget page) async {
        t.state<NavigatorState>(find.byType(Navigator).first).push(MaterialPageRoute(builder: (_) => page));
        await t.pumpAndSettle();
      }

      final wed = s.myEvents.firstWhere((e) => e.type == 'wedding');
      await open(EventScreen(eventId: wed.id));
      for (final sub in wed.subs) {
        await open(SubScreen(eventId: wed.id, subId: sub.id));
        for (final c in sub.sections) {
          await open(SectionScreen(eventId: wed.id, subId: sub.id, secId: c.id));
          for (final v in c.vendors.take(1)) {
            for (var tab = 0; tab < 5; tab++) {
              await open(ArrangementScreen(ev: wed.id, sub: sub.id, sec: c.id, pid: v.pid, startTab: tab));
            }
          }
        }
      }
      for (final p in s.portfolios.take(6)) {
        await open(PortfolioScreen(pid: p.id));
      }
      await open(const NewEventScreen());
      for (final tab in ['Events', 'Vendors', 'You', 'Home']) {
        t.state<NavigatorState>(find.byType(Navigator).first).popUntil((r) => r.isFirst);
        await t.pumpAndSettle();
        await t.tap(find.text(tab).last);
        await t.pumpAndSettle();
      }

      // The vendor side.
      await t.runAsync(s.signOut);
      await t.runAsync(() => s.signIn('lens@example.com', 'demo123', 'vendor'));
      await t.pumpAndSettle();
      for (final tab in ['Portfolios', 'Customers', 'You', 'Dashboard']) {
        await t.tap(find.text(tab).last);
        await t.pumpAndSettle();
      }
      for (final a in s.leads) {
        await open(ArrangementScreen(ev: a.eventId, sub: a.sub, sec: a.sec, pid: a.pid, startTab: 4));
      }
    });
  }
}
