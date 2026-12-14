import { useCallback, useEffect, useState } from "react";
import "./App.css";
import { LoginPage } from "./features/auth/components/LoginPage";
import { useAuth } from "./features/auth/hooks/useAuth";
import { PiscineroCard } from "./features/piscineros/components/PiscineroCard";
import { PiscineroDetail } from "./features/piscineros/components/PiscineroDetail";
import { usePiscineros } from "./features/piscineros/hooks/usePiscineros";
import type { Piscinero } from "./features/piscineros/types";
import { StaffPanel } from "./features/staff/components/staffPanel";

type ViewMode = "expedientes" | "staff";

function isPiscineroConnected(p: Piscinero): boolean {
  const record = p as unknown as Record<string, unknown>;
  const candidates = [record.location, record.currentLocation, record.host];
  for (const val of candidates) {
    if (typeof val === "string") {
      const trimmed = val.trim();
      if (trimmed && trimmed.toLowerCase() !== "unavailable") {
        return true;
      }
    }
  }
  return false;
}

function getRoleFromJwt(token: string): string | null {
  try {
    const parts = token.split(".");
    if (parts.length !== 2 && parts.length !== 3) return null;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const jsonStr = atob(padded);
    const payload = JSON.parse(jsonStr) as { role?: unknown };
    return typeof payload.role === "string" ? payload.role : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [selectedPiscinero, setSelectedPiscinero] = useState<Piscinero | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>("expedientes");

  const resetAll = useCallback(() => {
    setSelectedPiscinero(null);
    setViewMode("expedientes");
  }, []);

  const { token, statusMessage, setStatusMessage, logout } = useAuth({
    onAfterLogout: resetAll,
  });

  const {
    piscineros,
    filteredPiscineros,
    loading: loadingPiscineros,
    searchQuery,
    setSearchQuery,
    loadPiscineros,
    resetPiscineros,
  } = usePiscineros(token);

  const isStaff = Boolean(token) && getRoleFromJwt(token) === "staff";

  useEffect(() => {
    if (!isStaff) {
      setViewMode("expedientes");
    }
  }, [isStaff]);

  const handleFetchPiscineros = useCallback(async () => {
    setSelectedPiscinero(null);
    const result = await loadPiscineros();
    if (result?.message) {
      setStatusMessage(result.message);
    }
  }, [loadPiscineros, setStatusMessage]);

  useEffect(() => {
    if (token) {
      void handleFetchPiscineros();
    }
  }, [token, handleFetchPiscineros]);

  async function handleLogout() {
    resetPiscineros();
    setSelectedPiscinero(null);
    setViewMode("expedientes");
    await logout();
  }

  if (!token) {
    return <LoginPage statusMessage={statusMessage} />;
  }

  const sortedPiscineros = [...filteredPiscineros].sort((a, b) => {
    const aConnected = isPiscineroConnected(a) ? 0 : 1;
    const bConnected = isPiscineroConnected(b) ? 0 : 1;
    return aConnected - bConnected;
  });

  const showingStaff = isStaff && viewMode === "staff";

  return (
    <main className={`molespov-shell ${showingStaff ? "is-staff-mode" : ""}`}>
      <header className="molespov-header">
        <div className="molespov-top-bar">
          <span className="molespov-status-badge">
            <span className="molespov-status-dot" aria-hidden="true" />
            Archivo activo{isStaff ? " · Staff" : ""}
          </span>

          <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
            {isStaff && (
              <button
                type="button"
                className={
                  showingStaff
                    ? "molespov-btn molespov-btn-primary"
                    : "molespov-btn molespov-btn-secondary"
                }
                onClick={() => {
                  setSelectedPiscinero(null);
                  setViewMode(showingStaff ? "expedientes" : "staff");
                }}
              >
                {showingStaff ? "Ver expedientes" : "Panel Staff"}
              </button>
            )}

            <button
              type="button"
              className="molespov-btn molespov-btn-ghost"
              onClick={handleLogout}
            >
              Logout
            </button>
          </div>
        </div>

        <div className="molespov-hero">
          <div className="molespov-badge-wrap">
            <img
              src="/molespov-mole.png"
              alt="Mascota topo detective de molespov"
              className="molespov-logo"
            />
          </div>
          <span className="molespov-kicker">AGENCIA DE PISTAS · PISCINE</span>
          <h1 className="molespov-title">molespov</h1>
          <p className="molespov-subtitle">
            Rastreando expedientes, niveles y horas de los piscineros
          </p>

          <div className="molespov-actions">
            <button
              type="button"
              className="molespov-btn molespov-btn-primary"
              onClick={() => {
                setViewMode("expedientes");
                void handleFetchPiscineros();
              }}
              disabled={loadingPiscineros}
            >
              {loadingPiscineros ? "Rastreando..." : "Recargar piscineros"}
            </button>
          </div>
        </div>
      </header>

      {showingStaff ? (
        <StaffPanel
          token={token}
          piscineros={piscineros}
          onStatusChange={setStatusMessage}
        />
      ) : selectedPiscinero ? (
        <PiscineroDetail
          piscineroId={selectedPiscinero.id}
          initialPiscinero={selectedPiscinero}
          token={token}
          isViewerStaff={isStaff}
          onBack={() => setSelectedPiscinero(null)}
          onStatusChange={setStatusMessage}
        />
      ) : (
        <section className="molespov-panel">
          <div className="molespov-toolbar">
            <div className="molespov-title-group">
              <h2 className="molespov-section-title">Expedientes</h2>
              <span className="molespov-count-pill">
                {sortedPiscineros.length}
                {sortedPiscineros.length !== piscineros.length
                  ? ` / ${piscineros.length}`
                  : ""}
              </span>
            </div>

            <div className="molespov-search-group">
              <input
                type="search"
                className="molespov-search-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar piscinero por login o nombre..."
                aria-label="Buscar piscinero por login o nombre"
              />
              {searchQuery && (
                <button
                  type="button"
                  className="molespov-btn molespov-btn-secondary"
                  onClick={() => setSearchQuery("")}
                >
                  Limpiar
                </button>
              )}
            </div>
          </div>

          {loadingPiscineros && piscineros.length === 0 ? (
            <p className="molespov-empty">El topo está revisando los archivos...</p>
          ) : piscineros.length === 0 ? (
            <p className="molespov-empty">No hay expedientes de piscineros disponibles.</p>
          ) : sortedPiscineros.length === 0 ? (
            <p className="molespov-empty">
              Ningún piscinero coincide con &ldquo;{searchQuery}&rdquo;.
            </p>
          ) : (
            <div className="piscineros-grid">
              {sortedPiscineros.map((p) => (
                <PiscineroCard
                  key={p.id}
                  piscinero={p}
                  onSelect={(clicked) => setSelectedPiscinero(clicked)}
                />
              ))}
            </div>
          )}
        </section>
      )}

      <footer className="molespov-footer">
        <span>molespov · Archivo de piscina</span>
        <span>Lupa lista para rastrear</span>
      </footer>
    </main>
  );
}