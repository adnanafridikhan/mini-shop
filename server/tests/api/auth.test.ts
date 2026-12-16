import request from "supertest";
import { beforeAll, describe, expect, it } from "vitest";
import { app, auth, prisma, registerAndLogin, resetDb } from "../helpers";

beforeAll(resetDb);

const good = { name: "Sara Ahmed", email: "sara@example.com", password: "Secret123" };

describe("POST /api/auth/register", () => {
  it("creates a customer and never returns the password or hash", async () => {
    const res = await request(app).post("/api/auth/register").send(good);
    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ name: "Sara Ahmed", email: "sara@example.com", role: "CUSTOMER" });
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash|Secret123|\$2[aby]\$/);
  });

  it("stores a bcrypt hash, not the password", async () => {
    const row = await prisma.user.findUniqueOrThrow({ where: { email: "sara@example.com" } });
    expect(row.passwordHash).toMatch(/^\$2[aby]\$/);
    expect(row.passwordHash).not.toContain("Secret123");
  });

  it("refuses the same email again, even in different letters (409)", async () => {
    const res = await request(app).post("/api/auth/register").send({ ...good, email: "  SARA@Example.com " });
    expect(res.status).toBe(409);
    expect(res.body.error.message).toMatch(/already exists/i);
  });

  it("ignores a role sent by the caller", async () => {
    const res = await request(app).post("/api/auth/register").send({ ...good, email: "sneaky@example.com", role: "ADMIN" });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe("CUSTOMER");
  });

  it("answers 400 with a message per field", async () => {
    const res = await request(app).post("/api/auth/register").send({ name: "A", email: "nope", password: "abc" });
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.error.details).sort()).toEqual(["email", "name", "password"]);
  });

  it("answers 400 for a body that is not valid JSON", async () => {
    const res = await request(app).post("/api/auth/register").set("Content-Type", "application/json").send('{"name":');
    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe("Invalid JSON in request body");
  });

  it("refuses very large bodies", async () => {
    const res = await request(app).post("/api/auth/register").send({ ...good, name: "x".repeat(20_000) });
    expect(res.status).toBe(413);
  });
});

describe("POST /api/auth/login", () => {
  it("gives a token and the public user for the right password", async () => {
    const res = await request(app).post("/api/auth/login").send({ email: "SARA@example.com", password: "Secret123" });
    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toEqual({ id: expect.any(Number), name: "Sara Ahmed", email: "sara@example.com", role: "CUSTOMER" });
  });

  it("wrong password and unknown email look exactly the same (401)", async () => {
    const wrong = await request(app).post("/api/auth/login").send({ email: "sara@example.com", password: "Wrong1234" });
    const unknown = await request(app).post("/api/auth/login").send({ email: "nobody@example.com", password: "Wrong1234" });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(unknown.body).toEqual(wrong.body);
  });

  it("answers 400 when fields are missing", async () => {
    const res = await request(app).post("/api/auth/login").send({});
    expect(res.status).toBe(400);
  });
});

describe("GET /api/auth/me", () => {
  it("returns the logged-in user", async () => {
    const { token, email } = await registerAndLogin();
    const res = await request(app).get("/api/auth/me").set(auth(token));
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(email);
  });

  it("401 without a token, with a fake token, and with the wrong scheme", async () => {
    const { token } = await registerAndLogin();
    expect((await request(app).get("/api/auth/me")).status).toBe(401);
    expect((await request(app).get("/api/auth/me").set(auth("abc.def.ghi"))).status).toBe(401);
    expect((await request(app).get("/api/auth/me").set("Authorization", `Token ${token}`)).status).toBe(401);
  });

  it("401 when the user was deleted after the token was made", async () => {
    const { token, id } = await registerAndLogin();
    await prisma.user.delete({ where: { id } });
    expect((await request(app).get("/api/auth/me").set(auth(token))).status).toBe(401);
  });

  it("a role change takes effect at once, without a new login", async () => {
    const { token, email } = await registerAndLogin();
    await prisma.user.update({ where: { email }, data: { role: "ADMIN" } });
    const res = await request(app).get("/api/auth/me").set(auth(token));
    expect(res.body.user.role).toBe("ADMIN");
  });
});
