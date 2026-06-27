# @ioamrs/backend — API (Node + Express + Swagger)

Express API exposing the IOAMRS domain logic, with auto-served **Swagger / OpenAPI** docs.

## Structure
```
src/
├── server.js              entry — starts the HTTP server
├── app.js                 express app: middleware, routes, swagger, error handling
├── store.js               in-memory data store (the single seam to swap for PostgreSQL)
├── openapi.js             OpenAPI 3.0.3 spec (hand-authored, exact)
├── routes/
│   ├── health.routes.js
│   ├── structures.routes.js   POST registers a structure -> fee engine bills it
│   └── payments.routes.js     POST is idempotent via the Idempotency-Key header
└── domain/                pure business logic (fee engine, penalty, commission,
                           idempotency, sync) — unit-tested, unchanged
test/                      node --test domain tests (no install needed)
```

## Run locally
```bash
npm install
npm start
```
- API base: http://localhost:4000/v1
- **Swagger UI:  http://localhost:4000/docs**   ← interactive API documentation
- OpenAPI JSON:  http://localhost:4000/openapi.json

## Test
```bash
npm test        # 25 domain tests via node --test (no dependencies required)
```

## Endpoints
| Method | Path | Notes |
|---|---|---|
| GET  | `/v1/health` | service status |
| POST | `/v1/structures` | register a structure; auto-generates its bill |
| GET  | `/v1/structures` | list structures |
| POST | `/v1/payments` | record a payment; **requires `Idempotency-Key` header** |

## Try it (curl)
```bash
# register a 6x3 billboard in zone A -> bill GHS 90.00
curl -s -X POST localhost:4000/v1/structures -H 'Content-Type: application/json' \
  -d '{"type":"billboard","zoneClass":"A","widthM":6,"heightM":3}'

# pay it (idempotent)
curl -s -X POST localhost:4000/v1/payments -H 'Content-Type: application/json' \
  -H 'Idempotency-Key: pay_001' \
  -d '{"billId":"<BILL_ID>","amount":"90.00","channel":"momo"}'
```

## Next
Swap `store.js` for a PostgreSQL repository (schema in the database-design doc), add JWT/MFA/RBAC, and wire payment/overdue events to the worker's queue.
