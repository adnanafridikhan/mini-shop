import { describe, expect, it } from "vitest";
import { formatPrice } from "./format";

describe("formatPrice", () => {
  it("shows AED with 2 decimals", () => {
    const text = formatPrice(29).replace(/\s/g, " "); // some systems use a special space
    expect(text).toContain("AED");
    expect(text).toContain("29.00");
  });
  it("uses a thousands separator", () => {
    expect(formatPrice(1234.5)).toContain("1,234.50");
  });
});
