import 'dart:typed_data';

import 'models.dart';

class AuthFailure implements Exception {
  final String message;
  AuthFailure(this.message);
  @override
  String toString() => message;
}

class SignUpResult {
  final Profile? profile; // null when the project asks people to confirm their email first
  SignUpResult(this.profile);
}

class DataSnapshot {
  final List<Json> vendors, portfolios, events, shares, arrangements, messages;
  DataSnapshot({
    required this.vendors,
    required this.portfolios,
    required this.events,
    required this.shares,
    required this.arrangements,
    required this.messages,
  });
}

// Everything the app needs from the server. SupabaseBackend talks to the real project;
// MemoryBackend (used by the tests) keeps rows in memory and copies the database's rules.
abstract class Backend {
  Future<Profile?> currentProfile();
  Future<Profile> signIn(String email, String password);
  Future<SignUpResult> signUp(String email, String password, Map<String, String> meta);
  Future<void> signOut();
  Future<void> updateProfile(String id, String name, String city);
  Future<DataSnapshot> loadAll();
  Future<Json?> insert(String table, Json row);
  // Returns the row as the database saved it (its triggers may change it), when it can see it.
  Future<Json?> update(String table, Json match, Json changes);
  Future<void> delete(String table, Json match);
  Future<List<Json>> select(String table, Json match, {String? orderBy});
  Future<String> uploadPhoto(Uint8List jpeg);
}
