import { FormEvent, useState } from "react";
import { api } from "../api";
import type { AuthSession } from "../types";

type AuthScreenProps = {
  onAuthenticated: (session: AuthSession, notice: string) => void;
  onNotify: (message: string, tone: "success" | "error" | "info") => void;
};

export function AuthScreen({ onAuthenticated, onNotify }: AuthScreenProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [userName, setUserName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (mode === "register" && password !== confirmPassword) {
      setError("A confirmacao da senha precisa ser igual.");
      onNotify("A confirmacao da senha precisa ser igual.", "error");
      return;
    }

    setLoading(true);

    try {
      const payload = { userName, password };
      const session = mode === "login" ? await api.login(payload) : await api.register(payload);
      onAuthenticated(
        session,
        mode === "login" ? "Login realizado com sucesso." : "Conta criada com sucesso. Bem-vindo ao painel."
      );
    } catch (submitError) {
      const message = submitError instanceof Error ? submitError.message : "Falha ao autenticar.";
      setError(message);
      onNotify(message, "error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-hero">
        <div className="auth-badge">Budget OS</div>
        <p className="eyebrow">Controle de gastos residenciais</p>
        <h1>Seu centro financeiro domestico, com acesso protegido e dados separados por conta.</h1>
        <p className="hero-copy">
          Organize despesas e receitas da casa com clareza, acompanhe saldos por pessoa e mantenha a rotina financeira
          mais simples no dia a dia.
        </p>

        <div className="auth-feature-grid">
          <article className="feature-tile">
            <span>Visibilidade</span>
            <strong>Entenda para onde o dinheiro esta indo</strong>
            <p>Veja rapidamente pessoas, categorias e saldo consolidado em um unico painel.</p>
          </article>
          <article className="feature-tile">
            <span>Controle</span>
            <strong>Registre a rotina financeira sem complicacao</strong>
            <p>Cadastre pessoas, categorize movimentacoes e acompanhe os lancamentos da casa.</p>
          </article>
          <article className="feature-tile">
            <span>Confianca</span>
            <strong>Menos erro no uso diario</strong>
            <p>A interface ajuda a evitar combinacoes invalidas antes mesmo do envio.</p>
          </article>
        </div>
      </section>

      <section className="auth-card">
        <div className="auth-card-header">
          <div>
            <p className="section-kicker">Acesso</p>
            <h2>{mode === "login" ? "Entrar no painel" : "Criar conta"}</h2>
          </div>
          <div className="auth-tabs">
            <button type="button" className={mode === "login" ? "active" : "secondary"} onClick={() => setMode("login")}>
              Entrar
            </button>
            <button
              type="button"
              className={mode === "register" ? "active" : "secondary"}
              onClick={() => setMode("register")}
            >
              Criar conta
            </button>
          </div>
        </div>

        <form className="stack" onSubmit={handleSubmit}>
          <label>
            Usuario
            <input value={userName} onChange={(event) => setUserName(event.target.value)} minLength={3} maxLength={50} required />
          </label>

          <label>
            Senha
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              minLength={8}
              required
            />
          </label>

          {mode === "register" ? (
            <label>
              Confirmar senha
              <input
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                minLength={8}
                required
              />
            </label>
          ) : null}

          {error ? <div className="inline-feedback error-text">{error}</div> : null}

          <button type="submit" disabled={loading}>
            {loading ? "Processando..." : mode === "login" ? "Entrar no painel" : "Criar conta e entrar"}
          </button>
        </form>

        <div className="auth-footer-note">
          <span>Uso cotidiano</span>
          <p>Ideal para uma rotina financeira residencial simples, com leitura rapida e operacao direta.</p>
        </div>
      </section>
    </main>
  );
}
