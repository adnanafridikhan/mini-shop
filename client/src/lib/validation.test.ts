import { describe, expect, it } from "vitest";
import {
  validateAddress,
  validateCity,
  validateEmail,
  validateName,
  validatePassword,
  validatePhone,
} from "./validation";

// Every validator returns "" when the value is fine, or a message when it is not.
describe("validateEmail", () => {
  it("accepts normal emails (and ignores spaces around them)", () => {
    expect(validateEmail("sara@example.com")).toBe("");
    expect(validateEmail("  sara@example.com  ")).toBe("");
  });
  it("refuses empty and wrong emails", () => {
    expect(validateEmail("")).not.toBe("");
    expect(validateEmail("   ")).not.toBe("");
    for (const bad of ["sara", "sara@", "@example.com", "sara@example", "sa ra@example.com"]) {
      expect(validateEmail(bad)).toBe("Enter a valid email");
    }
    expect(validateEmail("a".repeat(200) + "@x.com")).toBe("Enter a valid email");
  });
});

describe("validatePassword", () => {
  it("accepts a good password", () => expect(validatePassword("Secret123")).toBe(""));
  it("refuses short, letter-less and number-less passwords", () => {
    expect(validatePassword("")).toBe("Enter a password");
    expect(validatePassword("Ab1")).toBe("Use at least 8 characters");
    expect(validatePassword("12345678")).toBe("Add at least one letter");
    expect(validatePassword("OnlyLetters")).toBe("Add at least one number");
  });
  it("counts bytes like the server: 72 ok, 73 too long, emoji count as 4", () => {
    expect(validatePassword("a1" + "x".repeat(70))).toBe("");
    expect(validatePassword("a1" + "x".repeat(71))).toBe("Use at most 72 characters");
    expect(validatePassword("a1" + "😀".repeat(18))).toBe("Use at most 72 characters");
  });
});

describe("validateName / validateCity / validateAddress", () => {
  it("name needs 2 to 80 characters", () => {
    expect(validateName("A")).not.toBe("");
    expect(validateName(" A ")).not.toBe("");
    expect(validateName("Al")).toBe("");
    expect(validateName("x".repeat(81))).toBe("Name is too long");
  });
  it("city needs 2 to 60 characters", () => {
    expect(validateCity("D")).not.toBe("");
    expect(validateCity("Dubai")).toBe("");
    expect(validateCity("x".repeat(61))).toBe("City name is too long");
  });
  it("address needs 5 to 200 characters", () => {
    expect(validateAddress("Home")).not.toBe("");
    expect(validateAddress("Marina Tower 5")).toBe("");
    expect(validateAddress("x".repeat(201))).toBe("Address is too long");
  });
});

describe("validatePhone", () => {
  it("accepts common phone formats", () => {
    for (const ok of ["+971 50 123 4567", "0501234567", "(04) 555-1234"]) expect(validatePhone(ok)).toBe("");
  });
  it("refuses letters, too short and too long", () => {
    for (const bad of ["abc", "12345", "050-ABC-1234", "1".repeat(21), ""]) {
      expect(validatePhone(bad)).toBe("Enter a valid phone number");
    }
  });
});
