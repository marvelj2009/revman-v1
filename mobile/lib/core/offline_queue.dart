import 'package:uuid/uuid.dart';

/// A single field action captured on the device. Every action carries a stable
/// [idempotencyKey] generated ONCE at capture time, so replays after a dropped
/// connection never double-apply on the server (mirrors packages/core/sync.js).
class QueuedAction {
  final String idempotencyKey;
  final String type; // 'payment' | 'structure' | 'inspection'
  final Map<String, dynamic> payload;
  final String deviceTs; // device clock at capture
  final Map<String, double>? gps; // {lat, lng}
  bool synced;

  QueuedAction({
    required this.idempotencyKey,
    required this.type,
    required this.payload,
    required this.deviceTs,
    this.gps,
    this.synced = false,
  });

  Map<String, dynamic> toJson() => {
        'idempotencyKey': idempotencyKey,
        'type': type,
        'payload': payload,
        'deviceTs': deviceTs,
        'gps': gps,
      };
}

/// Offline-first outbound queue. In production this is persisted with sqflite so
/// it survives app restarts; the contract (stable keys, sync-on-reconnect,
/// idempotent replay) is identical to the server-side reconciliation.
class OfflineQueue {
  final _uuid = const Uuid();
  final List<QueuedAction> _actions = [];

  List<QueuedAction> get pending => _actions.where((a) => !a.synced).toList();
  int get pendingCount => pending.length;

  /// Capture an action offline. The idempotency key is generated here, exactly
  /// once, and never changes — this is what makes replay safe.
  QueuedAction enqueue({
    required String type,
    required Map<String, dynamic> payload,
    Map<String, double>? gps,
  }) {
    final action = QueuedAction(
      idempotencyKey: '${type}_${DateTime.now().millisecondsSinceEpoch}_${_uuid.v4()}',
      type: type,
      payload: payload,
      deviceTs: DateTime.now().toUtc().toIso8601String(),
      gps: gps,
    );
    _actions.add(action);
    return action;
  }

  /// Replay all pending actions through [send]. [send] must POST with the
  /// action's idempotencyKey as the Idempotency-Key header. Any action the
  /// server reports as already-applied is still marked synced locally — that is
  /// the correct, no-double-charge outcome.
  Future<SyncResult> sync(Future<bool> Function(QueuedAction) send) async {
    var applied = 0, alreadyApplied = 0, failed = 0;
    for (final action in pending) {
      try {
        final accepted = await send(action); // true if server stored (new or replay)
        if (accepted) {
          action.synced = true;
          applied++;
        } else {
          alreadyApplied++;
          action.synced = true;
        }
      } catch (_) {
        failed++; // stays pending, retried on next reconnect
      }
    }
    return SyncResult(applied: applied, alreadyApplied: alreadyApplied, failed: failed);
  }
}

class SyncResult {
  final int applied;
  final int alreadyApplied;
  final int failed;
  SyncResult({required this.applied, required this.alreadyApplied, required this.failed});
}
