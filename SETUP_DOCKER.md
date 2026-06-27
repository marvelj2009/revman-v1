# SETUP — Docker (Windows + Docker Desktop)

Docker handles the **database, API, and web** cleanly. It **cannot** run a Flutter Android emulator (no hardware accel / display in a Linux container), so the mobile app has two honest paths — see Part 4.

## Prerequisites
- **Docker Desktop** for Windows (WSL2 backend) installed and running.
  ```powershell
  docker --version
  docker compose version
  ```
- The repo at e.g. `C:\ioamrs` (commands below assume you're in that folder).

---

## Part 1 — Configure
```powershell
cd C:\ioamrs
copy .env.example .env       # default creds: postgres / postgres / db "ioamrs"
```
Edit `.env` if you want a different password.

## Part 2 — Bring up Postgres + PostGIS
```powershell
docker compose up -d db
docker compose ps            # wait for db to show "healthy"
```
**Verify** PostGIS is live inside the container:
```powershell
docker compose exec db psql -U postgres -d ioamrs -c "SELECT postgis_full_version();"
```
A version string = the data layer is ready. The `ioamrs` database, PostGIS, and pgcrypto were all created automatically on first boot (see `infra/db/init/`).

Connection strings:
- from your host tools / pgAdmin: `postgres://postgres:postgres@localhost:5432/ioamrs`
- from inside other containers (the future NestJS API): `postgres://postgres:postgres@db:5432/ioamrs`

> **First-boot only:** Docker env vars (`POSTGRES_DB`, etc.) take effect only when the volume is empty. If you change them later, reset with `docker compose down -v` (this deletes the data volume) and `up` again.

## Part 3 — API + Web
```powershell
docker compose up -d --build backend worker   # API on :4000 + background worker
docker compose up -d frontend            # Vite dev server on :5173 (first run installs deps — slower)
docker compose ps
```
**Verify:**
```powershell
# API
curl http://localhost:4000/v1/health
# Web — open in a browser
start http://localhost:5173
```
Logs if anything misbehaves:
```powershell
docker compose logs -f backend
docker compose logs -f frontend
```

Everything at once, after the first build:
```powershell
docker compose up -d
```

The core unit tests still run on the host (no Docker needed), or in a throwaway container:
```powershell
docker run --rm -v ${PWD}/backend:/app -w /app node:22-alpine node --test
```

---

## Part 4 — The mobile app (the part Docker can't fully do)

**Option A — Emulator (smoothest): run Flutter on the host.**
Docker gives you nothing here. Install Flutter + Android Studio natively (see `SETUP_WINDOWS.md`, Part C), then:
```powershell
cd C:\ioamrs\mobile
flutter pub get
flutter run
```
The app already targets `http://10.0.2.2:4000` — the emulator's alias for your host's `localhost`, where the Dockerized API is published. No change needed.

**Option B — Real phone (Docker-native): build an APK in a container, sideload it.**
No host Flutter/Android Studio required.
```powershell
docker build -f mobile/Dockerfile.flutter -t ioamrs-apk mobile
docker create --name apk ioamrs-apk
docker cp apk:/app/build/app/outputs/flutter-apk/app-debug.apk .
docker rm apk
```
Transfer `app-debug.apk` to your Android phone and install it (enable "install unknown apps").
**Important for a physical phone:** it can't reach `10.0.2.2`. Point the app at your PC's LAN IP first — edit `mobile/lib/core/api_client.dart`:
```dart
ApiClient({this.base = 'http://192.168.X.Y:4000/v1'}); // your PC's LAN IP from `ipconfig`
```
and allow inbound TCP 4000 through Windows Firewall. Phone and PC must be on the same Wi-Fi.

---

## Common Docker issues
| Symptom | Fix |
|---|---|
| `db` never goes healthy | `docker compose logs db`. If you changed creds after first boot, run `docker compose down -v` then `up` (wipes data). |
| `postgis_full_version()` errors | The init didn't run because the volume wasn't empty — `down -v` and `up` again. |
| Web shows blank / no hot reload | Already set `CHOKIDAR_USEPOLLING=true`; if still flaky on Windows, run web on the host instead: `cd web; npm install; npm run dev`. |
| Web can't reach API in browser | API must be published (`docker compose ps` shows `0.0.0.0:4000`). `VITE_API_BASE` is `http://localhost:4000/v1` because the browser runs on the host. |
| Port already allocated | Something else uses 5432/4000/5173 — stop it, or change the host side of the `ports:` mapping. |
| `api` build can't find core | The api build context is the repo root (set in compose) — run `docker compose` from `C:\ioamrs`, not from `backend/`. |

---

## When this is green
With `SELECT postgis_full_version()` returning a version against `ioamrs`, you're ready for the real backend. Next I'll generate the **NestJS + PostgreSQL** service as a new compose service (`api` swaps from the reference server to NestJS), with migrations built from `docs/05_Database_Design.md`, then JWT/MFA/RBAC. Tell me when Part 2 verifies.
