import { useEffect, useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3001";
const TOKEN_KEY = "babel_jwt";

export default function App() {
  const [token, setToken] = useState<string>(() => localStorage.getItem(TOKEN_KEY) || "");
  const [statusMessage, setStatusMessage] = useState<string>("Listo para probar.");

  // Captura el token si el backend redirige a http://localhost:5173/#token=...
  useEffect(() => {
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const urlToken = hashParams.get("token");

    if (urlToken) {
      localStorage.setItem(TOKEN_KEY, urlToken);
      setToken(urlToken);
      window.history.replaceState({}, document.title, window.location.pathname);
      setStatusMessage("Token capturado desde la URL y guardado en localStorage.");
    }
  }, []);

  function saveManualToken() {
    const clean = token.trim();
    if (!clean) {
      localStorage.removeItem(TOKEN_KEY);
      setStatusMessage("Token vacío eliminado de localStorage.");
      return;
    }
    localStorage.setItem(TOKEN_KEY, clean);
    setStatusMessage("Token guardado en localStorage.");
  }

  async function handleTestProtectedRoute() {
    if (!token) {
      setStatusMessage("No hay token en localStorage. Inicia sesión o pega un JWT.");
      return;
    }

    try {
      // Cambia "/api/me" por la ruta protegida con requireAuth que tengas en tu backend
      const res = await fetch(`${API_URL}/api/me`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json().catch(() => ({}));
      setStatusMessage(`GET /api/me -> HTTP ${res.status}\n${JSON.stringify(data, null, 2)}`);
    } catch (err) {
      setStatusMessage(`Error al conectar con el backend: ${String(err)}`);
    }
  }

  async function handleLogout() {
    let backendInfo = "Sin llamada al backend (no había token)";

    if (token) {
      try {
        const res = await fetch(`${API_URL}/auth/logout`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        const body = await res.json().catch(() => ({}));
        backendInfo = `POST /auth/logout -> HTTP ${res.status} (${JSON.stringify(body)})`;
      } catch (err) {
        backendInfo = `Error llamando a POST /auth/logout: ${String(err)}`;
      }
    }

    // Borrado real en cliente
    localStorage.removeItem(TOKEN_KEY);
    setToken("");
    setStatusMessage(`Logout completado y token borrado.\n${backendInfo}`);
  }

  return (
    <main style={{ maxWidth: 720, margin: "2rem auto", padding: "0 1rem", fontFamily: "system-ui, sans-serif" }}>
      <h1>Babel · Pruebas Auth & Logout</h1>

      <p>
        <strong>Estado:</strong> {token ? "Autenticado (token en localStorage)" : "Sin sesión"}
      </p>

      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "1rem" }}>
        <a href={`${API_URL}/auth/42/login`}>Login con 42</a>
        <button type="button" onClick={handleTestProtectedRoute}>
          Probar ruta protegida
        </button>
        <button type="button" onClick={handleLogout}>
          Logout
        </button>
      </div>

      <div style={{ marginBottom: "1rem" }}>
        <label htmlFor="jwt-input" style={{ display: "block", marginBottom: "0.25rem" }}>
          JWT (puedes pegarlo a mano si tu callback devuelve JSON):
        </label>
        <input
          id="jwt-input"
          type="text"
          value={token}
          onChange={(e) => setToken(e.target.value)}
          placeholder="eyJhbGciOi..."
          style={{ width: "100%", padding: "0.5rem", boxSizing: "border-box", marginBottom: "0.5rem" }}
        />
        <button type="button" onClick={saveManualToken}>
          Guardar token
        </button>
      </div>

      <pre style={{ background: "#141418", color: "#f4f4f6", padding: "1rem", borderRadius: 8, overflowX: "auto" }}>
        {statusMessage}
      </pre>
    </main>
  );
}