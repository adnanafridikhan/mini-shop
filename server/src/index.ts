import app from "./app";
import { prisma } from "./lib/prisma";

const PORT = Number(process.env.PORT) || 3000;

const server = app.listen(PORT, () => {
  console.log(`API running on http://localhost:${PORT}`);
});

// When you press Ctrl+C, close the web server and the database connections nicely.
function shutdown() {
  server.close(() => {
    void prisma.$disconnect().finally(() => process.exit(0));
  });
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
