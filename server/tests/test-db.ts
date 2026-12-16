import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { parse } from "dotenv";

// The tests use their OWN database ("minishop_test"), never your real one ("minishop").
// Source of the address, in this order:
//   1. TEST_DATABASE_URL (if you set it)
//   2. DATABASE_URL from server/.env, with the database name changed to minishop_test
export function testDatabaseUrl(): string {
  if (process.env.TEST_DATABASE_URL) return process.env.TEST_DATABASE_URL;

  const envFile = resolve(process.cwd(), ".env");
  const fromFile = existsSync(envFile) ? parse(readFileSync(envFile)).DATABASE_URL : undefined;
  const base = process.env.DATABASE_URL ?? fromFile;
  if (!base) throw new Error("Cannot find DATABASE_URL. Create server/.env first (see server/.env.example).");

  const url = new URL(base);
  url.pathname = "/minishop_test";
  return url.toString();
}

export function databaseName(connectionString: string): string {
  return decodeURIComponent(new URL(connectionString).pathname.replace(/^\//, ""));
}

// Safety lock: refuse to touch any database that is not clearly a TEST database.
export function assertTestDatabase(connectionString: string | undefined): asserts connectionString is string {
  if (!connectionString) throw new Error("DATABASE_URL is not set for the tests");
  const name = databaseName(connectionString);
  if (!name.endsWith("_test")) {
    throw new Error(`Refusing to run tests on database "${name}". A test database name must end with "_test".`);
  }
}
