// Simple form checks. The server will repeat these checks in Phase 3 and Phase 5,
// because browser checks help the user but can never be trusted for security.

export function validateEmail(email: string): string {
  const value = email.trim();
  if (!value) return "Enter your email";
  if (value.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "Enter a valid email";
  return "";
}

export function validatePassword(password: string): string {
  if (!password) return "Enter a password";
  if (password.length < 8) return "Use at least 8 characters";
  if (new TextEncoder().encode(password).length > 72) return "Use at most 72 characters";
  if (!/[A-Za-z]/.test(password)) return "Add at least one letter";
  if (!/[0-9]/.test(password)) return "Add at least one number";
  return "";
}

export function validateName(name: string): string {
  const value = name.trim();
  if (value.length < 2) return "Enter your name (at least 2 letters)";
  if (value.length > 80) return "Name is too long";
  return "";
}

export function validatePhone(phone: string): string {
  if (!/^[0-9+()\-\s]{7,20}$/.test(phone.trim())) return "Enter a valid phone number";
  return "";
}

export function validateAddress(address: string): string {
  const value = address.trim();
  if (value.length < 5) return "Enter your full address";
  if (value.length > 200) return "Address is too long";
  return "";
}

export function validateCity(city: string): string {
  const value = city.trim();
  if (value.length < 2) return "Enter your city";
  if (value.length > 60) return "City name is too long";
  return "";
}
