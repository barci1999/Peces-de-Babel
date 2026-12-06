import { useEffect, useState } from "react";
import { API_URL, TOKEN_KEY } from "./config/env";
import { PiscineroCard } from "./features/piscineros/components/PiscineroCard";
import { PiscineroDetail } from "./features/piscineros/components/PiscineroDetail";
import { usePiscineros } from "./features/piscineros/hooks/usePiscineros";
import type { Piscinero } from "./features/piscineros/types";

export default function App() {
  const [token, setToken] = useState<string>(() => localStorage.getItem(TOKEN_KEY) || "");
  const [statusMessage, setStatusMessage] = useState<string>("Listo para probar.");
  const [selectedPiscinero, setSelectedPiscinero] = useState<Piscinero | null>(null);

  const {
    piscineros,
    filteredPiscineros,
    loading: loadingPiscineros,
    searchQuery,
    setSearchQuery,
    loadPiscineros,
    resetPiscineros,
  } = usePiscineros(token);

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

  async function handleFetchPiscineros() {
    setSelectedPiscinero(null);
    const result = await loadPiscineros();
    setStatusMessage(result.message);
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

    localStorage.removeItem(TOKEN_KEY);
    setToken("");
    resetPiscineros();
    setSelectedPiscinero(null);
    setStatusMessage(`Logout completado y token borrado.\n${backendInfo}`);
  }

  return (
    <main
      style={{
        maxWidth: 1040,
        margin: "2rem auto",
        padding: "0 1rem",
        fontFamily: "system-ui, sans-serif",
      }}
    >
      <h1>Babel · Pruebas Auth, Logout & Piscineros</h1>

      <p>
        <strong>Estado:</strong> {token ? "Autenticado (token en localStorage)" : "Sin sesión"}
      </p>

      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "1rem" }}>
        <a href={`${API_URL}/auth/42/login`}>Login con 42</a>
        <button type="button" onClick={handleTestProtectedRoute}>
          Probar ruta protegida
        </button>
        <button type="button" onClick={handleFetchPiscineros} disabled={loadingPiscineros}>
          {loadingPiscineros ? "Cargando piscineros..." : "Cargar piscineros"}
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
          style={{
            width: "100%",
            padding: "0.5rem",
            boxSizing: "border-box",
            marginBottom: "0.5rem",
          }}
        />
        <button type="button" onClick={saveManualToken}>
          Guardar token
        </button>
      </div>

      <pre
        style={{
          background: "#141418",
          color: "#f4f4f6",
          padding: "1rem",
          borderRadius: 8,
          overflowX: "auto",
          marginBottom: "2rem",
        }}
      >
        {statusMessage}
      </pre>

      {selectedPiscinero ? (
        <PiscineroDetail
          piscineroId={selectedPiscinero.id}
          initialPiscinero={selectedPiscinero}
          token={token}
          onBack={() => setSelectedPiscinero(null)}
          onStatusChange={setStatusMessage}
        />
      ) : (
        piscineros.length > 0 && (
          <section>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "0.75rem",
                marginBottom: "1rem",
              }}
            >
              <h2 style={{ margin: 0 }}>
                Piscineros ({filteredPiscineros.length}
                {filteredPiscineros.length !== piscineros.length ? ` / ${piscineros.length}` : ""})
              </h2>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.5rem",
                  flex: "1 1 260px",
                  maxWidth: 420,
                }}
              >
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar por login o nombre..."
                  aria-label="Buscar piscinero por login o nombre"
                  style={{
                    width: "100%",
                    padding: "0.5rem 0.75rem",
                    borderRadius: 8,
                    border: "1px solid #a1a1aa",
                    fontSize: "0.95rem",
                    boxSizing: "border-box",
                  }}
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    style={{ padding: "0.5rem 0.75rem", cursor: "pointer" }}
                  >
                    Limpiar
                  </button>
                )}
              </div>
            </div>

            {filteredPiscineros.length === 0 ? (
              <p style={{ color: "#52525b" }}>
                No se encontraron piscineros que coincidan con &ldquo;{searchQuery}&rdquo;.
              </p>
            ) : (
              <div className="piscineros-grid">
                {filteredPiscineros.map((p) => (
                  <PiscineroCard
                    key={p.id}
                    piscinero={p}
                    onSelect={(clicked) => setSelectedPiscinero(clicked)}
                  />
                ))}
              </div>
            )}
          </section>
        )
      )}
    </main>
  );
}