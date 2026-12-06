import { useEffect, useState } from "react";
import { API_URL } from "../../../config/env";
import { fetchPiscineroById } from "../api/piscineros.api";
import { FALLBACK_AVATAR_URL } from "../types";
import type { Piscinero } from "../types";

interface PiscineroDetailProps {
  piscineroId: number;
  initialPiscinero: Piscinero | null;
  token: string;
  onBack: () => void;
  onStatusChange?: (msg: string) => void;
}

export function PiscineroDetail({
  piscineroId,
  initialPiscinero,
  token,
  onBack,
  onStatusChange,
}: PiscineroDetailProps) {
  const [detail, setDetail] = useState<Piscinero | null>(initialPiscinero);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadDetail() {
      setLoading(true);
      setError(null);

      try {
        const res = await fetch(`${API_URL}/api/piscineros/${piscineroId}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        const data = await res.json().catch(() => ({}));

        if (cancelled) return;

        if (!res.ok) {
          const msg = data.error || `No se pudo cargar el detalle (HTTP ${res.status})`;
          setError(msg);
          onStatusChange?.(
            `GET /api/piscineros/${piscineroId} -> HTTP ${res.status}\n${JSON.stringify(data, null, 2)}`
          );
          return;
        }

        const fullData: Piscinero = data.data ?? data;
        setDetail(fullData);
        onStatusChange?.(`GET /api/piscineros/${piscineroId} -> HTTP ${res.status}`);
      } catch (err) {
        if (!cancelled) {
          setError(`Error al conectar con el backend: ${String(err)}`);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadDetail();
    return () => {
      cancelled = true;
    };
  }, [piscineroId, token, onStatusChange]);

  if (!detail && loading) {
    return (
      <section
        style={{
          border: "1px solid #d4d4d8",
          borderRadius: 12,
          padding: "1.5rem",
          background: "#ffffff",
        }}
      >
        <button type="button" onClick={onBack} style={{ padding: "0.45rem 0.85rem", cursor: "pointer" }}>
          ← Volver al listado
        </button>
        <p style={{ marginTop: "1rem", color: "#52525b" }}>Cargando información del piscinero...</p>
      </section>
    );
  }

  if (!detail) {
    return (
      <section
        style={{
          border: "1px solid #d4d4d8",
          borderRadius: 12,
          padding: "1.5rem",
          background: "#ffffff",
        }}
      >
        <button type="button" onClick={onBack} style={{ padding: "0.45rem 0.85rem", cursor: "pointer" }}>
          ← Volver al listado
        </button>
        <p style={{ marginTop: "1rem", color: "#b91c1c" }}>
          {error || "No se encontraron datos del piscinero."}
        </p>
      </section>
    );
  }

  return (
    <section
      style={{
        border: "1px solid #d4d4d8",
        borderRadius: 12,
        padding: "1.5rem",
        background: "#ffffff",
      }}
    >
      <div style={{ marginBottom: "1.25rem" }}>
        <button type="button" onClick={onBack} style={{ padding: "0.45rem 0.85rem", cursor: "pointer" }}>
          ← Volver al listado
        </button>
      </div>

      {loading && (
        <p style={{ color: "#52525b", fontSize: "0.9rem" }}>
          Actualizando datos desde /api/piscineros/{piscineroId}...
        </p>
      )}

      {error && <p style={{ color: "#b91c1c", fontSize: "0.9rem" }}>{error}</p>}

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "1rem",
          paddingBottom: "1rem",
          borderBottom: "1px solid #e4e4e7",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
          <img
            src={
              detail.avatarUrl && detail.avatarUrl.trim()
                ? `${API_URL}/api/piscineros/${detail.id}/avatar`
                : FALLBACK_AVATAR_URL
            }
            alt={`Avatar de ${detail.login}`}
            onError={(e) => {
              const target = e.currentTarget;
              if (target.dataset.fallbackApplied) return;
              target.dataset.fallbackApplied = "true";
              target.src = FALLBACK_AVATAR_URL;
            }}
            style={{
              width: 72,
              height: 72,
              borderRadius: "50%",
              objectFit: "cover",
              border: "1px solid #d4d4d8",
              backgroundColor: "#27272a",
              flexShrink: 0,
            }}
          />
          <div>
            <h2 style={{ margin: 0 }}>{detail.name}</h2>
            <p style={{ margin: "0.2rem 0 0", color: "#52525b" }}>@{detail.login}</p>
            <p style={{ margin: "0.2rem 0 0", color: "#71717a", fontSize: "0.85rem" }}>
              ID: {detail.id} · Intra ID: {detail.intraId ?? "-"} · Email:{" "}
              {detail.email ?? "No disponible"}
            </p>
          </div>
        </div>

        <div style={{ textAlign: "right" }}>
          <div>
            <strong>{detail.coalition ?? "Sin coalición"}</strong>
          </div>
          <div style={{ color: "#52525b" }}>
            {detail.coa_pts !== null ? `${detail.coa_pts} pts` : "-"}
          </div>
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
          gap: "0.75rem",
          marginTop: "1.25rem",
          padding: "0.85rem",
          background: "#f4f4f5",
          borderRadius: 10,
          textAlign: "center",
        }}
      >
        <div>
          <div style={{ color: "#71717a", fontSize: "0.8rem" }}>Nivel</div>
          <strong style={{ fontSize: "1.1rem" }}>
            {detail.lvl !== null ? detail.lvl.toFixed(2) : "-"}
          </strong>
        </div>
        <div>
          <div style={{ color: "#71717a", fontSize: "0.8rem" }}>Puntos de evaluación</div>
          <strong style={{ fontSize: "1.1rem" }}>{detail.eval_point ?? "-"}</strong>
        </div>
        <div>
          <div style={{ color: "#71717a", fontSize: "0.8rem" }}>Horas de log</div>
          <strong style={{ fontSize: "1.1rem" }}>
            {detail.log_time !== null ? `${detail.log_time}h` : "-"}
          </strong>
        </div>
      </div>

      <div style={{ marginTop: "1.25rem", display: "grid", gap: "0.75rem", fontSize: "0.95rem" }}>
        <div>
          <strong>Último proyecto:</strong> {detail.last_proyect ?? "Ninguno"}
        </div>

        <div>
          <strong>Exámenes:</strong>{" "}
          {Array.isArray(detail.exam_pts) && detail.exam_pts.length > 0
            ? detail.exam_pts.join(" / ")
            : "Sin notas"}
        </div>

        <div>
          <strong>
            Proyectos entregados (
            {Array.isArray(detail.proyects_list) ? detail.proyects_list.length : 0}):
          </strong>{" "}
          <span style={{ color: "#3f3f46" }}>
            {Array.isArray(detail.proyects_list) && detail.proyects_list.length > 0
              ? detail.proyects_list.join(", ")
              : "Ninguno"}
          </span>
        </div>
      </div>
    </section>
  );
}