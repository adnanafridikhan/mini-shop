import { afterAll } from "vitest";
import { assertTestDatabase } from "./test-db";
import { prisma } from "../src/lib/prisma";

// Second safety lock, inside every test file: never run against a non-test database.
assertTestDatabase(process.env.DATABASE_URL);

afterAll(async () => {
  await prisma.$disconnect();
});
