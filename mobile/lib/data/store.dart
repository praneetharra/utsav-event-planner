import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';

import 'backend.dart';
import 'catalog.dart';
import 'models.dart';

// The app's state: who is signed in and everything they can see, with the actions that change it.
// Writes go to the server one at a time, in order, so a later change never lands before an earlier one.
class AppStore extends ChangeNotifier {
  AppStore(this.backend);
  final Backend backend;

  Profile? me;
  bool booting = true, loading = false;
  String? lastError;
  // Shows a short message on screen (set by the app shell).
  void Function(String message)? onNotice;

  List<Vendor> vendors = [];
  List<Portfolio> portfolios = [];
  List<EventM> events = [];
  List<Share> shares = [];
  final Map<String, Arrangement> arrs = {};
  final Map<String, List<Message>> msgs = {};
  final Map<String, String> _names = {};

  // What the server holds, as last loaded or saved.
  final Map<String, String> _savedEvents = {};
  final Set<String> _dbArrKeys = {};
  final Map<String, String> _savedCtx = {};

  Future<void> _q = Future.value();
  int _pendingWrites = 0;
  bool get saving => _pendingWrites > 0;

  // ---------- sign in ----------
  Future<void> boot() async {
    try {
      me = await backend.currentProfile();
      if (me != null) await load();
    } catch (e) {
      lastError = '$e';
    }
    booting = false;
    notifyListeners();
  }

  Future<void> signIn(String email, String password, String role) async {
    final p = await backend.signIn(email.trim().toLowerCase(), password);
    if (p.role != role) {
      await backend.signOut();
      throw AuthFailure(
        role == 'vendor'
            ? 'That is a customer account. Switch to "I\'m planning an event" to log in.'
            : 'That is a vendor account. Switch to "I\'m a vendor" to log in.',
      );
    }
    me = p;
    await load();
  }

  // Returns false when the account needs its email confirmed before it can log in.
  Future<bool> signUp({
    required String role,
    required String name,
    required String email,
    required String password,
    String city = '',
    String business = '',
    String phone = '',
  }) async {
    final res = await backend.signUp(email.trim().toLowerCase(), password, {
      'role': role,
      'name': name.trim(),
      'city': city,
      'business': business.trim(),
      'phone': phone.trim(),
    });
    if (res.profile == null) return false;
    me = res.profile;
    await load();
    return true;
  }

  Future<void> signOut() async {
    await flush();
    await backend.signOut();
    me = null;
    vendors = [];
    portfolios = [];
    events = [];
    shares = [];
    arrs.clear();
    msgs.clear();
    _savedEvents.clear();
    _dbArrKeys.clear();
    _savedCtx.clear();
    notifyListeners();
  }

  Future<void> saveProfile(String name, String city) async {
    final p = me;
    if (p == null) return;
    p.name = name.trim();
    p.city = city;
    notifyListeners();
    await _write(() => backend.updateProfile(p.id, p.name, p.city));
  }

  // ---------- loading ----------
  Future<void> load() async {
    loading = true;
    notifyListeners();
    try {
      final s = await backend.loadAll();
      _apply(s);
      lastError = null;
    } catch (e) {
      lastError = 'Could not load your plans. Check your connection and pull down to try again.';
    }
    loading = false;
    notifyListeners();
  }

  Future<void> refresh() async {
    await flush();
    await load();
  }

  void _apply(DataSnapshot s) {
    _names.clear();
    if (me != null) _names[me!.id] = me!.name;
    vendors = s.vendors.map(Vendor.new).toList();
    portfolios = s.portfolios.map(Portfolio.new).toList()..sort((a, b) => (a.created ?? DateTime(2000)).compareTo(b.created ?? DateTime(2000)));
    events = s.events.map((e) => EventM(e)).toList();
    for (final e in events) {
      _names.putIfAbsent(e.customerId, () => e.ownerName);
    }
    shares = s.shares.map(Share.new).toList();
    arrs.clear();
    _dbArrKeys.clear();
    _savedCtx.clear();
    _savedArrRows.clear();
    for (final a in s.arrangements.map(Arrangement.new)) {
      arrs[a.key] = a;
      _dbArrKeys.add(a.key);
      _savedCtx[a.key] = jsonEncode(a.ctx);
      _savedArrRows[a.key] = _arrJson(a);
      if (a.customerId.isNotEmpty) _names.putIfAbsent(a.customerId, () => a.ownerName);
    }
    msgs.clear();
    for (final m in s.messages) {
      final k = arrKey(str(m['event_id']), str(m['sub']), str(m['sec']), str(m['pid']));
      (msgs[k] ??= []).add(Message(m));
    }
    _savedEvents.clear();
    for (final e in events) {
      _savedEvents[e.id] = jsonEncode(e.toRow());
    }
  }

  // ---------- writes ----------
  Future<T?> _write<T>(Future<T> Function() op) {
    _pendingWrites++;
    notifyListeners();
    final c = Completer<T?>();
    _q = _q.then((_) async {
      try {
        c.complete(await op());
      } catch (e) {
        debugPrint('save failed: $e');
        lastError = 'A change could not be saved. Check your connection and try again.';
        onNotice?.call(lastError!);
        c.complete(null);
      } finally {
        _pendingWrites--;
        notifyListeners();
      }
    });
    return c.future;
  }

  final Map<String, Timer> _timers = {};
  // Saves an event a moment after the last change, so typing doesn't send a request per letter.
  void touchEvent(EventM e, {bool now = false}) {
    notifyListeners();
    _timers.remove(e.id)?.cancel();
    if (now) {
      _write(() => _saveEvent(e));
    } else {
      _timers[e.id] = Timer(const Duration(milliseconds: 600), () {
        _timers.remove(e.id);
        _write(() => _saveEvent(e));
      });
    }
  }

  Future<void> flush() async {
    for (final id in _timers.keys.toList()) {
      _timers.remove(id)?.cancel();
      final e = events.where((x) => x.id == id).firstOrNull;
      if (e != null) _write(() => _saveEvent(e));
    }
    for (final k in _arrTimers.keys.toList()) {
      _arrTimers.remove(k)?.cancel();
      final a = arrs[k];
      if (a != null) _write(() => _saveArr(a));
    }
    await _q;
  }

  Future<void> _saveEvent(EventM e) async {
    if (!canEditEvent(e)) return;
    final row = e.toRow();
    final json = jsonEncode(row);
    final old = _savedEvents[e.id];
    if (old == null) {
      await backend.insert('utsav_events', row);
    } else if (old != json) {
      final prev = jsonDecode(old) as Json;
      final changed = <String, dynamic>{};
      for (final k in row.keys) {
        if (k == 'id' || k == 'customer_id') continue;
        if (jsonEncode(row[k]) != jsonEncode(prev[k])) changed[k] = row[k];
      }
      if (changed.isNotEmpty) await backend.update('utsav_events', {'id': e.id}, changed);
    }
    _savedEvents[e.id] = json;
    await _syncArrangements(e);
  }

  Json _ctxFor(EventM e, Sub s, Section c, SecVendor v) => {
    'event_name': e.name,
    'type': e.type,
    'customer_id': e.customerId,
    'owner_name': e.ownerName,
    'sub_name': s.name,
    'sub_date': s.date,
    'sub_time': s.time,
    'venue': s.venue,
    'sec_title': c.title,
    'status': v.status,
  };

  // Each vendor in a section has an arrangement row. Add rows for new vendors, remove rows for
  // vendors taken out, and keep the saved event details (ctx) current for vendors and helpers.
  Future<void> _syncArrangements(EventM e) async {
    final want = <String>{};
    for (final s in e.subs) {
      for (final c in s.sections) {
        for (final v in c.vendors) {
          final k = arrKey(e.id, s.id, c.id, v.pid);
          want.add(k);
          final ctx = _ctxFor(e, s, c, v);
          final a = arrs[k] ??= _blankArr(e.id, s.id, c.id, v.pid);
          a.m['ctx'] = ctx;
          if (!_dbArrKeys.contains(k)) {
            await backend.insert('utsav_arrangements', {
              'event_id': e.id,
              'sub': s.id,
              'sec': c.id,
              'pid': v.pid,
              'ctx': ctx,
              'brief': a.brief,
              'list': a.rawList,
              'refs': a.rawRefs,
              'deal': a.dealMap,
            });
            _dbArrKeys.add(k);
            _savedArrRows[k] = _arrJson(a);
            _savedCtx[k] = jsonEncode(ctx);
          } else if (_savedCtx[k] != jsonEncode(ctx)) {
            await backend.update('utsav_arrangements', _arrMatch(a), {'ctx': ctx});
            _savedCtx[k] = jsonEncode(ctx);
          }
        }
      }
    }
    for (final k in _dbArrKeys.where((k) => k.startsWith('${e.id}|') && !want.contains(k)).toList()) {
      final a = arrs[k];
      if (a == null) continue;
      await backend.delete('utsav_arrangements', _arrMatch(a));
      _dbArrKeys.remove(k);
      arrs.remove(k);
      msgs.remove(k);
      shares.removeWhere((x) => x.matchesArr(a.eventId, a.sub, a.sec, a.pid));
    }
  }

  Arrangement _blankArr(String ev, String sub, String sec, String pid) => Arrangement({
    'event_id': ev,
    'sub': sub,
    'sec': sec,
    'pid': pid,
    'ctx': <String, dynamic>{},
    'brief': <String, dynamic>{},
    'list': [],
    'refs': [],
    'deal': {'price': '', 'advance': '', 'includes': '', 'terms': '', 'okCustomer': false, 'okVendor': false},
  });
  Json _arrMatch(Arrangement a) => {'event_id': a.eventId, 'sub': a.sub, 'sec': a.sec, 'pid': a.pid};

  // ---------- lookups ----------
  String get myEmail => (me?.email ?? '').toLowerCase();
  String nameOf(String id) => _names[id]?.isNotEmpty == true ? _names[id]! : 'Someone';
  Vendor? vendorById(String id) => vendors.where((v) => v.id == id).firstOrNull;
  Portfolio? pfById(String id) => portfolios.where((p) => p.id == id).firstOrNull;
  Vendor? vendorOf(Portfolio? p) => p == null ? null : vendorById(p.vendorId);
  Vendor? get myVendor => vendors.where((v) => v.userId == me?.id).firstOrNull;
  List<Portfolio> get myPortfolios => portfolios.where((p) => p.vendorId == myVendor?.id).toList();
  List<Portfolio> portfoliosOf(Vendor v) => portfolios.where((p) => p.vendorId == v.id).toList();
  EventM? eventById(String id) => events.where((e) => e.id == id).firstOrNull;

  // 'owner', 'manage', 'view' or null for a whole event.
  String? eventRole(EventM e) {
    if (me == null || me!.isVendor) return null;
    if (e.customerId == me!.id) return 'owner';
    final mine = shares.where((s) => s.eventId == e.id && s.scope == 'event' && s.email == myEmail).toList();
    if (mine.isEmpty) return null;
    return mine.any((s) => s.role == 'manage') ? 'manage' : 'view';
  }

  bool canEditEvent(EventM e) => const ['owner', 'manage'].contains(eventRole(e));
  List<EventM> get myEvents => events.where((e) => e.customerId == me?.id).toList()..sort((a, b) => _byDate(a.firstDate, b.firstDate));
  List<EventM> get sharedEvents =>
      events.where((e) => e.customerId != me?.id && eventRole(e) != null).toList()..sort((a, b) => _byDate(a.firstDate, b.firstDate));
  List<EventM> get editableEvents => events.where(canEditEvent).toList();
  static int _byDate(String a, String b) => (a.isEmpty ? '9' : a).compareTo(b.isEmpty ? '9' : b);

  // 'owner', 'manage', 'vendor', 'view' or null for one vendor's details in a section.
  String? arrRole(String ev, String sub, String sec, String pid) {
    if (me == null) return null;
    if (me!.isVendor) {
      final p = pfById(pid);
      return p != null && vendorOf(p)?.userId == me!.id ? 'vendor' : null;
    }
    final e = eventById(ev);
    final er = e == null ? null : eventRole(e);
    if (er == 'owner' || er == 'manage') return er;
    final sh = shares.where((s) => s.matchesArr(ev, sub, sec, pid) && s.email == myEmail).toList();
    if (sh.isNotEmpty) return sh.any((s) => s.role == 'manage') ? 'manage' : 'view';
    return er;
  }

  // One vendor's details shared with me on their own (I'm helping with that part of someone's event).
  List<Arrangement> get arrsSharedWithMe {
    final out = <Arrangement>[];
    for (final s in shares.where((s) => s.scope == 'arr' && s.email == myEmail)) {
      final a = arrs[arrKey(s.eventId, s.sub ?? '', s.sec ?? '', s.pid ?? '')];
      if (a != null && eventById(a.eventId) == null) out.add(a);
    }
    return out;
  }

  // For a vendor: every customer plan their portfolios were added to.
  List<Arrangement> get leads {
    final mine = myPortfolios.map((p) => p.id).toSet();
    return arrs.values.where((a) => mine.contains(a.pid)).toList()..sort((a, b) => _byDate(a.subDate, b.subDate));
  }

  List<Share> sharesFor(EventM e, {String? sub, String? sec, String? pid}) =>
      shares.where((s) => pid == null ? (s.eventId == e.id && s.scope == 'event') : s.matchesArr(e.id, sub!, sec!, pid)).toList();

  // ---------- events ----------
  Future<EventM> createEvent({
    required String type,
    required String name,
    required String date,
    required String city,
    required num budget,
    required List<String> subNames,
  }) async {
    final e = EventM({
      'id': newId(),
      'customer_id': me!.id,
      'owner_name': me!.name,
      'type': type,
      'name': name.trim(),
      'date': date,
      'city': city,
      'budget': budget,
      'subs': [for (final n in subNames) Sub.make(n, date: subNames.length == 1 ? date : '')],
      'created_at': DateTime.now().toUtc().toIso8601String(),
    });
    events.add(e);
    notifyListeners();
    await _write(() => _saveEvent(e));
    return e;
  }

  Future<void> deleteEvent(EventM e) async {
    if (eventRole(e) != 'owner') return;
    events.remove(e);
    _timers.remove(e.id)?.cancel();
    arrs.removeWhere((k, _) => k.startsWith('${e.id}|'));
    _dbArrKeys.removeWhere((k) => k.startsWith('${e.id}|'));
    shares.removeWhere((s) => s.eventId == e.id);
    notifyListeners();
    await _write(() => backend.delete('utsav_events', {'id': e.id}));
    _savedEvents.remove(e.id);
  }

  Sub addSub(EventM e, String name, {String date = ''}) {
    final m = Sub.make(name, date: date);
    e.rawSubs.add(m);
    touchEvent(e, now: true);
    return Sub(m);
  }

  void removeSub(EventM e, Sub s) {
    e.rawSubs.removeWhere((x) => str((x as Map)['id']) == s.id);
    touchEvent(e, now: true);
  }

  Section addSection(EventM e, Sub s, String title, {String? cat, String kind = 'plan'}) {
    final m = Section.make(title, cat: cat, kind: kind);
    s.rawSections.add(m);
    touchEvent(e, now: true);
    return Section(m);
  }

  void removeSection(EventM e, Sub s, Section c) {
    s.rawSections.removeWhere((x) => str((x as Map)['id']) == c.id);
    touchEvent(e, now: true);
  }

  // Adds a portfolio to a ceremony, in the section given or one for its service (made if missing).
  // Returns the section, and whether it was already there.
  (Section, bool) addVendorTo(EventM e, Sub s, String? secId, Portfolio p) {
    Section? c = secId == null ? null : s.section(secId);
    c ??= s.sections.where((x) => !x.isGuests && x.cat == p.cat).firstOrNull;
    c ??= addSection(e, s, catOf(p.cat).name, cat: p.cat);
    if (c.vendors.any((v) => v.pid == p.id)) return (c, true);
    c.rawVendors.add(<String, dynamic>{'pid': p.id, 'status': 'shortlisted'});
    touchEvent(e, now: true);
    return (c, false);
  }

  void removeVendor(EventM e, Section c, String pid) {
    c.rawVendors.removeWhere((x) => str((x as Map)['pid']) == pid);
    touchEvent(e, now: true);
  }

  // ---------- one vendor's details ----------
  Arrangement? arr(String ev, String sub, String sec, String pid) {
    final k = arrKey(ev, sub, sec, pid);
    final have = arrs[k];
    if (have != null) return have;
    // A vendor that was just added and isn't saved yet: start its details locally.
    final e = eventById(ev);
    final s = e?.sub(sub);
    final c = s?.section(sec);
    final v = c?.vendors.where((x) => x.pid == pid).firstOrNull;
    if (e == null || s == null || c == null || v == null) return null;
    final a = _blankArr(ev, sub, sec, pid);
    a.m['ctx'] = _ctxFor(e, s, c, v);
    return arrs[k] = a;
  }

  List<Message> messagesFor(Arrangement a) => msgs[a.key] ?? const [];

  final Map<String, String> _savedArrRows = {};
  final Map<String, Timer> _arrTimers = {};
  String _arrJson(Arrangement a) => jsonEncode({'brief': a.brief, 'list': a.rawList, 'refs': a.rawRefs, 'deal': a.dealMap});

  // Call after changing a brief, list, photo or agreement field.
  void touchArr(Arrangement a, {bool now = false}) {
    notifyListeners();
    _arrTimers.remove(a.key)?.cancel();
    if (now) {
      _write(() => _saveArr(a));
    } else {
      _arrTimers[a.key] = Timer(const Duration(milliseconds: 700), () {
        _arrTimers.remove(a.key);
        _write(() => _saveArr(a));
      });
    }
  }

  Future<void> _saveArr(Arrangement a) async {
    final role = arrRole(a.eventId, a.sub, a.sec, a.pid);
    if (role == null || role == 'view') return;
    if (!_dbArrKeys.contains(a.key)) {
      final e = eventById(a.eventId);
      if (e != null) await _saveEvent(e);
      if (!_dbArrKeys.contains(a.key)) return;
    }
    final prev = _savedArrRows[a.key];
    final Json prevRow = prev == null ? {} : jsonDecode(prev) as Json;
    final changes = <String, dynamic>{};
    for (final k in ['brief', 'list', 'refs', 'deal']) {
      if (role == 'vendor' && (k == 'brief' || k == 'list')) continue;
      final cur = a.m[k];
      if (prev == null || jsonEncode(cur) != jsonEncode(prevRow[k])) changes[k] = deepCopy(cur);
    }
    if (changes.isEmpty) return;
    final saved = await backend.update('utsav_arrangements', _arrMatch(a), changes);
    if (saved != null) {
      // The database keeps each side's tick under its own control and clears it when the terms change.
      final fresh = Arrangement(saved);
      a.m['deal'] = fresh.dealMap;
      if (role == 'vendor') {
        a.m['brief'] = fresh.brief;
        a.m['list'] = fresh.rawList;
      }
    }
    _savedArrRows[a.key] = _arrJson(a);
  }

  // Changes a term of the agreement. Any change clears both ticks, so both sides agree to the final version.
  bool setDealTerm(Arrangement a, String key, String value) {
    final d = a.dealMap;
    if (str(d[key]) == value) return false;
    d[key] = value;
    final cleared = d['okCustomer'] == true || d['okVendor'] == true;
    d['okCustomer'] = false;
    d['okVendor'] = false;
    touchArr(a);
    return cleared;
  }

  void setTick(Arrangement a, bool on) {
    final role = arrRole(a.eventId, a.sub, a.sec, a.pid);
    if (role == 'vendor') {
      a.dealMap['okVendor'] = on;
    } else if (role == 'owner' || role == 'manage') {
      a.dealMap['okCustomer'] = on;
    } else {
      return;
    }
    touchArr(a, now: true);
  }

  Future<bool> addRefPhoto(Arrangement a, Uint8List jpeg) async {
    final role = arrRole(a.eventId, a.sub, a.sec, a.pid);
    if (role == null || role == 'view' || a.rawRefs.length >= 12) return false;
    try {
      final url = await backend.uploadPhoto(jpeg);
      a.rawRefs.add(<String, dynamic>{'src': url, 'caption': '', 'by': me!.name, 'side': role == 'vendor' ? 'vendor' : 'customer'});
      touchArr(a, now: true);
      return true;
    } catch (e) {
      onNotice?.call('That photo could not be uploaded.');
      return false;
    }
  }

  Future<void> sendMessage(Arrangement a, String text) async {
    final role = arrRole(a.eventId, a.sub, a.sec, a.pid);
    final body = text.trim();
    if (role == null || role == 'view' || body.isEmpty) return;
    final side = role == 'vendor' ? 'vendor' : 'customer';
    final name = role == 'vendor' ? (myVendor?.business ?? me!.name) : me!.name;
    final local = Message({'by_side': side, 'name': name, 'body': body, 'at': DateTime.now().toUtc().toIso8601String(), 'author': me!.id, '_pending': true});
    (msgs[a.key] ??= []).add(local);
    notifyListeners();
    await _write(() async {
      if (!_dbArrKeys.contains(a.key)) {
        final e = eventById(a.eventId);
        if (e != null) await _saveEvent(e);
      }
      final saved = await backend.insert('utsav_messages', {
        'event_id': a.eventId,
        'sub': a.sub,
        'sec': a.sec,
        'pid': a.pid,
        'by_side': side,
        'name': name,
        'body': body,
      });
      final list = msgs[a.key];
      if (list != null) {
        final i = list.indexOf(local);
        if (i >= 0) list[i] = Message(saved ?? {...local.m, '_pending': false});
      }
    });
  }

  // Fetches the newest messages and agreement for one vendor's details (the screen calls this every few seconds).
  Future<void> pollArr(Arrangement a) async {
    if (_arrTimers.containsKey(a.key) || saving || !_dbArrKeys.contains(a.key)) return;
    try {
      final match = _arrMatch(a);
      final res = await Future.wait([backend.select('utsav_messages', match, orderBy: 'at'), backend.select('utsav_arrangements', match)]);
      if (_arrTimers.containsKey(a.key) || saving) return;
      final pend = (msgs[a.key] ?? []).where((m) => m.pending).toList();
      msgs[a.key] = [...res[0].map(Message.new), ...pend];
      if (res[1].isNotEmpty) {
        final fresh = Arrangement(res[1].first);
        for (final k in ['brief', 'list', 'refs', 'deal', 'ctx']) {
          a.m[k] = fresh.m[k];
        }
        _savedArrRows[a.key] = _arrJson(a);
      }
      notifyListeners();
    } catch (_) {
      // Offline for a moment; the next poll tries again.
    }
  }

  // ---------- sharing ----------
  Future<String?> addShare(EventM e, {required String email, required String name, required String role, String? sub, String? sec, String? pid}) async {
    final em = email.trim().toLowerCase();
    if (!RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(em)) return 'Enter an email address like name@example.com.';
    if (em == myEmail) return 'That is your own email.';
    final scope = pid == null ? 'event' : 'arr';
    final existing = shares
        .where((s) => s.email == em && (pid == null ? (s.eventId == e.id && s.scope == 'event') : s.matchesArr(e.id, sub!, sec!, pid)))
        .firstOrNull;
    if (existing != null) {
      setShareRole(existing, role);
      return null;
    }
    if (pid != null) {
      // The details row has to exist before it can be shared.
      await _write(() => _saveEvent(e));
    }
    final row = <String, dynamic>{
      'id': newId(),
      'event_id': e.id,
      'scope': scope,
      'sub': sub,
      'sec': sec,
      'pid': pid,
      'email': em,
      'name': name.trim().isEmpty ? em.split('@').first : name.trim(),
      'role': role,
      'by_name': me!.name,
    };
    shares.add(Share(row));
    notifyListeners();
    await _write(() => backend.insert('utsav_shares', row));
    return null;
  }

  void setShareRole(Share s, String role) {
    s.role = role;
    notifyListeners();
    _write(() => backend.update('utsav_shares', {'id': s.id}, {'role': role}));
  }

  void removeShare(Share s) {
    shares.remove(s);
    notifyListeners();
    _write(() => backend.delete('utsav_shares', {'id': s.id}));
  }

  // ---------- vendors ----------
  Future<void> saveVendor(Vendor v) async {
    notifyListeners();
    await _write(
      () => backend.update(
        'utsav_vendors',
        {'id': v.id},
        {'business': v.business, 'phone': v.phone, 'email': v.email, 'city': v.city, 'area': v.area, 'about': v.about},
      ),
    );
  }

  Future<void> savePortfolio(Portfolio p, {required bool isNew}) async {
    final row = {
      'title': p.title,
      'cat': p.cat,
      'city': p.city,
      'area': p.area,
      'price': p.price,
      'unit': p.unit,
      'descr': p.desc,
      'highlights': p.highlights,
      'images': p.images,
    };
    if (isNew) {
      p.m['id'] = newId();
      p.m['vendor_id'] = myVendor!.id;
      p.m['created_at'] = DateTime.now().toUtc().toIso8601String();
      portfolios.add(p);
      notifyListeners();
      await _write(() => backend.insert('utsav_portfolios', {'id': p.id, 'vendor_id': p.vendorId, ...row}));
    } else {
      notifyListeners();
      await _write(() => backend.update('utsav_portfolios', {'id': p.id}, row));
    }
  }

  Future<void> deletePortfolio(Portfolio p) async {
    portfolios.remove(p);
    arrs.removeWhere((k, a) => a.pid == p.id);
    notifyListeners();
    await _write(() => backend.delete('utsav_portfolios', {'id': p.id}));
  }

  Future<String?> uploadPhoto(Uint8List jpeg) async {
    try {
      return await backend.uploadPhoto(jpeg);
    } catch (_) {
      onNotice?.call('That photo could not be uploaded.');
      return null;
    }
  }

  // ---------- search ----------
  List<Portfolio> search({String text = '', String? cat, String? city, num? maxPrice}) {
    final words = text.toLowerCase().split(RegExp(r'\s+')).where((w) => w.isNotEmpty).toList();
    return portfolios.where((p) {
      final v = vendorOf(p);
      if (cat != null && p.cat != cat) return false;
      if (city != null && p.city != city && v?.city != city) return false;
      if (maxPrice != null && maxPrice > 0 && p.price > maxPrice) return false;
      if (words.isEmpty) return true;
      final hay = [
        p.title,
        p.desc,
        p.area,
        p.city,
        catOf(p.cat).name,
        ...p.highlights,
        v?.business ?? '',
        v?.area ?? '',
        v?.about ?? '',
      ].join(' ').toLowerCase();
      return words.every(hay.contains);
    }).toList();
  }

  // ---------- text to paste into WhatsApp or email ----------
  String eventText(EventM e) {
    final st = statsOf(e);
    final b = StringBuffer('${e.name}\n');
    final top = [typeOf(e.type).name, if (e.date.isNotEmpty) fmtDateLong(e.date), if (e.city.isNotEmpty) e.city].join(', ');
    b.writeln(top);
    if (e.budget > 0) b.writeln('Budget ${money(e.budget)}, planned ${money(st.planned)}');
    for (final s in e.subs) {
      b.writeln(
        '\n${s.name}${s.date.isNotEmpty ? ' - ${fmtDateLong(s.date)}' : ''}${s.time.isNotEmpty ? ', ${fmtTime(s.time)}' : ''}${s.venue.isNotEmpty ? ', ${s.venue}' : ''}',
      );
      for (final c in s.sections) {
        if (c.isGuests) {
          b.writeln('  ${c.title}: expected ${c.expected}, invited ${c.invited}, coming ${c.coming}');
          continue;
        }
        final vs = c.vendors
            .map((v) {
              final p = pfById(v.pid);
              return '${vendorOf(p)?.business ?? p?.title ?? 'Vendor'} (${v.booked ? 'booked' : 'shortlisted'})';
            })
            .join(', ');
        b.writeln('  ${c.title}: ${statusName(c.status)}${c.budget > 0 ? ', ${money(c.budget)}' : ''}${vs.isNotEmpty ? ', $vs' : ''}');
      }
    }
    return b.toString().trim();
  }

  String arrText(Arrangement a) {
    final p = pfById(a.pid);
    final v = vendorOf(p);
    final spec = briefOf(p?.cat);
    final b = StringBuffer('${a.eventName}: ${a.subName}, ${a.secTitle}\n');
    b.writeln('Vendor: ${v?.business ?? p?.title ?? ''}${v != null && v.phone.isNotEmpty ? ', ${v.phone}' : ''}');
    final when = [if (a.subDate.isNotEmpty) fmtDateLong(a.subDate), if (a.subTime.isNotEmpty) fmtTime(a.subTime), if (a.venue.isNotEmpty) a.venue].join(', ');
    if (when.isNotEmpty) b.writeln(when);
    for (final f in spec.fields) {
      final val = str(a.brief[f.key]).trim();
      if (val.isNotEmpty) b.writeln('\n${f.label}:\n$val');
    }
    if (a.list.isNotEmpty) {
      b.writeln('\n${spec.list}:');
      for (final i in a.list) {
        b.writeln('${i.done ? '[x]' : '[ ]'} ${i.text}');
      }
    }
    final d = a.deal;
    if (d.price.isNotEmpty || d.includes.isNotEmpty || d.terms.isNotEmpty) {
      b.writeln('\nAgreement: ${d.price.isNotEmpty ? money(toNum(d.price)) : ''}${d.advance.isNotEmpty ? ', advance ${money(toNum(d.advance))}' : ''}');
      if (d.includes.isNotEmpty) b.writeln('Includes: ${d.includes}');
      if (d.terms.isNotEmpty) b.writeln('Terms: ${d.terms}');
      b.writeln(d.both ? 'Agreed by both' : 'Not agreed by both yet');
    }
    return b.toString().trim();
  }
}

// ---------- formatting (shared with the screens) ----------
String money(num n) {
  if (n <= 0) return '';
  final s = n.round().toString();
  if (s.length <= 3) return '₹$s';
  final last3 = s.substring(s.length - 3);
  var rest = s.substring(0, s.length - 3);
  final parts = <String>[];
  while (rest.length > 2) {
    parts.insert(0, rest.substring(rest.length - 2));
    rest = rest.substring(0, rest.length - 2);
  }
  if (rest.isNotEmpty) parts.insert(0, rest);
  return '₹${parts.join(',')},$last3';
}

// Short money for tiles: ₹2.5L, ₹25L, ₹1.2Cr
String moneyShort(num n) {
  String trim(double x) => x.toStringAsFixed(1).replaceAll(RegExp(r'\.0$'), '');
  if (n >= 1e7) return '₹${trim(n / 1e7)}Cr';
  if (n >= 1e5) return '₹${trim(n / 1e5)}L';
  if (n >= 1e3) return '₹${(n / 1e3).round()}K';
  return '₹${n.round()}';
}

DateTime? parseDate(String d) {
  final p = d.split('-').map(int.tryParse).toList();
  if (p.length != 3 || p.any((x) => x == null)) return null;
  return DateTime(p[0]!, p[1]!, p[2]!);
}

String ymd(DateTime d) => '${d.year.toString().padLeft(4, '0')}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';
const _mons = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const _days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
String monShort(DateTime d) => _mons[d.month - 1];
String weekday(DateTime d) => _days[d.weekday - 1];
String fmtDate(String d) {
  final x = parseDate(d);
  return x == null ? '' : '${x.day} ${_mons[x.month - 1]}';
}

String fmtDateLong(String d) {
  final x = parseDate(d);
  return x == null ? '' : '${_days[x.weekday - 1]}, ${x.day} ${_mons[x.month - 1]} ${x.year}';
}

String fmtTime(String t) {
  final p = t.split(':').map(int.tryParse).toList();
  if (p.length < 2 || p[0] == null || p[1] == null) return '';
  final h = p[0]!, m = p[1]!;
  final h12 = h % 12 == 0 ? 12 : h % 12;
  return '$h12:${m.toString().padLeft(2, '0')} ${h < 12 ? 'AM' : 'PM'}';
}

int? daysTo(String d, {DateTime? now}) {
  final x = parseDate(d);
  if (x == null) return null;
  final n = now ?? DateTime.now();
  return x.difference(DateTime(n.year, n.month, n.day)).inDays;
}

String untilText(String d, {DateTime? now}) {
  final n = daysTo(d, now: now);
  if (n == null) return 'Date not set';
  if (n > 1) return '$n days to go';
  if (n == 1) return 'Tomorrow';
  if (n == 0) return 'Today';
  return '${-n} ${n == -1 ? 'day' : 'days'} ago';
}

String statusName(String s) => const {'todo': 'Not started', 'doing': 'In progress', 'done': 'Done'}[s] ?? 'Not started';

String plural(int n, String one, String many) => '$n ${n == 1 ? one : many}';
