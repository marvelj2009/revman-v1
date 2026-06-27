import { processEvent } from './processor.js';
import { dispatchNotification } from './handlers/notifications.js';

// IOAMRS worker entry point.
//
// In production this subscribes to a queue (RabbitMQ/SQS — see the architecture
// doc) and processes events forever. For this increment it processes a small
// built-in demo batch so `node src/worker.js` produces visible output and proves
// the processing core works end-to-end.

const demoEvents = [
  {
    type: 'payment.recorded',
    paymentId: 'p1',
    amount: 9000, // GHS 90.00 in pesewas
    commissionPct: 40, // the proposal's BOT rate
    contractorId: 'c1',
    payerPhone: '0240000000',
  },
  {
    type: 'bill.overdue',
    billId: 'b1',
    outstanding: 10000, // GHS 100.00
    dueDate: '2026-01-01',
    asOf: '2026-04-01',
    rules: { penaltyPct: 10, interestPctPerMonth: 2 },
    payerPhone: '0240000000',
  },
];

function run(events) {
  console.log('[worker] starting — processing demo events (wire to RabbitMQ/SQS in production)\n');
  for (const event of events) {
    const { handled, effects } = processEvent(event);
    console.log(`[worker] event=${event.type} handled=${handled}`);
    for (const effect of effects) {
      if (effect.kind === 'notification.queued') {
        dispatchNotification(effect);
      } else {
        console.log(`  effect ${effect.kind}:`, JSON.stringify(effect));
      }
    }
    console.log('');
  }
  console.log('[worker] done. In production the loop never exits — it pulls the next message.');
}

run(demoEvents);
