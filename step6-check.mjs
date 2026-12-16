// Quick self-check for the orders API. Run: node step6-check.mjs  (the server must be running)
const API = process.env.API_URL ?? "http://localhost:3000";
const stamp = Date.now();
let failed = 0;

async function call(method, path, { token, body } = {}) {
  const res = await fetch(API + path, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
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

async function makeUser(label) {
  const email = `${label}${stamp}@example.com`;
  await call("POST", "/api/auth/register", { body: { name: `${label} Tester`, email, password: "Secret123" } });
  const login = await call("POST", "/api/auth/login", { body: { email, password: "Secret123" } });
  return login.data.token;
}

const shipping = { name: "Sara Ahmed", phone: "+971 50 123 4567", address: "Marina Tower 5, Apt 1204", city: "Dubai" };

const a = await makeUser("alice");
const b = await makeUser("bob");

// 2 x Ceramic Coffee Mug (AED 29) = 58 + 15 shipping + 2.90 VAT = 75.90
const o1 = await call("POST", "/api/orders", { token: a, body: { items: [{ productId: 7, quantity: 2 }], shipping } });
check("place order (2 mugs)", o1.status === 201 && o1.data.order.total === 75.9, `total=${o1.data?.order?.total}`);
check("shipping fee 15 under AED 200", o1.data?.order?.shippingFee === 15);
check("status starts as PLACED", o1.data?.order?.status === "PLACED");

// Cheating: the browser sends its own prices. The server must ignore them.
const o2 = await call("POST", "/api/orders", {
  token: a,
  body: { items: [{ productId: 2, quantity: 1, price: 1, unitPrice: 1 }], total: 1, shipping },
});
check("browser-sent price is ignored", o2.status === 201 && o2.data.order.total === 418.95, `total=${o2.data?.order?.total}`);

check("no token -> 401", (await call("POST", "/api/orders", { body: { items: [{ productId: 7, quantity: 1 }], shipping } })).status === 401);
check("quantity 0 -> 400", (await call("POST", "/api/orders", { token: a, body: { items: [{ productId: 7, quantity: 0 }], shipping } })).status === 400);
check("quantity 21 -> 400", (await call("POST", "/api/orders", { token: a, body: { items: [{ productId: 7, quantity: 21 }], shipping } })).status === 400);
check("empty cart -> 400", (await call("POST", "/api/orders", { token: a, body: { items: [], shipping } })).status === 400);
check("unknown product -> 400", (await call("POST", "/api/orders", { token: a, body: { items: [{ productId: 999999, quantity: 1 }], shipping } })).status === 400);
check("bad phone -> 400", (await call("POST", "/api/orders", { token: a, body: { items: [{ productId: 7, quantity: 1 }], shipping: { ...shipping, phone: "abc" } } })).status === 400);

const listA = await call("GET", "/api/orders", { token: a });
check("my orders: 2 orders, newest first", listA.status === 200 && listA.data.total === 2 && listA.data.items[0].id === o2.data.order.id);
const listB = await call("GET", "/api/orders", { token: b });
check("other user sees none of them", listB.status === 200 && listB.data.total === 0);

const one = await call("GET", `/api/orders/${o1.data.order.id}`, { token: a });
check("open my order", one.status === 200 && one.data.item.items[0].name === "Ceramic Coffee Mug");
check("someone else's order -> 404", (await call("GET", `/api/orders/${o1.data.order.id}`, { token: b })).status === 404);
check("bad order id -> 400", (await call("GET", "/api/orders/abc", { token: a })).status === 400);
check("orders list without token -> 401", (await call("GET", "/api/orders")).status === 401);

console.log(failed === 0 ? "\nALL CHECKS PASSED" : `\n${failed} CHECK(S) FAILED`);
process.exit(failed === 0 ? 0 : 1);
