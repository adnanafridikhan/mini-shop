import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { AuthContext, type AuthContextValue } from "./auth-context";
import { ApiError, fetchMe, loginUser, type PublicUser } from "../lib/api-client";
import { clearToken, getToken, saveToken } from "../lib/token";

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null);
  // If a token is saved we must ask the server who it belongs to before we know.
  const [loading, setLoading] = useState(() => getToken() !== null);

  // On page load: is the saved token still valid?
  useEffect(() => {
    if (getToken() === null) return;
    const controller = new AbortController();
    fetchMe(controller.signal)
      .then(({ user }) => setUser(user))
      .catch((err) => {
        if (controller.signal.aborted) return;
        // 401 = token expired or fake: forget it. Other errors (server down): keep it, try again later.
        if (err instanceof ApiError && err.status === 401) clearToken();
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const { token, user } = await loginUser({ email, password });
    saveToken(token);
    setUser(user);
  }, []);

  const logout = useCallback(() => {
    clearToken();
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(() => ({ user, loading, login, logout }), [user, loading, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
