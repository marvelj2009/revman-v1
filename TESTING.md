# IOAMRS — Testing Guide

This workspace already proves the riskiest logic. Here's the full strategy and how to extend it.

## 1. What is tested right now (run `cd packages/core && node --test`)

| Suite | Validates | Maps to |
|---|---|---|
| `money.test.js` | pesewa integer math, lossless round-trip | financial integrity |
| `fee-engine.test.js` | flat / per-sqm / per-face, zone fallback, guards | FR-BILL-2 |
| `penalty.test.js` | penalty + monthly interest, completed-month logic | FR-BILL-3 |
| `commission-idempotency.test.js` | commission %, run-once idempotency | FR-CON-4, FR-PAY-6 |
| `sync.test.js` | offline batch dedup, replay safety, provenance | **AC-OFFLINE**, FR-PAY-2 |

**Result:** 25 passing, 0 failing. These are the parts where a bug silently loses public revenue, so they are tested first and hardest.

## 2. The test pyramid (target state)

```
        ┌───────────────┐
        │   E2E (few)   │  Playwright (web) · integration_test (Flutter)
        ├───────────────┤  apply→pay→permit ; offline 72h→sync
        │ Integration   │  API + Postgres + queue + PSP sandbox
        ├───────────────┤  contract tests vs GhanaPost/GIFMIS/PSP mocks
        │  Unit (many)  │  ← packages/core lives here (done)
        └───────────────┘
```

## 3. How to add tests at each layer

**Core (unit)** — drop a `*.test.js` in `packages/core/test/`, run `node --test`. No framework, no install.

**Backend (integration)** — once on NestJS:
- `Jest` + `Supertest` against the API with an ephemeral Postgres (Testcontainers).
- Required cases: tenant isolation (a user of tenant A cannot read tenant B), RBAC denials, webhook signature rejection, **EOD reconciliation matches PSP settlement to the cedi (AC-RECON)**, and **leakage detection surfaces every injected under-declaration (AC-LEAK)**.

**Web (component/e2e)** — `Vitest` + Testing Library for components; `Playwright` for the apply→pay→permit journey.

**Mobile (unit/e2e)** — `flutter test` for `OfflineQueue` (mirror the `sync.test.js` cases in Dart); `integration_test` for the offline→online flow on an emulator.

## 4. The non-negotiable acceptance tests (from the SRS)

| ID | Test | Pass condition |
|---|---|---|
| AC-OFFLINE | Disable network 72h; register 50 structures + 200 payments; reconnect | 100% sync, correct GPS/commission, **zero duplicates** (core logic already proven) |
| AC-RECON | EOD reconciliation across POS + MoMo + card | matches to the cedi; mismatches open an audit case |
| AC-LEAK | Seed under-declarations | variance dashboard surfaces every one |

## 5. CI gate (add as `.github/workflows/ci.yml`)
```yaml
name: ci
on: [push, pull_request]
jobs:
  core:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '20' }
      - run: cd packages/core && node --test
  web:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '20' }
      - run: cd web && npm ci && npm run build
  # mobile: flutter test  (add once the Flutter toolchain is in CI)
```
Coverage gate ≥ 80% on services (NFR-MAINT-1); block merge on any failing acceptance test.
