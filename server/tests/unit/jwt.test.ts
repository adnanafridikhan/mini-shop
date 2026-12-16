import jwt from "jsonwebtoken";
import { describe, expect, it } from "vitest";
import { signToken, verifyToken } from "../../src/lib/jwt";

const SECRET = process.env.JWT_SECRET!;

describe("login tokens", () => {
  it("a token we sign is accepted and gives back the user id", () => {
    expect(verifyToken(signToken(42))).toBe(42);
  });

  it("only the user id is inside the token (no email, no role)", () => {
    const payload = jwt.decode(signToken(7)) as Record<string, unknown>;
    expect(Object.keys(payload).sort()).toEqual(["exp", "iat", "sub"]);
  });

  it("rejects a token that was changed", () => {
    const token = signToken(1);
    expect(verifyToken(token.slice(0, -2) + "xx")).toBeNull();
  });

  it("rejects a token signed with another secret", () => {
    const forged = jwt.sign({ sub: "1" }, "some-other-secret-that-is-long-enough-123456");
    expect(verifyToken(forged)).toBeNull();
  });

  it("rejects an expired token", () => {
    const expired = jwt.sign({ sub: "1" }, SECRET, { expiresIn: -10 });
    expect(verifyToken(expired)).toBeNull();
  });

  it('rejects a token with algorithm "none" (a classic attack)', () => {
    const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString("base64url");
    expect(verifyToken(`${b64({ alg: "none", typ: "JWT" })}.${b64({ sub: "1" })}.`)).toBeNull();
  });

  it("rejects a token signed with a different algorithm (HS512)", () => {
    expect(verifyToken(jwt.sign({ sub: "1" }, SECRET, { algorithm: "HS512" }))).toBeNull();
  });

  it("rejects tokens whose subject is not a positive whole number", () => {
    for (const sub of ["abc", "0", "-5", "1.5", ""]) {
      expect(verifyToken(jwt.sign({ sub }, SECRET))).toBeNull();
    }
    expect(verifyToken(jwt.sign({ nothing: true }, SECRET))).toBeNull();
  });

  it("rejects garbage", () => {
    for (const bad of ["", "abc", "a.b.c", "Bearer x"]) expect(verifyToken(bad)).toBeNull();
  });
});
