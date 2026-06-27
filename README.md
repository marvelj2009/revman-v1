# IOAMRS — Platform Workspace

Four independent projects plus shared infrastructure. Each project folder is **self-contained** (its own `package.json`/`pubspec.yaml`, `Dockerfile`, tests, and README) and can be split into its own git repository. `docker-compose.yml` wires them together for local development.

```
ioamrs/
├── backend/     @ioamrs/backend   — API; owns the domain logic (src/domain). Node -> NestJS next.
├── frontend/    @ioamrs/frontend  — React + Vite web admin portal.
├── worker/      @ioamrs/worker    — background jobs: commission, penalties, notifications, sync.
├── mobile/      @ioamrs/mobile    — Flutter offline-first field agent app.
├── infra/                          — shared infra (DB init scripts).
└── docker-compose.yml              — orchestrates db + backend + worker + frontend.
```

## Run everything (Docker)
```bash
copy .env.example .env          # Windows  (use cp on macOS/Linux)
docker compose up -d db         # wait until `docker compose ps` shows db healthy
docker compose exec db psql -U postgres -d ioamrs -c "SELECT postgis_full_version();"
docker compose up -d --build backend worker
docker compose up -d frontend   # http://localhost:5173 (first run installs deps)
```
- API:      http://localhost:4000/v1/health
- Web:      http://localhost:5173
- Worker:   `docker compose logs worker`
- Mobile:   run on the host with Flutter, or build an APK — see `mobile/README.md`.

See `SETUP_DOCKER.md` for the full walkthrough and troubleshooting.

## Run a single project on its own (no Docker)
```bash
cd backend  && npm test && npm start      # API on :4000
cd worker   && npm test && npm start      # processes a demo batch
cd frontend && npm install && npm run dev # web on :5173
cd mobile   && flutter pub get && flutter run
```

## Where the business rules live
`backend/src/domain/` is the source of truth (fee engine, penalty/interest, commission,
payment idempotency, offline-sync reconciliation), with 25 passing tests. The worker carries
a copy of the same domain modules. **Production note:** publish that domain code as a shared
private package (@ioamrs/core) so backend and worker consume one version instead of two copies.

## Status
- backend: 25 tests pass; reference API runs and is idempotent.
- worker: 4 tests pass; processes payment/overdue/sync events and dispatches notifications.
- frontend: runnable Vite admin wired to the API.
- mobile: runnable Flutter scaffold with offline queue.
- next: NestJS + PostgreSQL backend (migrations from the database design), then JWT/MFA/RBAC,
  then a real queue (RabbitMQ/SQS) for the worker.
