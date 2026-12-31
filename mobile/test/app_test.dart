import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:utsavdost/app.dart';
import 'package:utsavdost/data/store.dart';

import 'support/fonts.dart';
import 'support/memory_backend.dart';

// Taps through the main flows the way a person would, on the demo data.
void main() {
  setUpAll(loadAppFonts);

  Future<(AppStore, MemoryBackend)> launch(WidgetTester t) async {
    t.view.physicalSize = const Size(1080, 2340);
    t.view.devicePixelRatio = 2.625;
    addTearDown(t.view.reset);
    final b = MemoryBackend.demo();
    final s = AppStore(b);
    await t.runAsync(s.boot);
    await t.pumpWidget(UtsavApp(store: s, themeMode: ThemeMode.light));
    await t.pumpAndSettle();
    return (s, b);
  }

  Future<void> settle(WidgetTester t) async {
    for (var i = 0; i < 6; i++) {
      await t.runAsync(() => Future.delayed(const Duration(milliseconds: 20)));
      await t.pump(const Duration(milliseconds: 300));
    }
  }

  testWidgets('log in with a demo account, plan, brief a vendor and message them', (t) async {
    final (s, b) = await launch(t);
    expect(find.text('Try the demo'), findsOneWidget);
    await t.tap(find.text('Try the demo'));
    await t.pumpAndSettle();
    await t.tap(find.text('Priya'));
    await settle(t);
    expect(s.me?.name, 'Priya');
    await t.pumpAndSettle();
    expect(find.text('Your events'), findsOneWidget);

    // Open the wedding, then the Sangeeth.
    await t.tap(find.text("Priya & Arjun's wedding").first);
    await t.pumpAndSettle();
    expect(find.text('Ceremonies'), findsOneWidget);
    await t.scrollUntilVisible(find.text('Sangeeth'), 300, scrollable: find.byType(Scrollable).first);
    // Move it clear of the floating "Ceremony" button before tapping.
    await t.drag(find.byType(Scrollable).first, const Offset(0, -250));
    await t.pumpAndSettle();
    await t.tap(find.text('Sangeeth'));
    await t.pumpAndSettle();
    expect(find.text('Sections'), findsOneWidget);

    // Photography section: open the vendor's details and send a message.
    await t.tap(find.text('Photography').first);
    await t.pumpAndSettle();
    expect(find.text('Lens & Light Studio'), findsWidgets);
    await t.tap(find.text('Details & messages'));
    await t.pumpAndSettle();
    await t.tap(find.text('Messages'));
    await t.pumpAndSettle();
    await t.enterText(find.byType(TextField).last, 'Can you send the drone add-on price?');
    await t.tap(find.byTooltip('Send'));
    await settle(t);
    expect(b.tables['utsav_messages']!.last['body'], 'Can you send the drone add-on price?');
    await t.pumpAndSettle();
    expect(find.text('Can you send the drone add-on price?'), findsOneWidget);
  });

  testWidgets('create a new event from the Events tab', (t) async {
    final (s, b) = await launch(t);
    await t.runAsync(() => s.signIn('priya@example.com', 'demo123', 'customer'));
    await t.pumpAndSettle();
    await t.tap(find.text('Events'));
    await t.pumpAndSettle();
    await t.tap(find.text('New event'));
    await t.pumpAndSettle();
    await t.tap(find.text('Housewarming'));
    await t.pump();
    await t.enterText(find.widgetWithText(TextField, 'Name of the event'), 'Our new flat');
    await t.tap(find.textContaining('Create with'));
    await settle(t);
    await t.pumpAndSettle();
    expect(b.tables['utsav_events']!.any((e) => e['name'] == 'Our new flat'), isTrue);
    expect(find.text('Our new flat'), findsWidgets);
  });

  testWidgets('a vendor sees their customers', (t) async {
    final (s, _) = await launch(t);
    await t.runAsync(() => s.signIn('lens@example.com', 'demo123', 'vendor'));
    await t.pumpAndSettle();
    expect(find.text('Lens & Light Studio'), findsOneWidget);
    expect(find.text('Customers working with you'), findsOneWidget);
    await t.tap(find.text('Portfolios'));
    await t.pumpAndSettle();
    expect(find.text('Candid wedding photography'), findsOneWidget);
  });

  testWidgets('a view-only helper cannot edit', (t) async {
    final (s, _) = await launch(t);
    await t.runAsync(() => s.signIn('meera@example.com', 'demo123', 'customer'));
    await t.pumpAndSettle();
    expect(find.text('Shared with you'), findsOneWidget);
    await t.tap(find.text("Priya & Arjun's wedding").first);
    await t.pumpAndSettle();
    expect(find.textContaining('You can view this event'), findsOneWidget);
    expect(find.text('Ceremony'), findsNothing, reason: 'no add button');
  });
}
