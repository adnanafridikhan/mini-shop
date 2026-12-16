// Shop money rules. The server uses the SAME rules and decides the real total;
// here we only show an estimate before the order is placed.
// We count in fils (1 AED = 100 fils), so we add whole numbers and avoid 0.1 + 0.2 surprises.
export const FREE_SHIPPING_FROM = 200; // AED
export const SHIPPING_FEE = 15; // AED
export const VAT_PERCENT = 5; // 5% UAE VAT

export function computeTotals(subtotal: number) {
  const subtotalFils = Math.round(subtotal * 100);
  const shippingFils = subtotalFils === 0 || subtotalFils >= FREE_SHIPPING_FROM * 100 ? 0 : SHIPPING_FEE * 100;
  const vatFils = Math.round((subtotalFils * VAT_PERCENT) / 100);
  return {
    subtotal: subtotalFils / 100,
    shipping: shippingFils / 100,
    vat: vatFils / 100,
    total: (subtotalFils + shippingFils + vatFils) / 100,
  };
}
