import { API_URL } from "../../../config/env";

interface LoginPageProps {
  statusMessage?: string;
}

export function LoginPage({ statusMessage }: LoginPageProps) {
  return (
    <main
      style={{
        minHeight: "80vh",
        display: "grid",
        placeItems: "center",
        padding: "1.5rem",
        fontFamily: "system-ui, sans-serif",
      }}
    >
      <section
        style={{
          width: "100%",
          maxWidth: 420,
          padding: "2rem",
          borderRadius: 12,
          border: "1px solid #d4d4d8",
          background: "#ffffff",
          textAlign: "center",
        }}
      >
        <h1 style={{ margin: "0 0 0.5rem" }}>Babel · 42</h1>
        <p style={{ margin: "0 0 1.5rem", color: "#52525b" }}>
          Inicia sesión con tu cuenta de 42 para acceder.
        </p>

        <a
          href={`${API_URL}/auth/42/login`}
          style={{
            display: "inline-block",
            padding: "0.75rem 1.25rem",
            borderRadius: 8,
            background: "#18181b",
            color: "#ffffff",
            textDecoration: "none",
            fontWeight: 600,
          }}
        >
          Iniciar sesión con 42
        </a>

        {statusMessage && (
          <p style={{ marginTop: "1.25rem", fontSize: "0.85rem", color: "#52525b" }}>
            {statusMessage}
          </p>
        )}
      </section>
    </main>
  );
}