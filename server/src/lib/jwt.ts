import jwt from "jsonwebtoken";

// The secret key lives ONLY in server/.env (never in Git).
// Whoever knows it can create tokens, so it must be long and random.
function getSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET is missing or too short. Add a random value of 32+ characters to server/.env");
  }
  return secret;
}

// Fail at start-up, not on the first login.
getSecret();

const EXPIRES_IN = "7d"; // after 7 days the user must log in again

// The token holds only the user id. Name, email and role are read fresh
// from the database on every request, so a changed role takes effect at once.
export function signToken(userId: number): string {
  return jwt.sign({ sub: String(userId) }, getSecret(), { algorithm: "HS256", expiresIn: EXPIRES_IN });
}

// Returns the user id, or null if the token is fake, changed or expired.
export function verifyToken(token: string): number | null {
  try {
    const payload = jwt.verify(token, getSecret(), { algorithms: ["HS256"] });
    if (typeof payload === "string" || typeof payload.sub !== "string") return null;
    const id = Number(payload.sub);
    return Number.isInteger(id) && id > 0 ? id : null;
  } catch {
    return null;
  }
}
