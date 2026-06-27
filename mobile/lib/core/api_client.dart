import 'dart:convert';
import 'package:http/http.dart' as http;
import 'offline_queue.dart';

class ApiClient {
  final String base;
  ApiClient({this.base = 'http://10.0.2.2:4000/v1'}); // 10.0.2.2 = host loopback from Android emulator

  /// Sends a queued action with its idempotency key. Returns true if the server
  /// accepted it (201 new) or had already applied it (200 replay) — both mean
  /// "safe to mark synced". Throws on network/5xx so it stays queued.
  Future<bool> sendAction(QueuedAction a) async {
    final uri = Uri.parse('$base/${_pathFor(a.type)}');
    final res = await http.post(
      uri,
      headers: {'Content-Type': 'application/json', 'Idempotency-Key': a.idempotencyKey},
      body: jsonEncode(a.payload),
    );
    if (res.statusCode == 201 || res.statusCode == 200) return true;
    throw Exception('sync failed (${res.statusCode}): ${res.body}');
  }

  String _pathFor(String type) {
    switch (type) {
      case 'payment':
        return 'payments';
      case 'structure':
        return 'structures';
      default:
        return type;
    }
  }
}
