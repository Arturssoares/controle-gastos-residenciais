import type { AuthSession } from "./types";

const STORAGE_KEY = "controle-gastos-residenciais.auth";

export function loadStoredSession(): AuthSession | null {
  // Clear older persistent sessions from previous versions of the app.
  window.localStorage.removeItem(STORAGE_KEY);

  const rawValue = window.sessionStorage.getItem(STORAGE_KEY);
  if (!rawValue) {
    return null;
  }

  try {
    const session = JSON.parse(rawValue) as AuthSession;
    if (!session.token || !session.user?.id || !session.expiresAtUtc) {
      return null;
    }

    if (new Date(session.expiresAtUtc).getTime() <= Date.now()) {
      window.sessionStorage.removeItem(STORAGE_KEY);
      return null;
    }

    return session;
  } catch {
    window.sessionStorage.removeItem(STORAGE_KEY);
    return null;
  }
}

export function storeSession(session: AuthSession) {
  window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(session));
}

export function clearStoredSession() {
  window.sessionStorage.removeItem(STORAGE_KEY);
}
