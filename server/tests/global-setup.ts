import "dotenv/config";
import { execSync } from "node:child_process";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { assertTestDatabase, databaseName, testDatabaseUrl } from "./test-db";

// Runs ONCE before all tests.
export default async function setup() {
  const url = testDatabaseUrl();
  assertTestDatabase(url);
  const name = databaseName(url);

  // 1) Create the empty test database if it does not exist yet.
  //    We connect to the built-in "postgres" database to be able to say CREATE DATABASE.
  const adminUrl = new URL(url);
  adminUrl.pathname = "/postgres";
  const admin = new PrismaClient({ adapter: new PrismaPg({ connectionString: adminUrl.toString() }) });
  try {
    const found = await admin.$queryRaw<{ n: number }[]>`SELECT 1 AS n FROM pg_database WHERE datname = ${name}`;
    if (found.length === 0) {
      await admin.$executeRawUnsafe(`CREATE DATABASE "${name}"`); // name is checked above, it ends with _test
      console.log(`[tests] created database ${name}`);
    }
  } finally {
    await admin.$disconnect();
  }

  // 2) Create / update the tables with our real migrations (same files as the real database uses).
  if (process.env.SKIP_MIGRATE !== "1") {
    execSync("npx prisma migrate deploy", {
      stdio: "pipe",
      env: { ...process.env, DATABASE_URL: url },
    });
  }
}
