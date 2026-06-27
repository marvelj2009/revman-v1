import { computeCommission } from './domain/commission.js';
import { computePenalties } from './domain/penalty.js';
import { reconcileBatch } from './domain/sync.js';

// The worker's job router. Given an event from the queue, it runs the right
// domain logic and returns the resulting side-effects (further jobs/messages).
// Pure and synchronous so it is fully unit-testable; the I/O (queue, DB, SMS)
// lives in the handlers/ and worker.js around it.
//
// Amounts are integer pesewas, matching the domain layer.
export function processEvent(event, ctx = {}) {
  switch (event.type) {
    // A payment was recorded by the API -> post commission + queue the receipt SMS.
    case 'payment.recorded': {
      const commission = computeCommission(event.amount, event.commissionPct);
      return {
        handled: true,
        effects: [
          { kind: 'commission.computed', contractorId: event.contractorId, paymentId: event.paymentId, amount: commission },
          { kind: 'notification.queued', channel: 'sms', template: 'receipt', to: event.payerPhone, ref: event.paymentId },
        ],
      };
    }

    // A bill crossed its due date -> accrue penalty/interest + queue a reminder.
    case 'bill.overdue': {
      const p = computePenalties(
        { outstanding: event.outstanding, dueDate: event.dueDate },
        event.asOf,
        event.rules,
      );
      return {
        handled: true,
        effects: [
          { kind: 'penalty.accrued', billId: event.billId, penalty: p.penalty, interest: p.interest, totalDue: p.totalDue },
          { kind: 'notification.queued', channel: 'sms', template: 'overdue_reminder', to: event.payerPhone, ref: event.billId },
        ],
      };
    }

    // A field device synced its offline queue -> reconcile server-side (no double-apply).
    case 'sync.batch': {
      const apply = ctx.apply ?? ((a) => ({ id: `srv_${a.idempotencyKey}` }));
      const { summary } = reconcileBatch(event.actions, apply, ctx.store);
      return {
        handled: true,
        effects: [{ kind: 'sync.reconciled', summary }],
      };
    }

    default:
      return { handled: false, effects: [] };
  }
}
