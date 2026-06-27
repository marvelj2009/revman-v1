import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { store } from '../store.js';
import { ghsToPesewas, pesewasToGhs } from '../domain/money.js';
import { computeCommission } from '../domain/commission.js';

export const paymentsRouter = Router();

const CHANNELS = ['pos', 'momo', 'card', 'bank', 'qr', 'ussd'];

// POST /payments — record a payment. Idempotent via the Idempotency-Key header:
// re-sending the same key (e.g. an offline-sync replay) returns the original
// receipt and never double-charges.
paymentsRouter.post('/', (req, res, next) => {
  try {
    const key = req.get('Idempotency-Key');
    if (!key) {
      return res.status(400).json({ title: 'Idempotency-Key header required' });
    }
    const { billId, amount, channel } = req.body ?? {};
    if (!CHANNELS.includes(channel)) {
      return res.status(400).json({ title: 'Invalid channel', detail: `channel must be one of: ${CHANNELS.join(', ')}` });
    }

    const { result, replayed } = store.paymentIdem.process(key, () => {
      const bill = store.bills.find((b) => b.id === billId);
      if (!bill) {
        const e = new Error('bill not found');
        e.status = 404;
        throw e;
      }
      const pesewas = ghsToPesewas(amount); // throws on bad money format
      bill.outstanding = Math.max(0, bill.outstanding - pesewas);
      bill.status = bill.outstanding === 0 ? 'paid' : 'partial';

      const commission = computeCommission(pesewas, store.contractor.commissionPct);
      const payment = {
        id: randomUUID(),
        billId: bill.id,
        channel,
        amount: pesewas,
        amountGhs: pesewasToGhs(pesewas),
        commission,
        commissionGhs: pesewasToGhs(commission),
        contractorId: store.contractor.id,
        receiptNo: `RCPT-ONMA-${String(store.payments.length + 1).padStart(7, '0')}`,
        createdAt: new Date().toISOString(),
      };
      store.payments.push(payment);
      return payment;
    });

    res.status(replayed ? 200 : 201).json({ ...result, replayed });
  } catch (err) {
    next(err);
  }
});
