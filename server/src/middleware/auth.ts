import type { RequestHandler } from "express";
import { prisma } from "../lib/prisma";
import { verifyToken } from "../lib/jwt";
import { HttpError } from "../utils/httpError";

export type AuthUser = { id: number; name: string; email: string; role: "CUSTOMER" | "ADMIN" };

// Lets us write req.user in TypeScript.
declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

// Put this before any route that needs a logged-in user.
// The browser sends:  Authorization: Bearer <token>
export const requireAuth: RequestHandler = async (req, _res, next) => {
  const header = req.headers.authorization ?? "";
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) throw new HttpError(401, "Please log in");

  const userId = verifyToken(token);
  if (userId === null) throw new HttpError(401, "Your session is not valid. Please log in again");

  // Read the user from the database, so deleted users or changed roles are noticed.
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, role: true },
  });
  if (!user) throw new HttpError(401, "Your session is not valid. Please log in again");

  req.user = user;
  next();
};

// Use AFTER requireAuth, for example requireRole("ADMIN").
export function requireRole(role: AuthUser["role"]): RequestHandler {
  return (req, _res, next) => {
    if (req.user?.role !== role) throw new HttpError(403, "You are not allowed to do this");
    next();
  };
}
