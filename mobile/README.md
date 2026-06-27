# @ioamrs/mobile — Flutter field app

Offline-first field agent app (registration + collection). The offline queue uses stable
idempotency keys + GPS, mirroring the server-side sync reconciliation so they cannot drift.

**Run on an emulator (host Flutter required):**
```bash
flutter pub get
flutter run        # targets http://10.0.2.2:4000 (emulator alias for host localhost)
```
**Build an APK for a physical phone (no host Flutter):** see `Dockerfile.flutter`. For a real
phone, change the API base in `lib/core/api_client.dart` to your PC's LAN IP.
