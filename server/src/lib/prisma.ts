import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL is missing. Create server/.env (copy server/.env.example).");
}

// ONE Prisma client for the whole server. It keeps a small pool of database connections.
export const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });
