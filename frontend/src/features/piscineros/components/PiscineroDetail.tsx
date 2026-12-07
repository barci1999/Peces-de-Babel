import { useEffect, useState } from "react";
import { API_URL } from "../../../config/env";
import { FALLBACK_AVATAR_URL } from "../types";
import type { Piscinero } from "../types";
import "./PiscineroDetail.css";

interface PiscineroDetailProps {
  piscineroId: number;
  initialPiscinero: Piscinero | null;
  token: string;
  onBack: () => void;
  onStatusChange?: (msg: string) => void;
}

interface ParsedProject {
  title: string;
  score: string | null;
  status: "passed" | "failed" | "neutral";
}

function parseProjectEntry(raw: string): ParsedProject {
  const trimmed = raw.trim();

  // Soporta formatos como "Nombre del proyecto: 85" o "Nombre del proyecto (100%)"
  const colonMatch = trimmed.match(/^(.+?):\s*(-?\d+(?:[.,]\d+)?)\s*%?$/);
  const parenMatch = trimmed.match(/^(.+?)\s*\(\s*(-?\d+(?:[.,]\d+)?)\s*%?\s*\)$/);
  const match = colonMatch ?? parenMatch;

  if (match) {
    const title = match[1].trim();
    const scoreRaw = match[2].replace(",", ".");
    const numericScore = Number(scoreRaw);
    const hasScore = !Number.isNaN(numericScore);

    let status: ParsedProject["status"] = "neutral";
    if (hasScore) {
      status = numericScore >= 50 ? "passed" : "failed";
    }

    return {
      title,
      score: hasScore ? `${match[2]}%` : null,
      status,
    };
  }

  return {
    title: trimmed,
    score: null,
    status: "neutral",
  };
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
      <section className="piscinero-detail-card">
        <div className="piscinero-detail-top">
          <button type="button" className="piscinero-back-btn" onClick={onBack}>
            ← Volver al listado
          </button>
        </div>
        <p className="piscinero-detail-muted">
          El topo está revisando el expediente del piscinero...
        </p>
      </section>
    );
  }

  if (!detail) {
    return (
      <section className="piscinero-detail-card">
        <div className="piscinero-detail-top">
          <button type="button" className="piscinero-back-btn" onClick={onBack}>
            ← Volver al listado
          </button>
        </div>
        <p className="piscinero-detail-error">
          {error || "No se encontraron datos del piscinero."}
        </p>
      </section>
    );
  }

  const projects = Array.isArray(detail.proyects_list) ? detail.proyects_list : [];
  const exams = Array.isArray(detail.exam_pts) ? detail.exam_pts : [];

  return (
    <section className="piscinero-detail-card">
      <div className="piscinero-detail-top">
        <button type="button" className="piscinero-back-btn" onClick={onBack}>
          ← Volver al listado
        </button>
        <span className="piscinero-detail-tag">EXPEDIENTE #{detail.id}</span>
      </div>

      {loading && (
        <p className="piscinero-detail-muted piscinero-detail-sync">
          Actualizando datos desde /api/piscineros/{piscineroId}...
        </p>
      )}

      {error && <p className="piscinero-detail-error">{error}</p>}

      <div className="piscinero-detail-header">
        <div className="piscinero-detail-identity">
          <div className="piscinero-detail-avatar-ring">
            <img
              className="piscinero-detail-avatar"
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
            />
          </div>

          <div className="piscinero-detail-names">
            <h2 className="piscinero-detail-title">{detail.name}</h2>
            <p className="piscinero-detail-login">@{detail.login}</p>
            <p className="piscinero-detail-meta">
              ID: {detail.id} · Intra ID: {detail.intraId ?? "-"} · Email:{" "}
              {detail.email ?? "No disponible"}
            </p>
          </div>
        </div>

        <div className="piscinero-detail-coa">
          <div className="piscinero-detail-coa-name">
            <strong>{detail.coalition ?? "Sin coalición"}</strong>
          </div>
          <div className="piscinero-detail-coa-pts">
            {detail.coa_pts !== null ? `${detail.coa_pts} pts` : "-"}
          </div>
        </div>
      </div>

      <div className="piscinero-detail-stats">
        <div className="piscinero-detail-stat">
          <div className="piscinero-detail-stat-label">Nivel</div>
          <strong className="piscinero-detail-stat-value">
            {detail.lvl !== null ? detail.lvl.toFixed(2) : "-"}
          </strong>
        </div>
        <div className="piscinero-detail-stat">
          <div className="piscinero-detail-stat-label">Puntos de evaluación</div>
          <strong className="piscinero-detail-stat-value">
            {detail.eval_point ?? "-"}
          </strong>
        </div>
        <div className="piscinero-detail-stat">
          <div className="piscinero-detail-stat-label">Horas de log</div>
          <strong className="piscinero-detail-stat-value">
            {detail.log_time !== null ? `${detail.log_time}h` : "-"}
          </strong>
        </div>
      </div>

      <div className="piscinero-detail-notes">
        <div className="piscinero-detail-row">
          <span className="piscinero-detail-label">Último proyecto</span>
          <span className="piscinero-detail-value">
            {detail.last_proyect ?? "Ninguno"}
          </span>
        </div>

        <div className="piscinero-detail-row">
          <span className="piscinero-detail-label">Exámenes</span>
          {exams.length > 0 ? (
            <div className="piscinero-exam-list">
              {exams.map((pts, index) => (
                <span key={`${detail.id}-exam-${index}`} className="piscinero-exam-chip">
                  Exam #{index + 1}: <strong>{pts}</strong>
                </span>
              ))}
            </div>
          ) : (
            <span className="piscinero-detail-value">Sin notas</span>
          )}
        </div>

        <div className="piscinero-detail-block">
          <div className="piscinero-detail-block-head">
            <span className="piscinero-detail-label">Proyectos entregados</span>
            <span className="piscinero-project-count">{projects.length}</span>
          </div>

          {projects.length > 0 ? (
            <ul className="piscinero-projects-grid">
              {projects.map((rawProj, index) => {
                const parsed = parseProjectEntry(rawProj);
                return (
                  <li
                    key={`${detail.id}-proj-${index}`}
                    className={`piscinero-project-item is-${parsed.status}`}
                  >
                    <span className="piscinero-project-name">{parsed.title}</span>
                    {parsed.score && (
                      <span className="piscinero-project-score">{parsed.score}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <span className="piscinero-detail-value">Ninguno</span>
          )}
        </div>
      </div>
    </section>
  );
}