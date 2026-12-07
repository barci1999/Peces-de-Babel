import { API_URL } from "../../../config/env";
import "./LoginPage.css";

interface LoginPageProps {
  statusMessage?: string;
}

export function LoginPage({ statusMessage }: LoginPageProps) {
  return (
    <main className="molespov-login-shell">
      <section className="molespov-login-card" aria-labelledby="molespov-login-title">
        <div className="molespov-login-badge-wrap">
          <img
            src="/molespov-mole.png"
            alt="Mascota topo detective de molespov"
            className="molespov-login-logo"
          />
        </div>

        <span className="molespov-login-kicker">AGENCIA DE PISTAS · 42</span>
        <h1 id="molespov-login-title" className="molespov-login-title">
          molespov
        </h1>
        <p className="molespov-login-subtitle">
          Inicia sesión con tu cuenta de 42 para rastrear los expedientes de los piscineros.
        </p>

        <a
          href={`${API_URL}/auth/42/login`}
          className="molespov-login-cta"
        >
          Iniciar sesión con 42
        </a>

      </section>
    </main>
  );
}