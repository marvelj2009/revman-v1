import { Router } from 'express';
import { store } from '../store.js';

export const healthRouter = Router();

healthRouter.get('/', (req, res) => {
  res.json({
    status: 'ok',
    structures: store.structures.length,
    payments: store.payments.length,
    uptimeSeconds: Math.round(process.uptime()),
  });
});
