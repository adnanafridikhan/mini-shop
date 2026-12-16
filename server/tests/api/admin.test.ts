import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";
import { app, auth, makeAdmin, placeOrder, registerAndLogin, resetDb, seedProducts } from "../helpers";

let p: Awaited<ReturnType<typeof seedProducts>>;
let customer: Awaited<ReturnType<typeof registerAndLogin>>;
let admin: Awaited<ReturnType<typeof registerAndLogin>>;

const newOrder = async (productId = p.mug.id, quantity = 2) =>
  (await placeOrder(customer.token, [{ productId, quantity }])).body.order as { id: number; total: number };

const setStatus = (id: number, status: string, token = admin.token) =>
  request(app).patch(`/api/admin/orders/${id}/status`).set(auth(token)).send({ status });

beforeAll(async () => {
  await resetDb();
  p = await seedProducts();
  customer = await registerAndLogin({ name: "Carla Customer" });
  admin = await registerAndLogin({ name: "Boss Admin" });
  await makeAdmin(admin.email);
});

describe("who may enter", () => {
  const routes = [
    () => request(app).get("/api/admin/summary"),
    () => request(app).get("/api/admin/orders"),
    () => request(app).patch("/api/admin/orders/1/status").send({ status: "SHIPPED" }),
  ];

  it("401 without login on every admin route", async () => {
    for (const r of routes) expect((await r()).status).toBe(401);
  });

  it("403 for a normal customer on every admin route", async () => {
    for (const r of routes) expect((await r().set(auth(customer.token))).status).toBe(403);
  });

  it("an admin gets in", async () => {
    expect((await request(app).get("/api/admin/summary").set(auth(admin.token))).status).toBe(200);
  });

  it("a customer cannot change a status, and the order stays unchanged", async () => {
    const o = await newOrder();
    expect((await setStatus(o.id, "SHIPPED", customer.token)).status).toBe(403);
    const mine = await request(app).get(`/api/orders/${o.id}`).set(auth(customer.token));
    expect(mine.body.item.status).toBe("PLACED");
  });
});

describe("status rules", () => {
  // from -> to : expected HTTP status
  const table: [string, string, number][] = [
    ["PLACED", "SHIPPED", 200],
    ["PLACED", "CANCELLED", 200],
    ["PLACED", "DELIVERED", 409],
    ["PLACED", "PLACED", 409],
    ["SHIPPED", "DELIVERED", 200],
    ["SHIPPED", "CANCELLED", 409],
    ["SHIPPED", "PLACED", 409],
    ["DELIVERED", "PLACED", 409],
    ["DELIVERED", "SHIPPED", 409],
    ["DELIVERED", "CANCELLED", 409],
    ["CANCELLED", "PLACED", 409],
    ["CANCELLED", "SHIPPED", 409],
    ["CANCELLED", "DELIVERED", 409],
  ];

  it.each(table)("%s -> %s gives %i", async (from, to, expected) => {
    const o = await newOrder();
    // walk the order to the starting status through legal steps
    const path: Record<string, string[]> = { PLACED: [], SHIPPED: ["SHIPPED"], DELIVERED: ["SHIPPED", "DELIVERED"], CANCELLED: ["CANCELLED"] };
    for (const step of path[from]) expect((await setStatus(o.id, step)).status).toBe(200);
    const res = await setStatus(o.id, to);
    expect(res.status).toBe(expected);
    if (expected === 200) expect(res.body.item.status).toBe(to);
  });

  it("400 for an unknown status or a bad id, 404 for an unknown order", async () => {
    const o = await newOrder();
    expect((await setStatus(o.id, "FLYING")).status).toBe(400);
    expect((await setStatus("abc" as never, "SHIPPED")).status).toBe(400);
    expect((await setStatus(999999, "SHIPPED")).status).toBe(404);
  });

  it("two admins clicking at the same moment: exactly one wins", async () => {
    const o = await newOrder();
    const results = await Promise.all([setStatus(o.id, "SHIPPED"), setStatus(o.id, "CANCELLED")]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
  });

  it("the customer sees the new status on their own order", async () => {
    const o = await newOrder();
    await setStatus(o.id, "SHIPPED");
    const res = await request(app).get(`/api/orders/${o.id}`).set(auth(customer.token));
    expect(res.body.item.status).toBe("SHIPPED");
  });
});

describe("summary and list", () => {
  it("summary counts per status; revenue does not include cancelled orders", async () => {
    const before = (await request(app).get("/api/admin/summary").set(auth(admin.token))).body;
    const a = await newOrder(p.mug.id, 2); // 75.90
    const b = await newOrder(p.headphones.id, 1); // 261.45
    await setStatus(b.id, "CANCELLED");
    const after = (await request(app).get("/api/admin/summary").set(auth(admin.token))).body;

    expect(after.orders).toBe(before.orders + 2);
    expect(after.counts.PLACED).toBe(before.counts.PLACED + 1);
    expect(after.counts.CANCELLED).toBe(before.counts.CANCELLED + 1);
    expect(after.revenue).toBeCloseTo(before.revenue + a.total, 2);
    expect(after.customers).toBe(1);
  });

  it("lists orders of all customers with their name and email, newest first", async () => {
    const o = await newOrder();
    const res = await request(app).get("/api/admin/orders").set(auth(admin.token));
    expect(res.status).toBe(200);
    expect(res.body.items[0].id).toBe(o.id);
    expect(res.body.items[0].customer).toEqual({ id: customer.id, name: "Carla Customer", email: customer.email });
    expect(JSON.stringify(res.body)).not.toContain("passwordHash");
  });

  it("filters by status and refuses a bad filter", async () => {
    const res = await request(app).get("/api/admin/orders?status=CANCELLED").set(auth(admin.token));
    expect(res.body.items.length).toBeGreaterThan(0);
    expect(res.body.items.every((o: { status: string }) => o.status === "CANCELLED")).toBe(true);
    expect((await request(app).get("/api/admin/orders?status=NOPE").set(auth(admin.token))).status).toBe(400);
  });
});
