// Tests the Docker copy of the shop: website on 8080, API on 3001.
const API = "http://localhost:3001";
const WEB = "http://localhost:8080";
let failed = 0;
const ok = (name, cond, extra = "") => {
  console.log(`${cond ? "PASS" : "FAIL"}  ${name}${extra ? "  (" + extra + ")" : ""}`);
  if (!cond) failed++;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// wait up to 60 s for the API
let up = false;
for (let i = 0; i < 30 && !up; i++) {
  try { up = (await fetch(`${API}/api/health`)).ok; } catch { /* not ready */ }
  if (!up) await sleep(2000);
}
ok("API answers /api/health", up);
if (!up) process.exit(1);

const j = async (url, opts) => { const r = await fetch(url, opts); let b = null; try { b = await r.json(); } catch { /* not json */ } return { r, b }; };

let x = await j(`${API}/api/health/db`);
ok("API is connected to the database", x.b?.database === "connected");

x = await j(`${API}/api/products`);
ok("10 products are in the database (seed worked)", x.b?.total === 10, `total=${x.b?.total}`);

// website
let w = await fetch(WEB);
let html = await w.text();
ok("website home page answers 200", w.status === 200 && html.includes('id="root"'));
w = await fetch(`${WEB}/cart`);
ok("deep link /cart still gives the website (not 404)", w.status === 200 && (await w.text()).includes('id="root"'));
const asset = html.match(/\/assets\/[^"']+\.js/)?.[0];
w = asset ? await fetch(WEB + asset) : null;
ok("JavaScript file loads with long cache", !!w && w.status === 200 && /immutable/.test(w.headers.get("cache-control") ?? ""));
for (const path of ["/", "/cart", asset]) {
  const h = (await fetch(WEB + path)).headers;
  ok(`security headers are set on ${path}`, h.get("x-content-type-options") === "nosniff" && h.get("x-frame-options") === "DENY" && !!h.get("referrer-policy"));
}
const js = w ? await w.text() : "";
ok("website was built with the Docker API address", js.includes("localhost:3001"));

// CORS: only our website may call the API from a browser
let c = await fetch(`${API}/api/products`, { headers: { Origin: WEB } });
ok("API allows the website origin (CORS)", c.headers.get("access-control-allow-origin") === WEB);
c = await fetch(`${API}/api/products`, { headers: { Origin: "http://evil.example" } });
ok("API does NOT allow other origins", c.headers.get("access-control-allow-origin") !== "http://evil.example");

// full shopping flow inside Docker
const email = `docker${Date.now()}@example.com`;
x = await j(`${API}/api/auth/register`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: "Docker Tester", email, password: "Secret123" }) });
ok("register works", x.r.status === 201);
x = await j(`${API}/api/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password: "Secret123" }) });
ok("login works", x.r.status === 200 && !!x.b?.token);
const token = x.b?.token;
x = await j(`${API}/api/orders`, {
  method: "POST",
  headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
  body: JSON.stringify({ items: [{ productId: 7, quantity: 2 }], shipping: { name: "Docker Tester", phone: "+971 50 123 4567", address: "Marina Tower 5", city: "Dubai" } }),
});
ok("order works, total is 75.90 (2 x 29 + 15 shipping + 2.90 VAT)", x.r.status === 201 && x.b?.order?.total === 75.9, `total=${x.b?.order?.total}`);
x = await j(`${API}/api/admin/summary`, { headers: { Authorization: `Bearer ${token}` } });
ok("a normal customer is blocked from admin (403)", x.r.status === 403);

console.log(failed === 0 ? "\nALL DOCKER CHECKS PASSED" : `\n${failed} CHECK(S) FAILED`);
process.exit(failed === 0 ? 0 : 1);
