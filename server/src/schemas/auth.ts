import { z } from "zod";

// bcrypt only reads the first 72 BYTES of a password. We refuse longer ones,
// so nobody thinks a very long password is protected beyond that point.
const password = z
  .string()
  .min(8, "Use at least 8 characters")
  .refine((v) => Buffer.byteLength(v, "utf8") <= 72, "Use at most 72 characters")
  .refine((v) => /[A-Za-z]/.test(v), "Add at least one letter")
  .refine((v) => /[0-9]/.test(v), "Add at least one number");

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Enter your name (at least 2 letters)").max(80, "Name is too long"),
  // toLowerCase makes "Ali@Mail.com" and "ali@mail.com" the same account
  email: z.string().trim().toLowerCase().max(200, "Email is too long").pipe(z.email("Enter a valid email")),
  password,
});

// For login we only check the shape. We do NOT apply the "8 characters + number" rules here,
// because the real check is comparing with the stored hash.
export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().max(200).pipe(z.email("Enter a valid email")),
  password: z.string().min(1, "Enter your password").max(200),
});
