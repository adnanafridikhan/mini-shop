import { describe, expect, it } from "vitest";
import { computeTotals, fromFils, toFils } from "../../src/lib/money";

describe("toFils / fromFils", () => {
  it("turns AED into whole fils without float errors", () => {
    expect(toFils(29)).toBe(2900);
    expect(toFils("19.99")).toBe(1999);
    expect(toFils(0.1 + 0.2)).toBe(30); // 0.30000000000000004 in JavaScript
  });

  it("turns fils back into AED", () => {
    expect(fromFils(1999)).toBe(19.99);
    expect(fromFils(0)).toBe(0);
  });
});

describe("computeTotals (shipping AED 15 under AED 200, VAT 5%)", () => {
  it("an empty cart costs nothing", () => {
    expect(computeTotals(0)).toEqual({ subtotal: 0, shipping: 0, vat: 0, total: 0 });
  });

  it("charges shipping below the free-shipping line", () => {
    const t = computeTotals(5800); // AED 58.00
    expect(t.shipping).toBe(1500);
    expect(t.vat).toBe(290); // AED 2.90
    expect(t.total).toBe(5800 + 1500 + 290);
  });

  it("AED 199.99 still pays shipping, AED 200.00 does not", () => {
    expect(computeTotals(19999).shipping).toBe(1500);
    expect(computeTotals(20000).shipping).toBe(0);
    expect(computeTotals(20001).shipping).toBe(0);
  });

  it("VAT is calculated on the subtotal only, not on shipping", () => {
    expect(computeTotals(10000).vat).toBe(500); // 5% of AED 100, shipping not included
  });

  it("rounds VAT to the nearest fils", () => {
    expect(computeTotals(19999).vat).toBe(1000); // 999.95 -> 1000
    expect(computeTotals(10).vat).toBe(1); // 0.5 -> 1
    expect(computeTotals(9).vat).toBe(0); // 0.45 -> 0
  });

  it("always returns whole numbers", () => {
    for (const subtotal of [1, 33, 999, 12345, 19999, 20000, 98765]) {
      const t = computeTotals(subtotal);
      for (const v of Object.values(t)) expect(Number.isInteger(v)).toBe(true);
      expect(t.total).toBe(t.subtotal + t.shipping + t.vat);
    }
  });
});
