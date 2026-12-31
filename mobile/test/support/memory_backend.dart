import 'dart:convert';
import 'dart:io';
import 'dart:typed_data';

import 'package:utsavdost/config.dart';
import 'package:utsavdost/data/backend.dart';
import 'package:utsavdost/data/models.dart';

// An in-memory stand-in for the Supabase project, loaded with a copy of the real demo data
// (test/fixtures/demo.json). It copies the database's access rules and the agreement trigger,
// so the tests exercise the same rules the phone meets in production.
class MemoryBackend implements Backend {
  MemoryBackend(Map<String, dynamic> seed) {
    for (final k in ['profiles', 'vendors', 'portfolios', 'events', 'shares', 'arrangements', 'messages']) {
      tables['utsav_$k'] = [for (final r in (seed[k] as List? ?? [])) Map<String, dynamic>.from(r as Map)];
    }
  }

  static MemoryBackend demo() => MemoryBackend(jsonDecode(File('test/fixtures/demo.json').readAsStringSync()) as Map<String, dynamic>);

  final Map<String, List<Json>> tables = {};
  final List<String> log = [];
  String? uid;
  String passwordFor(String email) => 'demo123';
  int uploads = 0;

  Json? get _me => tables['utsav_profiles']!.where((p) => p['id'] == uid).firstOrNull;
  String get _email => str(_me?['email']).toLowerCase();

  Profile _profile(Json p) => Profile(id: str(p['id']), role: str(p['role']), email: str(p['email']), name: str(p['name']), city: str(p['city']));

  @override
  Future<Profile?> currentProfile() async => _me == null ? null : _profile(_me!);

  @override
  Future<Profile> signIn(String email, String password) async {
    final p = tables['utsav_profiles']!.where((x) => x['email'] == email.toLowerCase()).firstOrNull;
    if (p == null || password != passwordFor(email)) throw AuthFailure('That email and password did not match.');
    uid = str(p['id']);
    return _profile(p);
  }

  @override
  Future<SignUpResult> signUp(String email, String password, Map<String, String> meta) async {
    if (tables['utsav_profiles']!.any((x) => x['email'] == email)) throw AuthFailure('There is already an account with that email. Try logging in.');
    final id = newId();
    final p = {'id': id, 'role': meta['role'], 'name': meta['name'], 'city': meta['city'] ?? '', 'email': email};
    tables['utsav_profiles']!.add(p);
    if (meta['role'] == 'vendor') {
      tables['utsav_vendors']!.add({
        'id': newId(),
        'user_id': id,
        'business': meta['business']!.isEmpty ? meta['name'] : meta['business'],
        'phone': meta['phone'] ?? '',
        'email': email,
        'city': meta['city'] ?? '',
        'area': '',
        'about': '',
      });
    }
    uid = id;
    return SignUpResult(_profile(p));
  }

  @override
  Future<void> signOut() async => uid = null;

  @override
  Future<void> updateProfile(String id, String name, String city) async {
    final p = tables['utsav_profiles']!.firstWhere((x) => x['id'] == id);
    p['name'] = name;
    p['city'] = city;
  }

  // ---------- the database's access rules ----------
  String? evRole(String eid) {
    final e = tables['utsav_events']!.where((x) => x['id'] == eid).firstOrNull;
    if (e != null && e['customer_id'] == uid) return 'owner';
    final sh = tables['utsav_shares']!.where((s) => s['event_id'] == eid && s['scope'] == 'event' && s['email'] == _email).toList();
    if (sh.isEmpty) return null;
    return sh.any((s) => s['role'] == 'manage') ? 'manage' : 'view';
  }

  bool isVendorOf(String pid) {
    final p = tables['utsav_portfolios']!.where((x) => x['id'] == pid).firstOrNull;
    if (p == null) return false;
    return tables['utsav_vendors']!.any((v) => v['id'] == p['vendor_id'] && v['user_id'] == uid);
  }

  String? arrRole(String eid, String sub, String sec, String pid) {
    final er = evRole(eid);
    if (er == 'owner' || er == 'manage') return er;
    if (isVendorOf(pid)) return 'vendor';
    final sh = tables['utsav_shares']!
        .where((s) => s['event_id'] == eid && s['scope'] == 'arr' && s['sub'] == sub && s['sec'] == sec && s['pid'] == pid && s['email'] == _email)
        .toList();
    if (sh.isNotEmpty) return sh.any((s) => s['role'] == 'manage') ? 'manage' : 'view';
    return er;
  }

  bool canRead(String table, Json r) => switch (table) {
    'utsav_profiles' => r['id'] == uid,
    'utsav_vendors' || 'utsav_portfolios' => true,
    'utsav_events' => evRole(str(r['id'])) != null,
    'utsav_shares' => r['email'] == _email || const ['owner', 'manage'].contains(evRole(str(r['event_id']))),
    'utsav_arrangements' || 'utsav_messages' => arrRole(str(r['event_id']), str(r['sub']), str(r['sec']), str(r['pid'])) != null,
    _ => false,
  };

  bool canWrite(String table, Json r, String op) {
    switch (table) {
      case 'utsav_events':
        if (op == 'insert') return r['customer_id'] == uid;
        final role = evRole(str(r['id']));
        return op == 'delete' ? role == 'owner' : (role == 'owner' || role == 'manage');
      case 'utsav_shares':
        return const ['owner', 'manage'].contains(evRole(str(r['event_id'])));
      case 'utsav_arrangements':
        final role = arrRole(str(r['event_id']), str(r['sub']), str(r['sec']), str(r['pid']));
        if (op == 'update') return const ['owner', 'manage', 'vendor'].contains(role);
        return const ['owner', 'manage'].contains(evRole(str(r['event_id'])));
      case 'utsav_messages':
        final role = arrRole(str(r['event_id']), str(r['sub']), str(r['sec']), str(r['pid']));
        if (role == 'vendor') return r['by_side'] == 'vendor';
        return (role == 'owner' || role == 'manage') && r['by_side'] == 'customer';
      case 'utsav_vendors':
        return r['user_id'] == uid;
      case 'utsav_portfolios':
        return tables['utsav_vendors']!.any((v) => v['id'] == r['vendor_id'] && v['user_id'] == uid);
    }
    return false;
  }

  @override
  Future<DataSnapshot> loadAll() async {
    log.add('load');
    List<Json> q(String t) => [
      for (final r in tables[t]!)
        if (canRead(t, r)) jsonDecode(jsonEncode(r)) as Json,
    ];
    final msgs = q('utsav_messages')..sort((a, b) => str(a['at']).compareTo(str(b['at'])));
    return DataSnapshot(
      vendors: q('utsav_vendors'),
      portfolios: q('utsav_portfolios'),
      events: q('utsav_events'),
      shares: q('utsav_shares'),
      arrangements: q('utsav_arrangements'),
      messages: msgs,
    );
  }

  bool _matches(Json r, Json match) => match.entries.every((e) => r[e.key] == e.value);

  @override
  Future<Json?> insert(String table, Json row) async {
    final r = jsonDecode(jsonEncode(row)) as Json;
    if (table == 'utsav_messages') {
      r['id'] ??= newId();
      r['author'] = uid;
      r['at'] ??= DateTime.now().toUtc().toIso8601String();
    }
    if (table == 'utsav_shares') r['by_user'] = uid;
    if (!canWrite(table, r, 'insert')) throw StateError('row level security: insert on $table refused');
    final pk = table == 'utsav_arrangements' ? ['event_id', 'sub', 'sec', 'pid'] : ['id'];
    if (tables[table]!.any((x) => pk.every((k) => x[k] == r[k]))) throw StateError('duplicate key in $table');
    tables[table]!.add(r);
    log.add('insert $table');
    return jsonDecode(jsonEncode(r)) as Json;
  }

  @override
  Future<Json?> update(String table, Json match, Json changes) async {
    Json? out;
    for (final r in tables[table]!.where((r) => _matches(r, match))) {
      if (!canWrite(table, r, 'update')) throw StateError('row level security: update on $table refused');
      final old = jsonDecode(jsonEncode(r)) as Json;
      r.addAll(jsonDecode(jsonEncode(changes)) as Json);
      if (table == 'utsav_arrangements') _guard(old, r);
      out = jsonDecode(jsonEncode(r)) as Json;
    }
    log.add('update $table ${changes.keys.join(',')}');
    return out;
  }

  // Copy of utsav_guard_arrangement: vendors can't change the brief, list or saved context; each side
  // controls only its own tick; the other side's tick stays while the terms stay the same.
  void _guard(Json old, Json r) {
    final role = arrRole(str(old['event_id']), str(old['sub']), str(old['sec']), str(old['pid']));
    final String other;
    if (role == 'vendor') {
      r['brief'] = old['brief'];
      r['list'] = old['list'];
      r['ctx'] = old['ctx'];
      other = 'okCustomer';
    } else {
      other = 'okVendor';
    }
    final od = asMap(old['deal']), nd = asMap(r['deal']);
    final same = ['price', 'advance', 'includes', 'terms'].every((k) => jsonEncode(od[k]) == jsonEncode(nd[k]));
    nd[other] = same ? (od[other] ?? false) : false;
    r['deal'] = nd;
    r['updated_at'] = DateTime.now().toUtc().toIso8601String();
  }

  @override
  Future<void> delete(String table, Json match) async {
    final rows = tables[table]!.where((r) => _matches(r, match)).toList();
    for (final r in rows) {
      if (!canWrite(table, r, 'delete')) throw StateError('row level security: delete on $table refused');
    }
    tables[table]!.removeWhere((r) => rows.contains(r));
    // Deleting an event or arrangement cascades, as in the database.
    if (table == 'utsav_events') {
      for (final t in ['utsav_arrangements', 'utsav_shares', 'utsav_messages']) {
        tables[t]!.removeWhere((x) => rows.any((e) => e['id'] == x['event_id']));
      }
    }
    if (table == 'utsav_arrangements') {
      tables['utsav_messages']!.removeWhere((m) => rows.any((a) => ['event_id', 'sub', 'sec', 'pid'].every((k) => a[k] == m[k])));
    }
    log.add('delete $table');
  }

  @override
  Future<List<Json>> select(String table, Json match, {String? orderBy}) async {
    final rows = [
      for (final r in tables[table]!)
        if (_matches(r, match) && canRead(table, r)) jsonDecode(jsonEncode(r)) as Json,
    ];
    if (orderBy != null) rows.sort((a, b) => str(a[orderBy]).compareTo(str(b[orderBy])));
    return rows;
  }

  @override
  Future<String> uploadPhoto(Uint8List jpeg) async {
    uploads++;
    return '${AppConfig.photoBase}$uid/${newId()}.jpg';
  }
}
