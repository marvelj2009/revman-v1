import { roundPesewas } from './money.js';

// A fee schedule version contains items keyed by structure type + zone class.
// item: { structureType, zoneClass, basis: 'flat'|'per_sqm'|'per_face', amount (pesewas) }
// zoneClass === null | '*' acts as the default for that structure type.

export function findFeeItem(feeSchedule, { structureType, zoneClass }) {
  const items = feeSchedule?.items ?? [];
  return (
    items.find((i) => i.structureType === structureType && i.zoneClass === zoneClass) ||
    items.find(
      (i) => i.structureType === structureType && (i.zoneClass == null || i.zoneClass === '*'),
    ) ||
    null
  );
}

/**
 * Compute a bill amount (pesewas) for a structure under a fee schedule.
 * structure: { type, zoneClass, widthM, heightM, faces }
 */
export function computeBillAmount(structure, feeSchedule) {
  const item = findFeeItem(feeSchedule, {
    structureType: structure.type,
    zoneClass: structure.zoneClass ?? null,
  });
  if (!item) {
    throw new Error(`No fee item for type=${structure.type} zone=${structure.zoneClass ?? 'default'}`);
  }
  switch (item.basis) {
    case 'flat':
      return item.amount;
    case 'per_face':
      return roundPesewas(item.amount * (structure.faces ?? 1));
    case 'per_sqm': {
      const area = (structure.widthM ?? 0) * (structure.heightM ?? 0);
      if (area <= 0) throw new Error('per_sqm fee requires positive width and height');
      return roundPesewas(item.amount * area);
    }
    default:
      throw new Error(`Unknown fee basis: ${item.basis}`);
  }
}
