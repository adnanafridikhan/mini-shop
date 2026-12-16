import { describe, expect, it } from "vitest";
import { computeTotals } from "./money";

// These are the SAME numbers the server tests use, so the price shown in the
// browser must match the price the server really charges.
describe("computeTotals (browser estimate)", () => {
  it("empty cart costs nothing, with no shipping", () => {
    expect(computeTotals(0)).toEqual({ subtotal: 0, shipping: 0, vat: 0, total: 0 });
  });

  it("2 mugs: 58 + 15 shipping + 2.90 VAT = 75.90", () => {
    expect(computeTotals(58)).toEqual({ subtotal: 58, shipping: 15, vat: 2.9, total: 75.9 });
  });

  it("free shipping starts exactly at AED 200", () => {
    expect(computeTotals(199.99).shipping).toBe(15);
    expect(computeTotals(200).shipping).toBe(0);
    expect(computeTotals(200)).toEqual({ subtotal: 200, shipping: 0, vat: 10, total: 210 });
  });

  it("VAT is only on the subtotal: 249 -> 12.45, total 261.45", () => {
    expect(computeTotals(249)).toEqual({ subtotal: 249, shipping: 0, vat: 12.45, total: 261.45 });
  });

  it("has no float errors (0.1 + 0.2)", () => {
    expect(computeTotals(0.1 + 0.2).subtotal).toBe(0.3);
    expect(computeTotals(19.99 * 10)).toMatchObject({ subtotal: 199.9, shipping: 15 });
  });

  it("rounds VAT to the nearest fils: 0.30 -> 0.02", () => {
    expect(computeTotals(0.3)).toMatchObject({ vat: 0.02, total: 15.32 });
  });
});
