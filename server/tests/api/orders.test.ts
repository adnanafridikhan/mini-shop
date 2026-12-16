import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";
import { app, auth, placeOrder, prisma, registerAndLogin, resetDb, seedProducts, shipping } from "../helpers";

let p: Awaited<ReturnType<typeof seedProducts>>;
let alice: Awaited<ReturnType<typeof registerAndLogin>>;
let bob: Awaited<ReturnType<typeof registerAndLogin>>;

beforeAll(async () => {
  await resetDb();
  p = await seedProducts();
  alice = await registerAndLogin({ name: "Alice A" });
  bob = await registerAndLogin({ name: "Bob B" });
});

describe("placing an order", () => {
  it("calculates everything on the server: 2 mugs = 58 + 15 shipping + 2.90 VAT", async () => {
    const res = await placeOrder(alice.token, [{ productId: p.mug.id, quantity: 2 }]);
    expect(res.status).toBe(201);
    expect(res.body.order).toMatchObject({ status: "PLACED", subtotal: 58, shippingFee: 15, vat: 2.9, total: 75.9 });
    expect(res.body.order.items).toEqual([
      { productId: p.mug.id, name: "Mug", unitPrice: 29, quantity: 2, lineTotal: 58 },
    ]);
    expect(res.body.order.shipTo).toEqual(shipping);
  });

  it("free shipping starts exactly at AED 200", async () => {
    const res = await placeOrder(alice.token, [{ productId: p.exact200.id, quantity: 1 }]);
    expect(res.body.order).toMatchObject({ subtotal: 200, shippingFee: 0, vat: 10, total: 210 });
  });

  it("just under AED 200 still pays shipping (199.99)", async () => {
    // 19.99 x 10 = 199.90
    const res = await placeOrder(alice.token, [{ productId: p.odd.id, quantity: 10 }]);
    expect(res.body.order).toMatchObject({ subtotal: 199.9, shippingFee: 15 });
  });

  it("handles tiny prices without float errors (3 x 0.10)", async () => {
    const res = await placeOrder(alice.token, [{ productId: p.cheap.id, quantity: 3 }]);
    expect(res.body.order.subtotal).toBe(0.3);
    expect(res.body.order.vat).toBe(0.02); // 5% of 0.30 = 0.015, rounded to the nearest fils = 0.02
    expect(res.body.order.total).toBe(15.32); // 0.30 + 15.00 shipping + 0.02 VAT
  });

  it("ignores prices and totals sent by the browser", async () => {
    const res = await placeOrder(
      alice.token,
      [{ productId: p.headphones.id, quantity: 1, price: 1, unitPrice: 1 } as never],
      { total: 1, subtotal: 1 },
    );
    expect(res.status).toBe(201);
    expect(res.body.order.total).toBe(261.45); // 249 + 0 shipping + 12.45 VAT
  });

  it("keeps the old price on old orders when the product price changes later", async () => {
    const order = (await placeOrder(bob.token, [{ productId: p.mug.id, quantity: 1 }])).body.order;
    await prisma.product.update({ where: { id: p.mug.id }, data: { price: 1 } });
    const again = await request(app).get(`/api/orders/${order.id}`).set(auth(bob.token));
    await prisma.product.update({ where: { id: p.mug.id }, data: { price: 29 } });
    expect(again.body.item.items[0].unitPrice).toBe(29);
    expect(again.body.item.total).toBe(order.total);
  });
});

describe("refused orders", () => {
  it("401 without login", async () => {
    const res = await request(app).post("/api/orders").send({ items: [{ productId: p.mug.id, quantity: 1 }], shipping });
    expect(res.status).toBe(401);
  });

  it.each([0, -3, 21, 1.5])("400 for quantity %s", async (quantity) => {
    expect((await placeOrder(alice.token, [{ productId: p.mug.id, quantity }])).status).toBe(400);
  });

  it("400 for an empty cart, duplicates, a bad phone and a missing shipping block", async () => {
    expect((await placeOrder(alice.token, [])).status).toBe(400);
    expect((await placeOrder(alice.token, [{ productId: p.mug.id, quantity: 1 }, { productId: p.mug.id, quantity: 1 }])).status).toBe(400);
    const badPhone = await request(app).post("/api/orders").set(auth(alice.token))
      .send({ items: [{ productId: p.mug.id, quantity: 1 }], shipping: { ...shipping, phone: "abc" } });
    expect(badPhone.status).toBe(400);
    const noShipping = await request(app).post("/api/orders").set(auth(alice.token))
      .send({ items: [{ productId: p.mug.id, quantity: 1 }] });
    expect(noShipping.status).toBe(400);
  });

  it("an unknown product refuses the WHOLE order and saves nothing", async () => {
    const before = await prisma.order.count();
    const res = await placeOrder(alice.token, [
      { productId: p.mug.id, quantity: 1 },
      { productId: 999999, quantity: 1 },
    ]);
    expect(res.status).toBe(400);
    expect(await prisma.order.count()).toBe(before);
  });
});

describe("reading orders", () => {
  it("each customer sees only their own orders, newest first", async () => {
    const mine = await request(app).get("/api/orders").set(auth(alice.token));
    const bobs = await request(app).get("/api/orders").set(auth(bob.token));
    expect(mine.body.total).toBe(5);
    expect(bobs.body.total).toBe(1);
    const ids = mine.body.items.map((o: { id: number }) => o.id);
    expect(ids).toEqual([...ids].sort((a, b) => b - a));
  });

  it("someone else's order looks like a missing order (404)", async () => {
    const bobsOrder = (await request(app).get("/api/orders").set(auth(bob.token))).body.items[0];
    expect((await request(app).get(`/api/orders/${bobsOrder.id}`).set(auth(bob.token))).status).toBe(200);
    expect((await request(app).get(`/api/orders/${bobsOrder.id}`).set(auth(alice.token))).status).toBe(404);
  });

  it("400 for a bad id, 404 for an unknown id, 401 without login", async () => {
    expect((await request(app).get("/api/orders/abc").set(auth(alice.token))).status).toBe(400);
    expect((await request(app).get("/api/orders/999999").set(auth(alice.token))).status).toBe(404);
    expect((await request(app).get("/api/orders")).status).toBe(401);
  });
});
