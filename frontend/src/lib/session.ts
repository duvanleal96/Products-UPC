// Único punto de acceso a localStorage (decisión S10). SSR-safe.
const TOKEN_KEY = 'accessToken';

const isBrowser = (): boolean => typeof window !== 'undefined';

export const session = {
  getToken(): string | null {
    if (!isBrowser()) return null;
    return window.localStorage.getItem(TOKEN_KEY);
  },
  setToken(token: string): void {
    if (!isBrowser()) return;
    window.localStorage.setItem(TOKEN_KEY, token);
  },
  clear(): void {
    if (!isBrowser()) return;
    window.localStorage.removeItem(TOKEN_KEY);
  },
};
