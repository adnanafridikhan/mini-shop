import type { Request, Response } from "express";
import bcrypt from "bcrypt";
import { Prisma } from "../generated/prisma/client";
import { prisma } from "../lib/prisma";
import { loginSchema, registerSchema } from "../schemas/auth";
import { signToken } from "../lib/jwt";
import { HttpError } from "../utils/httpError";

// Higher = slower to crack, but also slower for us. 12 is a good everyday value.
// (The automatic tests use 4 so they run fast. Real use always gets 12.)
const BCRYPT_ROUNDS = process.env.NODE_ENV === "test" ? 4 : 12;

// POST /api/auth/register   body: { name, email, password }
export async function register(req: Request, res: Response) {
  const { name, email, password } = registerSchema.parse(req.body);

  // Scramble the password. Each hash has its own random "salt" inside, so two users
  // with the same password still get different hashes.
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  try {
    const user = await prisma.user.create({
      data: { name, email, passwordHash },
      // select = the ONLY fields we send back. The hash is never in this list.
      select: { id: true, name: true, email: true, role: true },
    });
    res.status(201).json({ user });
  } catch (err) {
    // P2002 = "unique constraint failed", here: this email already exists.
    // We let the database decide, so two people registering at the same moment cannot both win.
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      throw new HttpError(409, "An account with this email already exists");
    }
    throw err;
  }
}

// A real-looking hash that matches no password. When the email does not exist we still
// compare against it, so "no such user" takes as long as "wrong password".
// Otherwise an attacker could measure the time and find out which emails have accounts.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password-1", BCRYPT_ROUNDS);

// POST /api/auth/login   body: { email, password }
export async function login(req: Request, res: Response) {
  const { email, password } = loginSchema.parse(req.body);

  const found = await prisma.user.findUnique({ where: { email } });
  const passwordOk = await bcrypt.compare(password, found?.passwordHash ?? DUMMY_HASH);

  // Same message for "wrong email" and "wrong password", so nobody can probe which emails exist.
  if (!found || !passwordOk) throw new HttpError(401, "Invalid email or password");

  res.json({
    token: signToken(found.id),
    user: { id: found.id, name: found.name, email: found.email, role: found.role },
  });
}

// GET /api/auth/me   header: Authorization: Bearer <token>
export function me(req: Request, res: Response) {
  res.json({ user: req.user }); // requireAuth already loaded and checked the user
}
