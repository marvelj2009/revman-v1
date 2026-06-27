import { roundPesewas } from './money.js';

/** Whole completed months between two dates (0 if `to` <= `from`). */
export function monthsBetween(from, to) {
  const f = new Date(from);
  const t = new Date(to);
  if (t <= f) return 0;
  let months = (t.getFullYear() - f.getFullYear()) * 12 + (t.getMonth() - f.getMonth());
  if (t.getDate() < f.getDate()) months -= 1;
  return Math.max(0, months);
}

/**
 * Compute penalty + interest for a bill as of a date.
 * bill:  { outstanding (pesewas), dueDate }
 * rules: { penaltyPct, interestPctPerMonth }   // e.g. 10 means 10%
 * Policy: one-off penalty on becoming overdue; interest accrues per completed month overdue.
 */
export function computePenalties(bill, asOf, rules) {
  const due = new Date(bill.dueDate);
  const now = new Date(asOf);
  if (now <= due || bill.outstanding <= 0) {
    return { penalty: 0, interest: 0, monthsOverdue: 0, totalDue: bill.outstanding };
  }
  const penalty = roundPesewas(bill.outstanding * (rules.penaltyPct / 100));
  const monthsOverdue = monthsBetween(bill.dueDate, asOf);
  const interest = roundPesewas(bill.outstanding * (rules.interestPctPerMonth / 100) * monthsOverdue);
  return {
    penalty,
    interest,
    monthsOverdue,
    totalDue: bill.outstanding + penalty + interest,
  };
}
