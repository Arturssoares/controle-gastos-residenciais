import { useState } from "react";
import { clearStoredSession, loadStoredSession, storeSession } from "./auth";
import { configureApi } from "./api";
import { AuthScreen } from "./components/AuthScreen";
import { Dashboard } from "./components/Dashboard";
import type { AuthSession } from "./types";

type Toast = {
  id: number;
  message: string;
  tone: "success" | "error" | "info";
};

function App() {
  const [session, setSession] = useState<AuthSession | null>(() => loadStoredSession());
  const [toasts, setToasts] = useState<Toast[]>([]);

  function pushToast(message: string, tone: Toast["tone"]) {
    const toast = { id: Date.now() + Math.random(), message, tone };
    setToasts((current) => [...current, toast]);
    window.setTimeout(() => {
      setToasts((current) => current.filter((item) => item.id !== toast.id));
    }, 3500);
  }

  function removeToast(id: number) {
    setToasts((current) => current.filter((item) => item.id !== id));
  }

  configureApi({
    getToken: () => session?.token ?? null,
    onUnauthorized: () => {
      clearStoredSession();
      setSession(null);
      pushToast("Sua sessao expirou. Entre novamente para continuar.", "info");
    }
  });

  function handleAuthenticated(nextSession: AuthSession, nextNotice: string) {
    storeSession(nextSession);
    setSession(nextSession);
    pushToast(nextNotice, "success");
  }

  function handleLogout() {
    clearStoredSession();
    setSession(null);
    pushToast("Voce saiu da sua conta.", "info");
  }

  if (!session) {
    return (
      <>
        <ToastViewport toasts={toasts} onDismiss={removeToast} />
        <AuthScreen onAuthenticated={handleAuthenticated} onNotify={pushToast} />
      </>
    );
  }

  return (
    <>
      <ToastViewport toasts={toasts} onDismiss={removeToast} />
      <Dashboard session={session} onLogout={handleLogout} onNotify={pushToast} />
    </>
  );
}

type ToastViewportProps = {
  toasts: Toast[];
  onDismiss: (id: number) => void;
};

function ToastViewport({ toasts, onDismiss }: ToastViewportProps) {
  return (
    <div className="toast-viewport" aria-live="polite" aria-atomic="true">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast ${toast.tone}`}>
          <span>{toast.message}</span>
          <button type="button" className="ghost" onClick={() => onDismiss(toast.id)}>
            Fechar
          </button>
        </div>
      ))}
    </div>
  );
}

export default App;
