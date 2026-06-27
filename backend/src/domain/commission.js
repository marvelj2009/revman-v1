import { roundPesewas } from './money.js';

/** Commission (pesewas) earned on a payment amount given a contractor rate (%). */
export function computeCommission(amountPesewas, commissionPct) {
  if (commissionPct < 0 || commissionPct > 100) {
    throw new Error(`commissionPct out of range: ${commissionPct}`);
  }
  return roundPesewas(amountPesewas * (commissionPct / 100));
}
