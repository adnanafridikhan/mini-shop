import { describe, expect, it } from "vitest";
import { loginSchema, registerSchema } from "../../src/schemas/auth";
import { createOrderSchema } from "../../src/schemas/order";

const good = { name: "Sara Ahmed", email: "sara@example.com", password: "Secret123" };

describe("registerSchema", () => {
  it("accepts a normal registration", () => {
    expect(registerSchema.safeParse(good).success).toBe(true);
  });

  it("trims and lowercases the email", () => {
    const r = registerSchema.parse({ ...good, email: "  Sara@Example.COM " });
    expect(r.email).toBe("sara@example.com");
  });

  it.each([
    ["too short", "Ab1"],
    ["no number", "OnlyLetters"],
    ["no letter", "12345678"],
  ])("refuses a password that is %s", (_why, password) => {
    expect(registerSchema.safeParse({ ...good, password }).success).toBe(false);
  });

  it("allows 72 bytes but refuses 73 (bcrypt only reads 72)", () => {
    expect(registerSchema.safeParse({ ...good, password: "a1" + "x".repeat(70) }).success).toBe(true);
    expect(registerSchema.safeParse({ ...good, password: "a1" + "x".repeat(71) }).success).toBe(false);
  });

  it("counts BYTES, not characters (an emoji is 4 bytes)", () => {
    expect(registerSchema.safeParse({ ...good, password: "a1" + "😀".repeat(18) }).success).toBe(false);
  });

  it("refuses bad names and emails", () => {
    expect(registerSchema.safeParse({ ...good, name: "A" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...good, email: "not-an-email" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...good, email: "a".repeat(200) + "@x.com" }).success).toBe(false);
  });

  it("does not let the caller choose a role", () => {
    const r = registerSchema.parse({ ...good, role: "ADMIN" });
    expect(r).not.toHaveProperty("role");
  });
});

describe("loginSchema", () => {
  it("only checks the shape, not the password rules", () => {
    expect(loginSchema.safeParse({ email: "a@b.co", password: "x" }).success).toBe(true);
    expect(loginSchema.safeParse({ email: "a@b.co", password: "" }).success).toBe(false);
  });
});

describe("createOrderSchema", () => {
  const shipping = { name: "Sara Ahmed", phone: "+971 50 123 4567", address: "Marina Tower 5", city: "Dubai" };
  const ok = { items: [{ productId: 1, quantity: 2 }], shipping };

  it("accepts a normal order", () => {
    expect(createOrderSchema.safeParse(ok).success).toBe(true);
  });

  it("throws away prices and totals sent by the browser", () => {
    const r = createOrderSchema.parse({
      items: [{ productId: 1, quantity: 1, price: 1, unitPrice: 1 }],
      total: 1,
      shipping,
    });
    expect(r.items[0]).toEqual({ productId: 1, quantity: 1 });
    expect(r).not.toHaveProperty("total");
  });

  it.each([0, -1, 21, 1.5, "2", null])("refuses quantity %s", (quantity) => {
    expect(createOrderSchema.safeParse({ ...ok, items: [{ productId: 1, quantity }] }).success).toBe(false);
  });

  it("refuses an empty cart, duplicates, and more than 50 products", () => {
    expect(createOrderSchema.safeParse({ ...ok, items: [] }).success).toBe(false);
    expect(createOrderSchema.safeParse({ ...ok, items: [{ productId: 1, quantity: 1 }, { productId: 1, quantity: 1 }] }).success).toBe(false);
    const many = Array.from({ length: 51 }, (_, i) => ({ productId: i + 1, quantity: 1 }));
    expect(createOrderSchema.safeParse({ ...ok, items: many }).success).toBe(false);
  });

  it("refuses a bad phone number or a missing address", () => {
    expect(createOrderSchema.safeParse({ ...ok, shipping: { ...shipping, phone: "abc" } }).success).toBe(false);
    expect(createOrderSchema.safeParse({ ...ok, shipping: { ...shipping, address: "x" } }).success).toBe(false);
  });
});
