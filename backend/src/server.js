import { createApp } from './app.js';

const PORT = process.env.PORT || 4000;
const app = createApp();

app.listen(PORT, '0.0.0.0', () => {
  console.log(`IOAMRS API on http://localhost:${PORT}`);
  console.log(`Swagger UI:   http://localhost:${PORT}/docs`);
  console.log(`OpenAPI JSON: http://localhost:${PORT}/openapi.json`);
});
