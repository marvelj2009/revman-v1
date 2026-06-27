import { IdempotencyStore } from './domain/idempotency.js';

// In-memory data store. This is the single seam to swap for PostgreSQL: replace
// the arrays/methods here with a repository backed by the DB, and the routes
// below don't change.
export const store = {
  feeSchedule: {
    version: 1,
    items: [
      { structureType: 'billboard', zoneClass: 'A', basis: 'per_sqm', amount: 500 }, // GHS 5.00/sqm
      { structureType: 'billboard', zoneClass: null, basis: 'per_sqm', amount: 300 }, // default zone
      { structureType: 'banner', zoneClass: null, basis: 'flat', amount: 8000 }, // GHS 80.00
      { structureType: 'signboard', zoneClass: null, basis: 'per_face', amount: 2500 }, // GHS 25/face
    ],
  },
  contractor: { id: 'c1', name: 'Zone A Contractor', commissionPct: 40 },
  structures: [],
  bills: [],
  payments: [],
  paymentIdem: new IdempotencyStore(),
};
