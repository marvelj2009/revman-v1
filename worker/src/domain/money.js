// Money is handled everywhere as INTEGER pesewas (1 GHS = 100 pesewas).
// Never use floats for money. Convert at the edges only.

const MONEY_RE = /^-?\d+(\.\d{1,2})?$/;

/** "450.00" | 450 -> 45000 (pesewas) */
export function ghsToPesewas(value) {
  const s = String(value).trim();
  if (!MONEY_RE.test(s)) throw new Error(`Invalid money value: ${value}`);
  const neg = s.startsWith('-');
  const [whole, frac = ''] = s.replace('-', '').split('.');
  const pesewas = Number(whole) * 100 + Number((frac + '00').slice(0, 2));
  return neg ? -pesewas : pesewas;
}

/** 45000 -> "450.00" */
export function pesewasToGhs(pesewas) {
  const n = Math.round(pesewas);
  const neg = n < 0;
  const abs = Math.abs(n);
  const ghs = `${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
  return neg ? `-${ghs}` : ghs;
}

/** Round any computed pesewa value to a whole pesewa. */
export function roundPesewas(x) {
  return Math.round(x);
}
