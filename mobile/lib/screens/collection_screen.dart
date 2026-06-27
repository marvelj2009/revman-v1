import 'package:flutter/material.dart';
import '../core/offline_queue.dart';
import '../core/api_client.dart';
import '../main.dart' show kGreen, kDeep;

class CollectionScreen extends StatefulWidget {
  const CollectionScreen({super.key});
  @override
  State<CollectionScreen> createState() => _CollectionScreenState();
}

class _CollectionScreenState extends State<CollectionScreen> {
  final _queue = OfflineQueue();
  final _api = ApiClient();
  bool _online = false; // toggle to simulate connectivity in the demo
  final _amount = TextEditingController(text: '90.00');
  String _status = '';

  void _collect(String channel) {
    // Captured OFFLINE: stored locally with a stable idempotency key + GPS.
    _queue.enqueue(
      type: 'payment',
      payload: {
        'billId': 'demo-bill',
        'amount': _amount.text,
        'channel': channel,
        'capturedOffline': !_online,
      },
      gps: {'lat': 5.6790, 'lng': -0.2125}, // from geolocator in production
    );
    setState(() => _status = 'Captured $channel GHS ${_amount.text} (queued, prints receipt)');
  }

  Future<void> _sync() async {
    if (!_online) {
      setState(() => _status = 'Still offline — queue holds ${_queue.pendingCount} item(s).');
      return;
    }
    final r = await _queue.sync(_api.sendAction);
    setState(() => _status =
        'Synced: ${r.applied} new, ${r.alreadyApplied} already-applied (no double charge), ${r.failed} failed.');
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        backgroundColor: kDeep,
        foregroundColor: Colors.white,
        title: const Text('IOAMRS Field Agent'),
        actions: [
          Padding(
            padding: const EdgeInsets.only(right: 12),
            child: Row(children: [
              Icon(_online ? Icons.cloud_done : Icons.cloud_off, size: 20),
              const SizedBox(width: 6),
              Switch(value: _online, onChanged: (v) => setState(() => _online = v)),
            ]),
          ),
        ],
      ),
      body: Padding(
        padding: const EdgeInsets.all(20),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Card(
            color: _online ? Colors.green.shade50 : Colors.orange.shade50,
            child: ListTile(
              leading: Icon(_online ? Icons.wifi : Icons.wifi_off),
              title: Text(_online ? 'Online' : 'Offline mode'),
              subtitle: Text('Pending in queue: ${_queue.pendingCount}'),
            ),
          ),
          const SizedBox(height: 16),
          TextField(
            controller: _amount,
            keyboardType: TextInputType.number,
            decoration: const InputDecoration(labelText: 'Amount (GHS)', border: OutlineInputBorder()),
          ),
          const SizedBox(height: 16),
          Row(children: [
            Expanded(child: _bigBtn('Cash', () => _collect('cash'))),
            const SizedBox(width: 12),
            Expanded(child: _bigBtn('MoMo', () => _collect('momo'))),
          ]),
          const SizedBox(height: 24),
          FilledButton.icon(
            style: FilledButton.styleFrom(backgroundColor: kGreen, padding: const EdgeInsets.all(16)),
            onPressed: _sync,
            icon: const Icon(Icons.sync),
            label: const Text('Sync now'),
          ),
          const SizedBox(height: 16),
          Text(_status, style: const TextStyle(color: kDeep, fontWeight: FontWeight.w600)),
        ]),
      ),
    );
  }

  Widget _bigBtn(String label, VoidCallback onTap) => SizedBox(
        height: 64,
        child: OutlinedButton(onPressed: onTap, child: Text(label, style: const TextStyle(fontSize: 18))),
      );
}
