import { defineConfig } from "vitest/config";
import { assertTestDatabase, testDatabaseUrl } from "./tests/test-db";

const databaseUrl = testDatabaseUrl();
assertTestDatabase(databaseUrl);

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    globalSetup: ["tests/global-setup.ts"], // runs once: creates the test database and its tables
    setupFiles: ["tests/setup.ts"], // runs before every test file: safety check
    fileParallelism: false, // all test files share ONE database, so they run one after another
    testTimeout: 20_000,
    env: {
      // These values exist ONLY while the tests run. They override server/.env.
      DATABASE_URL: databaseUrl,
      JWT_SECRET: "test-only-secret-that-is-long-enough-1234567890",
      CLIENT_ORIGIN: "http://localhost:5173",
    },
  },
});
