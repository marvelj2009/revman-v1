import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { store } from '../store.js';
import { computeBillAmount } from '../domain/fee-engine.js';
import { pesewasToGhs } from '../domain/money.js';

export const structuresRouter = Router();

const VALID_TYPES = ['billboard', 'banner', 'signboard', 'digital_billboard', 'street_pole', 'transit', 'event', 'temporary'];

// POST /structures — register a structure; the fee engine generates the bill.
structuresRouter.post('/', (req, res, next) => {
  try {
    const { type, zoneClass = null, widthM, heightM, faces, advertiserId } = req.body ?? {};
    if (!VALID_TYPES.includes(type)) {
      return res.status(400).json({ title: 'Invalid structure type', detail: `type must be one of: ${VALID_TYPES.join(', ')}` });
    }
    const structure = {
      id: randomUUID(),
      type,
      zoneClass,
      widthM,
      heightM,
      faces,
      advertiserId: advertiserId ?? null,
      status: 'active',
      createdAt: new Date().toISOString(),
    };
    const amount = computeBillAmount(structure, store.feeSchedule); // throws on bad input
    const bill = {
      id: randomUUID(),
      structureId: structure.id,
      amount,
      amountGhs: pesewasToGhs(amount),
      outstanding: amount,
      status: 'unpaid',
    };
    store.structures.push(structure);
    store.bills.push(bill);
    res.status(201).json({ structure, bill });
  } catch (err) {
    next(err);
  }
});

// GET /structures — list registered structures.
structuresRouter.get('/', (req, res) => {
  res.json({ data: store.structures, total: store.structures.length });
});
