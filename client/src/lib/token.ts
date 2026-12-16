// The login token is kept in the browser's localStorage, so the user stays logged in after a refresh.
// Trade-off (good to know): any script running on our page could read it, which is why we never
// put untrusted HTML on the page. Browser storage can fail (private mode), so we wrap it in try/catch.
const KEY = "mini-shop-token";

export function getToken(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function saveToken(token: string): void {
  try {
    localStorage.setItem(KEY, token);
  } catch {
    // ignore: the user is just logged in until the page is closed
  }
}

export function clearToken(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}
