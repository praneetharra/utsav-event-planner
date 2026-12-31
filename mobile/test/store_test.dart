import 'package:flutter_test/flutter_test.dart';
import 'package:utsavdost/data/backend.dart';
import 'package:utsavdost/data/models.dart';
import 'package:utsavdost/data/store.dart';

import 'support/memory_backend.dart';

Future<(AppStore, MemoryBackend)> signedIn(String email, String role) async {
  final b = MemoryBackend.demo();
  final s = AppStore(b);
  await s.signIn(email, 'demo123', role);
  return (s, b);
}

void main() {
  group('sign in', () {
    test('a customer account cannot log in on the vendor side', () async {
      final s = AppStore(MemoryBackend.demo());
      expect(() => s.signIn('priya@example.com', 'demo123', 'vendor'), throwsA(isA<AuthFailure>()));
    });
    test('a wrong password is refused', () async {
      final s = AppStore(MemoryBackend.demo());
      expect(() => s.signIn('priya@example.com', 'nope', 'customer'), throwsA(isA<AuthFailure>()));
    });
    test('sign up as a vendor makes a business listing', () async {
      final b = MemoryBackend.demo();
      final s = AppStore(b);
      expect(await s.signUp(role: 'vendor', name: 'Asha', email: 'asha@example.com', password: 'secret1', city: 'Pune', business: 'Asha Arts'), isTrue);
      expect(s.me!.isVendor, isTrue);
      expect(s.myVendor!.business, 'Asha Arts');
    });
  });

  group('what each demo account sees', () {
    test('Priya owns the wedding and the birthday', () async {
      final (s, _) = await signedIn('priya@example.com', 'customer');
      expect(s.myEvents.map((e) => e.name), containsAll(["Priya & Arjun's wedding", 'Aarav turns 5']));
      final w = s.myEvents.firstWhere((e) => e.type == 'wedding');
      expect(w.subs.map((x) => x.name), containsAll(['Mehendi', 'Sangeeth', 'Haldi', 'Wedding day', 'Reception']));
      expect(s.eventRole(w), 'owner');
      expect(s.portfolios.length, 18);
    });
    test('Meera can view the whole wedding but not change it', () async {
      final (s, _) = await signedIn('meera@example.com', 'customer');
      expect(s.myEvents, isEmpty);
      expect(s.sharedEvents.single.type, 'wedding');
      expect(s.eventRole(s.sharedEvents.single), 'view');
      expect(s.canEditEvent(s.sharedEvents.single), isFalse);
    });
    test('Kiran can edit one vendor\'s details only', () async {
      final (s, _) = await signedIn('kiran@example.com', 'customer');
      expect(s.events, isEmpty);
      final a = s.arrsSharedWithMe.single;
      expect(a.subName, 'Sangeeth');
      expect(s.arrRole(a.eventId, a.sub, a.sec, a.pid), 'manage');
    });
    test('Ravi (Lens & Light) sees the plans his portfolios are in', () async {
      final (s, _) = await signedIn('lens@example.com', 'vendor');
      expect(s.myVendor!.business, 'Lens & Light Studio');
      expect(s.leads, isNotEmpty);
      expect(s.leads.every((a) => s.arrRole(a.eventId, a.sub, a.sec, a.pid) == 'vendor'), isTrue);
      expect(s.events, isEmpty, reason: 'vendors read the saved context, not the event');
    });
  });

  group('planning', () {
    test('creating an event saves it with its ceremonies and default sections', () async {
      final (s, b) = await signedIn('priya@example.com', 'customer');
      final e = await s.createEvent(type: 'housewarming', name: 'New home', date: '2027-05-01', city: 'Pune', budget: 50000, subNames: ['Puja', 'Lunch']);
      await s.flush();
      final row = b.tables['utsav_events']!.firstWhere((r) => r['id'] == e.id);
      expect((row['subs'] as List).length, 2);
      final secs = ((row['subs'] as List).first as Map)['sections'] as List;
      expect(secs.map((c) => (c as Map)['title']), ['Photography', 'Catering', 'Decor', 'Guest list']);
      expect(row['owner_name'], 'Priya');
    });

    test('adding a vendor makes its details row, removing it deletes the row', () async {
      final (s, b) = await signedIn('priya@example.com', 'customer');
      final e = await s.createEvent(type: 'birthday', name: 'Test party', date: '', city: '', budget: 0, subNames: ['Birthday party']);
      final sub = e.subs.first;
      final p = s.portfolios.firstWhere((x) => x.title == 'Birthday party buffets');
      final (sec, already) = s.addVendorTo(e, sub, null, p);
      expect(already, isFalse);
      expect(sec.title, 'Catering');
      await s.flush();
      final arr = b.tables['utsav_arrangements']!.where((r) => r['event_id'] == e.id).toList();
      expect(arr.length, 1);
      expect((arr.single['ctx'] as Map)['sub_name'], 'Birthday party');
      expect(s.addVendorTo(e, sub, null, p).$2, isTrue, reason: 'adding twice says it is already there');
      s.removeVendor(e, sec, p.id);
      await s.flush();
      expect(b.tables['utsav_arrangements']!.where((r) => r['event_id'] == e.id), isEmpty);
    });

    test('renaming a ceremony updates the saved context vendors read', () async {
      final (s, b) = await signedIn('priya@example.com', 'customer');
      final w = s.myEvents.firstWhere((e) => e.type == 'wedding');
      final sang = w.subs.firstWhere((x) => x.name == 'Sangeeth');
      sang.name = 'Sangeet night';
      s.touchEvent(w, now: true);
      await s.flush();
      final rows = b.tables['utsav_arrangements']!.where((r) => r['sub'] == sang.id);
      expect(rows, isNotEmpty);
      expect(rows.every((r) => (r['ctx'] as Map)['sub_name'] == 'Sangeet night'), isTrue);
    });

    test('saving keeps fields the phone does not know about', () async {
      final (s, b) = await signedIn('priya@example.com', 'customer');
      final w = s.myEvents.firstWhere((e) => e.type == 'wedding');
      final raw = b.tables['utsav_events']!.firstWhere((r) => r['id'] == w.id);
      ((raw['subs'] as List).first as Map)['futureField'] = 'keep me';
      await s.refresh();
      final w2 = s.myEvents.firstWhere((e) => e.type == 'wedding');
      w2.subs.first.venue = 'Somewhere new';
      s.touchEvent(w2, now: true);
      await s.flush();
      final saved = b.tables['utsav_events']!.firstWhere((r) => r['id'] == w.id);
      expect(((saved['subs'] as List).first as Map)['futureField'], 'keep me');
      expect(((saved['subs'] as List).first as Map)['venue'], 'Somewhere new');
      expect(b.log.where((l) => l.startsWith('update utsav_events')).last, 'update utsav_events subs', reason: 'only changed columns are sent');
    });

    test('Meera\'s view-only access never writes', () async {
      final (s, b) = await signedIn('meera@example.com', 'customer');
      final w = s.sharedEvents.single;
      w.subs.first.venue = 'Changed';
      s.touchEvent(w, now: true);
      await s.flush();
      expect(b.log.where((l) => l.startsWith('update')), isEmpty);
    });

    test('deleting an event removes it and its details', () async {
      final (s, b) = await signedIn('priya@example.com', 'customer');
      final bd = s.myEvents.firstWhere((e) => e.type == 'birthday');
      await s.deleteEvent(bd);
      expect(b.tables['utsav_events']!.any((r) => r['id'] == bd.id), isFalse);
      expect(b.tables['utsav_arrangements']!.any((r) => r['event_id'] == bd.id), isFalse);
    });
  });

  group('agreement and messages', () {
    test('changing a term clears both ticks; each side ticks only its own box', () async {
      final b = MemoryBackend.demo();
      final cust = AppStore(b);
      await cust.signIn('priya@example.com', 'demo123', 'customer');
      final a = cust.arrs.values.firstWhere((x) => x.deal.okVendor && cust.pfById(x.pid)?.title == 'Candid wedding photography');
      cust.setTick(a, true);
      await cust.flush();
      Json row() => b.tables['utsav_arrangements']!.firstWhere((r) => arrKey(str(r['event_id']), str(r['sub']), str(r['sec']), str(r['pid'])) == a.key);
      expect((row()['deal'] as Map)['okCustomer'], isTrue);
      expect((row()['deal'] as Map)['okVendor'], isTrue);
      expect(cust.setDealTerm(a, 'price', '65000'), isTrue);
      await cust.flush();
      expect((row()['deal'] as Map)['okCustomer'], isFalse);
      expect((row()['deal'] as Map)['okVendor'], isFalse);

      // The vendor ticks; the customer's box stays as the customer left it.
      b.uid = null;
      final ven = AppStore(b);
      await ven.signIn('lens@example.com', 'demo123', 'vendor');
      final va = ven.arrs[a.key]!;
      ven.setTick(va, true);
      await ven.flush();
      expect((row()['deal'] as Map)['okVendor'], isTrue);
      expect((row()['deal'] as Map)['okCustomer'], isFalse);
    });

    test('a vendor cannot change the brief', () async {
      final (s, b) = await signedIn('lens@example.com', 'vendor');
      final a = s.leads.first;
      a.brief['style'] = 'vendor edit';
      a.dealMap['includes'] = 'Drone shots';
      s.touchArr(a, now: true);
      await s.flush();
      final row = b.tables['utsav_arrangements']!.firstWhere((r) => r['event_id'] == a.eventId && r['sub'] == a.sub && r['sec'] == a.sec && r['pid'] == a.pid);
      expect((row['brief'] as Map)['style'], isNot('vendor edit'));
      expect((row['deal'] as Map)['includes'], 'Drone shots');
    });

    test('messages go out on the right side', () async {
      final (s, b) = await signedIn('lens@example.com', 'vendor');
      final a = s.leads.first;
      await s.sendMessage(a, 'Happy to help with the couple portraits.');
      await s.flush();
      final m = b.tables['utsav_messages']!.last;
      expect(m['by_side'], 'vendor');
      expect(m['name'], 'Lens & Light Studio');
      expect(s.messagesFor(a).last.pending, isFalse);
    });

    test('Kiran can brief the photographer but Meera cannot', () async {
      final (k, b) = await signedIn('kiran@example.com', 'customer');
      final a = k.arrsSharedWithMe.single;
      a.brief['poses'] = 'Kiran added this';
      k.touchArr(a, now: true);
      await k.flush();
      expect(b.tables['utsav_arrangements']!.any((r) => (r['brief'] as Map)['poses'] == 'Kiran added this'), isTrue);

      b.uid = null;
      final m = AppStore(b);
      await m.signIn('meera@example.com', 'demo123', 'customer');
      final ma = m.arr(a.eventId, a.sub, a.sec, a.pid)!;
      expect(m.arrRole(a.eventId, a.sub, a.sec, a.pid), 'view');
      ma.brief['poses'] = 'Meera tries';
      m.touchArr(ma, now: true);
      await m.flush();
      expect(b.tables['utsav_arrangements']!.any((r) => (r['brief'] as Map)['poses'] == 'Meera tries'), isFalse);
    });
  });

  group('sharing', () {
    test('share the whole event and change the access', () async {
      final (s, b) = await signedIn('priya@example.com', 'customer');
      final w = s.myEvents.firstWhere((e) => e.type == 'wedding');
      expect(await s.addShare(w, email: 'not an email', name: '', role: 'view'), isNotNull);
      expect(await s.addShare(w, email: 'Dev@Example.com', name: 'Dev', role: 'view'), isNull);
      await s.flush();
      final row = b.tables['utsav_shares']!.firstWhere((r) => r['email'] == 'dev@example.com');
      expect(row['scope'], 'event');
      s.setShareRole(s.shares.firstWhere((x) => x.email == 'dev@example.com'), 'manage');
      await s.flush();
      expect(b.tables['utsav_shares']!.firstWhere((r) => r['email'] == 'dev@example.com')['role'], 'manage');
    });
  });

  group('search and text', () {
    test('search by words, service, city and price', () async {
      final (s, _) = await signedIn('priya@example.com', 'customer');
      expect(s.search(text: 'candid').map((p) => p.title), contains('Candid wedding photography'));
      expect(s.search(cat: 'catering', city: 'Bengaluru').map((p) => p.title), ['Traditional banana-leaf meals']);
      expect(s.search(maxPrice: 1000).every((p) => p.price <= 1000), isTrue);
      expect(s.search(text: 'jubilee hills').isNotEmpty, isTrue);
    });
    test('event text lists every ceremony', () async {
      final (s, _) = await signedIn('priya@example.com', 'customer');
      final w = s.myEvents.firstWhere((e) => e.type == 'wedding');
      final t = s.eventText(w);
      for (final sub in w.subs) {
        expect(t, contains(sub.name));
      }
    });
  });

  group('formatting', () {
    test('money in the Indian style', () {
      expect(money(60000), '₹60,000');
      expect(money(250000), '₹2,50,000');
      expect(money(12500000), '₹1,25,00,000');
      expect(money(650), '₹650');
      expect(moneyShort(250000), '₹2.5L');
      expect(moneyShort(12000000), '₹1.2Cr');
      expect(moneyShort(45000), '₹45K');
    });
    test('dates and times', () {
      expect(fmtTime('19:00'), '7:00 PM');
      expect(fmtTime('09:05'), '9:05 AM');
      expect(fmtDateLong('2027-02-12'), 'Fri, 12 Feb 2027');
      expect(untilText('2027-01-02', now: DateTime(2027, 1, 1)), 'Tomorrow');
      expect(untilText('2027-01-11', now: DateTime(2027, 1, 1)), '10 days to go');
    });
    test('new ids are version 4 UUIDs', () {
      expect(RegExp(r'^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$').hasMatch(newId()), isTrue);
    });
  });
}
