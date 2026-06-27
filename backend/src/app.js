import express from 'express';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';

import { openapiSpec } from './openapi.js';
import { healthRouter } from './routes/health.routes.js';
import { structuresRouter } from './routes/structures.routes.js';
import { paymentsRouter } from './routes/payments.routes.js';

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());

  // ---- API routes (versioned) ----
  app.use('/v1/health', healthRouter);
  app.use('/v1/structures', structuresRouter);
  app.use('/v1/payments', paymentsRouter);

  // ---- API docs ----
  app.get('/openapi.json', (req, res) => res.json(openapiSpec));
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(openapiSpec, {
    customSiteTitle: 'IOAMRS API Docs',
  }));

  // convenience: root -> docs
  app.get('/', (req, res) => res.redirect('/docs'));

  // ---- 404 ----
  app.use((req, res) => res.status(404).json({ title: 'Not found', detail: req.originalUrl }));

  // ---- error handler ----
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    const status = err.status || 400;
    res.status(status).json({ title: 'Error', detail: err.message });
  });

  return app;
}
