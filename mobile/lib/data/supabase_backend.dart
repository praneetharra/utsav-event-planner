import 'dart:typed_data';

import 'package:supabase_flutter/supabase_flutter.dart';

import '../config.dart';
import 'backend.dart';
import 'models.dart';

class SupabaseBackend implements Backend {
  SupabaseClient get sb => Supabase.instance.client;

  Future<Profile?> _profileFor(User user) async {
    final row = await sb.from('utsav_profiles').select().eq('id', user.id).maybeSingle();
    if (row == null) return null;
    return Profile(id: user.id, role: str(row['role']), email: (user.email ?? '').toLowerCase(), name: str(row['name']), city: str(row['city']));
  }

  @override
  Future<Profile?> currentProfile() async {
    final u = sb.auth.currentUser;
    if (u == null) return null;
    try {
      return await _profileFor(u);
    } catch (_) {
      return null;
    }
  }

  @override
  Future<Profile> signIn(String email, String password) async {
    try {
      final res = await sb.auth.signInWithPassword(email: email, password: password);
      final u = res.user;
      if (u == null) throw AuthFailure('That email and password did not match.');
      final p = await _profileFor(u);
      if (p == null) {
        await sb.auth.signOut();
        throw AuthFailure('This account has no ${Brand.name} profile yet.');
      }
      return p;
    } on AuthException catch (e) {
      final m = e.message.toLowerCase();
      if (m.contains('invalid login')) throw AuthFailure('That email and password did not match.');
      if (m.contains('not confirmed')) throw AuthFailure('Please confirm your email first, using the link we sent you.');
      throw AuthFailure(e.message);
    }
  }

  @override
  Future<SignUpResult> signUp(String email, String password, Map<String, String> meta) async {
    try {
      final res = await sb.auth.signUp(email: email, password: password, data: {...meta, 'utsav_role': meta['role'] ?? 'customer'});
      if (res.session == null || res.user == null) return SignUpResult(null);
      // The database makes the profile from the sign-up details; give it a moment if needed.
      for (var i = 0; i < 4; i++) {
        final p = await _profileFor(res.user!);
        if (p != null) return SignUpResult(p);
        await Future.delayed(const Duration(milliseconds: 400));
      }
      throw AuthFailure('Your account was made, but its profile has not appeared yet. Try logging in.');
    } on AuthException catch (e) {
      final m = e.message.toLowerCase();
      if (m.contains('already registered')) throw AuthFailure('There is already an account with that email. Try logging in.');
      throw AuthFailure(e.message);
    }
  }

  @override
  Future<void> signOut() => sb.auth.signOut();

  @override
  Future<void> updateProfile(String id, String name, String city) async {
    await sb.from('utsav_profiles').update({'name': name, 'city': city}).eq('id', id);
  }

  @override
  Future<DataSnapshot> loadAll() async {
    final r = await Future.wait([
      sb.from('utsav_vendors').select(),
      sb.from('utsav_portfolios').select(),
      sb.from('utsav_events').select(),
      sb.from('utsav_shares').select(),
      sb.from('utsav_arrangements').select(),
      sb.from('utsav_messages').select().order('at'),
    ]);
    List<Json> j(List<Map<String, dynamic>> x) => x.map((e) => Map<String, dynamic>.from(e)).toList();
    return DataSnapshot(vendors: j(r[0]), portfolios: j(r[1]), events: j(r[2]), shares: j(r[3]), arrangements: j(r[4]), messages: j(r[5]));
  }

  PostgrestFilterBuilder<T> _match<T>(PostgrestFilterBuilder<T> q, Json match) {
    for (final e in match.entries) {
      q = q.eq(e.key, e.value as Object);
    }
    return q;
  }

  @override
  Future<Json?> insert(String table, Json row) async {
    final res = await sb.from(table).insert(row).select();
    return res.isEmpty ? null : Map<String, dynamic>.from(res.first);
  }

  @override
  Future<Json?> update(String table, Json match, Json changes) async {
    final res = await _match(sb.from(table).update(changes), match).select();
    return res.isEmpty ? null : Map<String, dynamic>.from(res.first);
  }

  @override
  Future<void> delete(String table, Json match) async {
    await _match(sb.from(table).delete(), match);
  }

  @override
  Future<List<Json>> select(String table, Json match, {String? orderBy}) async {
    final q = _match(sb.from(table).select(), match);
    final res = orderBy == null ? await q : await q.order(orderBy);
    return res.map((e) => Map<String, dynamic>.from(e)).toList();
  }

  @override
  Future<String> uploadPhoto(Uint8List jpeg) async {
    final uid = sb.auth.currentUser!.id;
    final path = '$uid/${newId()}.jpg';
    await sb.storage.from(AppConfig.photoBucket).uploadBinary(path, jpeg, fileOptions: const FileOptions(contentType: 'image/jpeg'));
    return AppConfig.photoBase + path;
  }
}
