import { createContext, useContext } from "react";
import type { PublicUser } from "../lib/api-client";

export type AuthContextValue = {
  user: PublicUser | null;
  loading: boolean; // true while we check a saved token with the server
  login: (email: string, password: string) => Promise<void>; // throws ApiError on a wrong password
  logout: () => void;
};

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside <AuthProvider>");
  return value;
}
