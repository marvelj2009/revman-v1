# @ioamrs/worker — background jobs

Consumes events and runs the event-driven side of the platform: contractor **commission** posting, **penalty/interest** accrual, **notification** dispatch (SMS/email/WhatsApp), and offline-**sync reconciliation**.

```bash
npm test        # 4 processor tests
npm start       # processes a demo batch and prints the effects
```
- `src/processor.js` — routes an event to the right domain logic (pure, tested).
- `src/handlers/` — side-effect adapters (notifications now; payments/DB next).
- `src/worker.js` — entry point; swap the demo batch for a RabbitMQ/SQS subscription in production.
