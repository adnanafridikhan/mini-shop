import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";
import { app, resetDb, seedProducts } from "../helpers";

let ids: Awaited<ReturnType<typeof seedProducts>>;

beforeAll(async () => {
  await resetDb();
  ids = await seedProducts();
});

describe("GET /api/products", () => {
  it("lists products with plain numbers and the category name", async () => {
    const res = await request(app).get("/api/products");
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(5);
    const mug = res.body.items.find((p: { name: string }) => p.name === "Mug");
    expect(mug).toEqual({ id: ids.mug.id, name: "Mug", category: "Test", price: 29, description: "Mug for tests" });
  });

  it("searches name and description, ignoring letter case", async () => {
    const res = await request(app).get("/api/products?search=HEADPH");
    expect(res.body.items.map((p: { name: string }) => p.name)).toEqual(["Headphones"]);
  });

  it("filters by category", async () => {
    expect((await request(app).get("/api/products?category=Test")).body.total).toBe(5);
    expect((await request(app).get("/api/products?category=Nothing")).body.total).toBe(0);
  });

  it("sorts by price both ways", async () => {
    const asc = (await request(app).get("/api/products?sort=price_asc")).body.items.map((p: { price: number }) => p.price);
    const desc = (await request(app).get("/api/products?sort=price_desc")).body.items.map((p: { price: number }) => p.price);
    expect(asc).toEqual([0.1, 19.99, 29, 200, 249]);
    expect(desc).toEqual([249, 200, 29, 19.99, 0.1]);
  });

  it("limits the number of items but still reports the total", async () => {
    const res = await request(app).get("/api/products?limit=2");
    expect(res.body.items).toHaveLength(2);
    expect(res.body.total).toBe(5);
  });

  it("finds products by a list of ids (used by the cart)", async () => {
    const res = await request(app).get(`/api/products?ids=${ids.mug.id},${ids.odd.id}`);
    expect(res.body.items.map((p: { id: number }) => p.id).sort()).toEqual([ids.mug.id, ids.odd.id].sort());
  });

  it("refuses wrong parameters with 400", async () => {
    expect((await request(app).get("/api/products?sort=random")).status).toBe(400);
    expect((await request(app).get("/api/products?limit=0")).status).toBe(400);
    expect((await request(app).get("/api/products?limit=999")).status).toBe(400);
    expect((await request(app).get("/api/products?ids=1,abc")).status).toBe(400);
  });

  it("is safe against SQL injection text", async () => {
    const res = await request(app).get("/api/products").query({ search: "'; DROP TABLE \"Product\"; --" });
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(0);
    expect((await request(app).get("/api/products")).body.total).toBe(5); // the table is still there
  });
});

describe("GET /api/products/:id", () => {
  it("returns one product", async () => {
    const res = await request(app).get(`/api/products/${ids.headphones.id}`);
    expect(res.status).toBe(200);
    expect(res.body.item.price).toBe(249);
  });

  it("404 for a missing product, 400 for a bad id", async () => {
    expect((await request(app).get("/api/products/999999")).status).toBe(404);
    expect((await request(app).get("/api/products/abc")).status).toBe(400);
    expect((await request(app).get("/api/products/99999999999")).status).toBe(400);
  });
});

describe("GET /api/categories and health routes", () => {
  it("lists categories", async () => {
    const res = await request(app).get("/api/categories");
    expect(res.status).toBe(200);
  });

  it("health routes work and unknown routes answer JSON 404", async () => {
    expect((await request(app).get("/api/health")).body.status).toBe("ok");
    expect((await request(app).get("/api/health/db")).body.database).toBe("connected");
    const res = await request(app).get("/api/nothing-here");
    expect(res.status).toBe(404);
    expect(res.body.error.message).toMatch(/Route not found/);
  });
});
