// OpenAPI 3.0.3 specification for the IOAMRS API.
// Hand-authored so the docs exactly match the routes. Served at /docs (UI) and
// /openapi.json (raw spec). When the backend grows, extend paths/components here.

export const openapiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'IOAMRS API',
    version: '0.2.0',
    description:
      'Integrated Outdoor Advertising Management & Revenue Collection System — Okwaikwei North Municipal Assembly. ' +
      'Money is in Ghana Cedis (GHS). Payment writes are idempotent via the Idempotency-Key header.',
  },
  servers: [{ url: '/v1', description: 'Versioned API base' }],
  tags: [
    { name: 'Health', description: 'Service status' },
    { name: 'Structures', description: 'Advertising asset register' },
    { name: 'Payments', description: 'Revenue collection' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
    schemas: {
      Health: {
        type: 'object',
        properties: {
          status: { type: 'string', example: 'ok' },
          structures: { type: 'integer', example: 1 },
          payments: { type: 'integer', example: 1 },
          uptimeSeconds: { type: 'integer', example: 42 },
        },
      },
      CreateStructure: {
        type: 'object',
        required: ['type'],
        properties: {
          type: {
            type: 'string',
            enum: ['billboard', 'banner', 'signboard', 'digital_billboard', 'street_pole', 'transit', 'event', 'temporary'],
            example: 'billboard',
          },
          zoneClass: { type: 'string', nullable: true, example: 'A' },
          widthM: { type: 'number', example: 6 },
          heightM: { type: 'number', example: 3 },
          faces: { type: 'integer', example: 2 },
          advertiserId: { type: 'string', nullable: true, example: 'adv-demo' },
        },
      },
      Structure: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          type: { type: 'string' },
          zoneClass: { type: 'string', nullable: true },
          widthM: { type: 'number', nullable: true },
          heightM: { type: 'number', nullable: true },
          faces: { type: 'integer', nullable: true },
          advertiserId: { type: 'string', nullable: true },
          status: { type: 'string', example: 'active' },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      Bill: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          structureId: { type: 'string', format: 'uuid' },
          amount: { type: 'integer', description: 'Amount in pesewas', example: 9000 },
          amountGhs: { type: 'string', example: '90.00' },
          outstanding: { type: 'integer', example: 9000 },
          status: { type: 'string', example: 'unpaid' },
        },
      },
      CreatePayment: {
        type: 'object',
        required: ['billId', 'amount', 'channel'],
        properties: {
          billId: { type: 'string', format: 'uuid' },
          amount: { type: 'string', description: 'Amount in GHS, e.g. "90.00"', example: '90.00' },
          channel: { type: 'string', enum: ['pos', 'momo', 'card', 'bank', 'qr', 'ussd'], example: 'momo' },
        },
      },
      Payment: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          billId: { type: 'string', format: 'uuid' },
          channel: { type: 'string' },
          amountGhs: { type: 'string', example: '90.00' },
          commissionGhs: { type: 'string', example: '36.00' },
          contractorId: { type: 'string', example: 'c1' },
          receiptNo: { type: 'string', example: 'RCPT-ONMA-0000001' },
          replayed: { type: 'boolean', description: 'true if this was an idempotent replay', example: false },
        },
      },
      Error: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          detail: { type: 'string' },
        },
      },
    },
  },
  paths: {
    '/health': {
      get: {
        tags: ['Health'],
        summary: 'Service health',
        responses: {
          200: { description: 'OK', content: { 'application/json': { schema: { $ref: '#/components/schemas/Health' } } } },
        },
      },
    },
    '/structures': {
      post: {
        tags: ['Structures'],
        summary: 'Register a structure (auto-generates its bill)',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/CreateStructure' } } },
        },
        responses: {
          201: {
            description: 'Created',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    structure: { $ref: '#/components/schemas/Structure' },
                    bill: { $ref: '#/components/schemas/Bill' },
                  },
                },
              },
            },
          },
          400: { description: 'Validation error', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        },
      },
      get: {
        tags: ['Structures'],
        summary: 'List structures',
        responses: {
          200: {
            description: 'OK',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: { type: 'array', items: { $ref: '#/components/schemas/Structure' } },
                    total: { type: 'integer' },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/payments': {
      post: {
        tags: ['Payments'],
        summary: 'Record a payment (idempotent)',
        parameters: [
          {
            name: 'Idempotency-Key',
            in: 'header',
            required: true,
            schema: { type: 'string' },
            description: 'A stable key per payment. Re-sending the same key returns the original receipt and never double-charges.',
            example: 'pay_demo_001',
          },
        ],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/CreatePayment' } } },
        },
        responses: {
          201: { description: 'Payment recorded', content: { 'application/json': { schema: { $ref: '#/components/schemas/Payment' } } } },
          200: { description: 'Idempotent replay — original payment returned', content: { 'application/json': { schema: { $ref: '#/components/schemas/Payment' } } } },
          400: { description: 'Missing Idempotency-Key or invalid input', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
          404: { description: 'Bill not found', content: { 'application/json': { schema: { $ref: '#/components/schemas/Error' } } } },
        },
      },
    },
  },
};
