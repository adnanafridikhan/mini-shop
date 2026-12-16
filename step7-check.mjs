// Self-check for the admin API. Run: node step7-check.mjs  (the server must be running)
import { execSync } from "node:child_process";

const API = process.env.API_URL ?? "http://localhost:3000";
const SERVER_DIR = process.env.SERVER_DIR ?? "server";
const stamp = Date.now();
let failed = 0;

async function call(method, path, { token, body } = {}) {
  const res = await fetch(API + path, {
    method,
    headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch { /* no body */ }
  return { status: res.status, data };
}

function check(name, condition, extra = "") {
  console.log(`${condition ? "PASS" : "FAIL"}  ${name}${extra ? "  " + extra : ""}`);
  if (!condition) failed++;
}

async function makeUser(label, extraBody = {}) {
  const email = `${label}${stamp}@example.com`;
  await call("POST", "/api/auth/register", { body: { name: `${label} Tester`, email, password: "Secret123", ...extraBody } });
  const login = await call("POST", "/api/auth/login", { body: { email, password: "Secret123" } });
  return { email, token: login.data.token };
}

const shipping = { name: "Sara Ahmed", phone: "+971 50 123 4567", address: "Marina Tower 5, Apt 1204", city: "Dubai" };
const placeOrder = (token, productId = 7, quantity = 2) =>
  call("POST", "/api/orders", { token, body: { items: [{ productId, quantity }], shipping } });

// --- people: a customer, someone who tries to register as ADMIN, and a real admin
const customer = await makeUser("cust");
const sneaky = await makeUser("sneaky", { role: "ADMIN" });
const admin = await makeUser("boss");

check("customer cannot open admin summary -> 403", (await call("GET", "/api/admin/summary", { token: customer.token })).status === 403);
check("registering with role ADMIN does not work -> 403", (await call("GET", "/api/admin/summary", { token: sneaky.token })).status === 403);
check("no token -> 401", (await call("GET", "/api/admin/orders")).status === 401);

execSync(`npm run admin:make -- ${admin.email}`, { cwd: SERVER_DIR, stdio: "pipe" });
check("make-admin on an unknown email fails", (() => {
  try { execSync("npm run admin:make -- nobody@nowhere.test", { cwd: SERVER_DIR, stdio: "pipe" }); return false; } catch { return true; }
})());

const before = await call("GET", "/api/admin/summary", { token: admin.token });
check("admin summary works (old token, role read fresh)", before.status === 200 && typeof before.data.revenue === "number", `orders=${before.data?.orders} revenue=${before.data?.revenue}`);

// --- orders by a customer, managed by the admin
const o1 = (await placeOrder(customer.token)).data.order; // 75.90
const o2 = (await placeOrder(customer.token, 2, 1)).data.order; // 418.95
const afterOrders = await call("GET", "/api/admin/summary", { token: admin.token });
check("summary counts new orders", afterOrders.data.orders === before.data.orders + 2 && afterOrders.data.counts.PLACED === before.data.counts.PLACED + 2);
check("summary revenue adds both orders", Math.abs(afterOrders.data.revenue - before.data.revenue - 494.85) < 0.01, `+${(afterOrders.data.revenue - before.data.revenue).toFixed(2)}`);

const all = await call("GET", "/api/admin/orders", { token: admin.token });
const mine = all.data.items.find((o) => o.id === o1.id);
check("admin sees all orders with the customer", all.status === 200 && mine?.customer?.email === customer.email);
check("customer password hash is never sent", !JSON.stringify(all.data).includes("passwordHash"));
const filtered = await call("GET", "/api/admin/orders?status=DELIVERED", { token: admin.token });
check("filter by status", filtered.status === 200 && filtered.data.items.every((o) => o.status === "DELIVERED"));
check("bad status filter -> 400", (await call("GET", "/api/admin/orders?status=NOPE", { token: admin.token })).status === 400);

const patch = (id, status, token = admin.token) => call("PATCH", `/api/admin/orders/${id}/status`, { token, body: { status } });
check("customer cannot change a status -> 403", (await patch(o1.id, "SHIPPED", customer.token)).status === 403);
check("PLACED -> SHIPPED", (await patch(o1.id, "SHIPPED")).data?.item?.status === "SHIPPED");
check("SHIPPED -> PLACED is refused -> 409", (await patch(o1.id, "PLACED")).status === 409);
check("SHIPPED -> CANCELLED is refused -> 409", (await patch(o1.id, "CANCELLED")).status === 409);
check("SHIPPED -> DELIVERED", (await patch(o1.id, "DELIVERED")).data?.item?.status === "DELIVERED");
check("DELIVERED is final -> 409", (await patch(o1.id, "CANCELLED")).status === 409);
check("unknown status -> 400", (await patch(o2.id, "FLYING")).status === 400);
check("unknown order -> 404", (await patch(999999, "SHIPPED")).status === 404);
check("bad order id -> 400", (await patch("abc", "SHIPPED")).status === 400);

const cancelled = await patch(o2.id, "CANCELLED");
check("PLACED -> CANCELLED", cancelled.data?.item?.status === "CANCELLED");
const afterCancel = await call("GET", "/api/admin/summary", { token: admin.token });
check("cancelled order is not counted as revenue", Math.abs(afterCancel.data.revenue - before.data.revenue - 75.9) < 0.01, `+${(afterCancel.data.revenue - before.data.revenue).toFixed(2)}`);

// --- the customer sees the new status on his own order page
const seen = await call("GET", `/api/orders/${o1.id}`, { token: customer.token });
check("customer sees DELIVERED on his order", seen.data?.item?.status === "DELIVERED");

// --- two admin clicks at the same moment: exactly one wins
const o3 = (await placeOrder(customer.token, 10, 1)).data.order;
const race = await Promise.all([patch(o3.id, "SHIPPED"), patch(o3.id, "CANCELLED")]);
const codes = race.map((r) => r.status).sort();
check("two clicks at once: one wins, one gets 409", codes[0] === 200 && codes[1] === 409, codes.join(","));

console.log(failed === 0 ? "\nALL CHECKS PASSED" : `\n${failed} CHECK(S) FAILED`);
process.exit(failed === 0 ? 0 : 1);
