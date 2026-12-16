// k6 load test for Mini Shop (API only). Runs inside Docker, next to the API container.
//
// What one virtual user ("VU") does, like a real customer:
//   first time : register + login (this is the heavy part: bcrypt hashing)
//   every round: open the product list, open one product page
//   every 4th  : place an order and look at "My orders"
//   then rest 1 second ("thinking time")
import http from "k6/http";
import { check, sleep } from "k6";

const BASE = __ENV.BASE_URL || "http://api:3000";
const VUS = Number(__ENV.VUS || 5);
const LABEL = __ENV.LABEL || "run";
const SMOKE = __ENV.SMOKE === "1"; // 1 user, 1 round: only checks that the script itself works

const NAMES = ["products_list", "product_detail", "register", "login", "order_create", "orders_list"];

const thresholds = {
  http_req_failed: ["rate<0.01"], // fewer than 1% errors
  http_req_duration: ["p(95)<500"], // 95% of requests faster than 500 ms
};
for (const n of NAMES) thresholds[`http_req_duration{name:${n}}`] = ["p(95)<1000"];

export const options = SMOKE
  ? { vus: 1, iterations: 1 }
  : {
      stages: [
        { duration: "10s", target: VUS }, // slowly add users
        { duration: "30s", target: VUS }, // hold
        { duration: "5s", target: 0 }, // slowly remove users
      ],
      thresholds,
      summaryTrendStats: ["avg", "med", "p(90)", "p(95)", "p(99)", "max"],
    };

const JSON_HEADERS = { "Content-Type": "application/json" };
let token = null; // every VU has its own copy

function register() {
  const email = `load-${LABEL}-${__VU}-${Date.now()}@example.com`;
  const body = JSON.stringify({ name: "Load Tester", email, password: "Secret123" });
  const r = http.post(`${BASE}/api/auth/register`, body, { headers: JSON_HEADERS, tags: { name: "register" } });
  check(r, { "register 201": (x) => x.status === 201 });
  const l = http.post(`${BASE}/api/auth/login`, JSON.stringify({ email, password: "Secret123" }), {
    headers: JSON_HEADERS,
    tags: { name: "login" },
  });
  check(l, { "login 200": (x) => x.status === 200 });
  if (l.status === 200) token = l.json("token");
}

export default function () {
  if (!token) register();

  const list = http.get(`${BASE}/api/products`, { tags: { name: "products_list" } });
  check(list, { "products 200": (x) => x.status === 200 });

  const id = 1 + Math.floor(Math.random() * 10);
  const one = http.get(`${BASE}/api/products/${id}`, { tags: { name: "product_detail" } });
  check(one, { "product 200": (x) => x.status === 200 });

  if (token && __ITER % 4 === 3) {
    const order = {
      items: [{ productId: 1 + Math.floor(Math.random() * 10), quantity: 1 + Math.floor(Math.random() * 3) }],
      shipping: { name: "Load Tester", phone: "+971 50 123 4567", address: "Marina Tower 5, Apt 1204", city: "Dubai" },
    };
    const auth = { ...JSON_HEADERS, Authorization: `Bearer ${token}` };
    const o = http.post(`${BASE}/api/orders`, JSON.stringify(order), { headers: auth, tags: { name: "order_create" } });
    check(o, { "order 201": (x) => x.status === 201 });
    const mine = http.get(`${BASE}/api/orders`, { headers: auth, tags: { name: "orders_list" } });
    check(mine, { "orders 200": (x) => x.status === 200 });
  }

  sleep(1);
}

export function handleSummary(data) {
  const v = (name) => (data.metrics[name] ? data.metrics[name].values : null);
  const r1 = (x) => (x == null ? "-" : x.toFixed(0));
  const out = {
    label: LABEL,
    vus: VUS,
    requests: v("http_reqs"),
    failed: v("http_req_failed"),
    iterations: v("iterations"),
    duration: v("http_req_duration"),
    endpoints: {},
  };
  for (const n of NAMES) out.endpoints[n] = v(`http_req_duration{name:${n}}`);

  const d = out.duration;
  let text = `\n=== ${LABEL}: ${VUS} virtual users ===\n`;
  if (d && out.requests && out.failed) {
    text += `requests: ${out.requests.count}  (${out.requests.rate.toFixed(1)}/s)   failed: ${(out.failed.rate * 100).toFixed(2)}%\n`;
    text += `all requests  avg ${r1(d.avg)} ms   p95 ${r1(d["p(95)"])} ms   p99 ${r1(d["p(99)"])} ms   max ${r1(d.max)} ms\n`;
  }
  const res = { stdout: text };
  if (!SMOKE) res[`/loadtest/results/${LABEL}-${VUS}vu.json`] = JSON.stringify(out, null, 2);
  return res;
}
