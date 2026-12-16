// Shop money rules. The website uses the same rules to SHOW a total,
// but only this server code decides the REAL total.
// We count in fils (1 AED = 100 fils) so we only add whole numbers. No 0.1 + 0.2 surprises.
export const FREE_SHIPPING_FROM_FILS = 200 * 100; // free shipping from AED 200
export const SHIPPING_FEE_FILS = 15 * 100; // AED 15
export const VAT_PERCENT = 5; // UAE VAT

export function toFils(amount: { toString(): string } | number): number {
  return Math.round(Number(amount.toString()) * 100);
}

export function fromFils(fils: number): number {
  return fils / 100;
}

export function computeTotals(subtotalFils: number) {
  const shipping = subtotalFils === 0 || subtotalFils >= FREE_SHIPPING_FROM_FILS ? 0 : SHIPPING_FEE_FILS;
  const vat = Math.round((subtotalFils * VAT_PERCENT) / 100);
  return { subtotal: subtotalFils, shipping, vat, total: subtotalFils + shipping + vat };
}
