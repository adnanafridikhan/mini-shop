import request from "supertest";
import app from "../src/app";
import { prisma } from "../src/lib/prisma";

export { app, prisma };

// Empty every table. Only ever runs on the test database (see tests/setup.ts).
export async function resetDb() {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "OrderItem", "Order", "User", "Product", "Category" RESTART IDENTITY CASCADE',
  );
}

// A few products with known prices, so the expected totals are easy to calculate by hand.
export async function seedProducts() {
  const cat = await prisma.category.create({ data: { name: "Test" } });
  const make = (name: string, price: number) =>
    prisma.product.create({ data: { name, description: `${name} for tests`, price, categoryId: cat.id } });
  const [mug, headphones, exact200, cheap, odd] = await Promise.all([
    make("Mug", 29), // AED 29.00
    make("Headphones", 249), // AED 249.00
    make("Exactly 200", 200), // right on the free-shipping line
    make("Cheap", 0.1), // tiny price, to test rounding
    make("Odd price", 19.99), // price with fils
  ]);
  return { cat, mug, headphones, exact200, cheap, odd };
}

let counter = 0;
export async function registerAndLogin(overrides: { name?: string; email?: string; password?: string } = {}) {
  counter += 1;
  const email = overrides.email ?? `user${counter}-${Date.now()}@example.com`;
  const password = overrides.password ?? "Secret123";
  const name = overrides.name ?? `User ${counter}`;
  const reg = await request(app).post("/api/auth/register").send({ name, email, password });
  if (reg.status !== 201) throw new Error(`register failed: ${reg.status} ${JSON.stringify(reg.body)}`);
  const login = await request(app).post("/api/auth/login").send({ email, password });
  return { token: login.body.token as string, email, password, id: reg.body.user.id as number };
}

export async function makeAdmin(email: string) {
  await prisma.user.update({ where: { email }, data: { role: "ADMIN" } });
}

export const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

export const shipping = { name: "Sara Ahmed", phone: "+971 50 123 4567", address: "Marina Tower 5, Apt 1204", city: "Dubai" };

export function placeOrder(token: string, items: { productId: number; quantity: number }[], extra: object = {}) {
  return request(app).post("/api/orders").set(auth(token)).send({ items, shipping, ...extra });
}
