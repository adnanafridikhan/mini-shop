// Reads loadtest/results/<label>-<N>vu.json and prints one table.  Usage: node loadtest/summarize.mjs before
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const label = process.argv[2] || "before";
const dir = join(dirname(fileURLToPath(import.meta.url)), "results");
const files = readdirSync(dir)
  .filter((f) => f.startsWith(`${label}-`) && f.endsWith("vu.json"))
  .map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")))
  .sort((a, b) => a.vus - b.vus);

if (files.length === 0) {
  console.log(`No result files found for "${label}".`);
  process.exit(1);
}
const ms = (x) => (x == null ? "-" : Math.round(x));
const names = ["products_list", "product_detail", "register", "login", "order_create", "orders_list"];

let md = `## Load test: ${label}\n\n`;
md += `| Users | Requests/s | Errors | p95 (ms) | p99 (ms) | max (ms) |\n|---|---|---|---|---|---|\n`;
for (const r of files) {
  md += `| ${r.vus} | ${r.requests.rate.toFixed(1)} | ${(r.failed.rate * 100).toFixed(2)}% | ${ms(r.duration["p(95)"])} | ${ms(r.duration["p(99)"])} | ${ms(r.duration.max)} |\n`;
}
md += `\np95 per action (ms):\n\n| Users | ${names.join(" | ")} |\n|---|${names.map(() => "---").join("|")}|\n`;
for (const r of files) {
  md += `| ${r.vus} | ${names.map((n) => ms(r.endpoints[n] && r.endpoints[n]["p(95)"])).join(" | ")} |\n`;
}
const last = files[files.length - 1];
const worst = names
  .filter((n) => last.endpoints[n])
  .sort((a, b) => last.endpoints[b]["p(95)"] - last.endpoints[a]["p(95)"])[0];
if (worst) md += `\nSlowest action at ${last.vus} users: **${worst}** (p95 ${ms(last.endpoints[worst]["p(95)"])} ms)\n`;

console.log(md);
writeFileSync(join(dir, `${label}-summary.md`), md);
