import express from "express";
import cors from "cors";
import adminRouter from "./routes/admin";
import authRouter from "./routes/auth";
import categoriesRouter from "./routes/categories";
import ordersRouter from "./routes/orders";
import productsRouter from "./routes/products";
import { prisma } from "./lib/prisma";
import { errorHandler, notFound } from "./middleware/errorHandler";

const app = express();

app.disable("x-powered-by"); // do not tell strangers which software we run
app.use(cors({ origin: process.env.CLIENT_ORIGIN ?? "http://localhost:5173" }));
app.use(express.json({ limit: "10kb" })); // refuse huge request bodies

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", time: new Date().toISOString() });
});
app.get("/api/hello", (_req, res) => {
  res.json({ message: "Hello from the Mini Shop API" });
});

// Is the database reachable? Handy when something does not work.
app.get("/api/health/db", async (_req, res) => {
  await prisma.$queryRaw`SELECT 1`;
  res.json({ status: "ok", database: "connected" });
});

app.use("/api/auth", authRouter);
app.use("/api/products", productsRouter);
app.use("/api/categories", categoriesRouter);
app.use("/api/orders", ordersRouter);
app.use("/api/admin", adminRouter);

// These two must stay LAST
app.use(notFound);
app.use(errorHandler);

export default app;
