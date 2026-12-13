import { useEffect, useState } from "react";
import { API_URL } from "../../../config/env";
import { FALLBACK_AVATAR_URL } from "../types";
import type { Piscinero, ProjectGradeItem } from "../types";
import "./PiscineroDetail.css";

interface PiscineroDetailProps {
  piscineroId: number;
  initialPiscinero: Piscinero | null;
  token: string;
  onBack: () => void;
  onStatusChange?: (msg: string) => void;
}

function isProjectGradeItem(value: unknown): value is ProjectGradeItem {
  return (
    typeof value === "object" &&
    value !== null &&
    "name" in value &&
    typeof (value as { name: unknown }).name === "string"
  );
}

function normalizeLastProject(raw: unknown): ProjectGradeItem | null {
  if (!raw) return null;
  if (isProjectGradeItem(raw)) {
    const mark = typeof raw.mark === "number" ? raw.mark : null;
    return { name: raw.name, mark };
  }
  if (typeof raw === "string") {
    return { name: raw, mark: null };
  }
  return null;
}

function normalizeGradeItems(raw: unknown): ProjectGradeItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item, idx): ProjectGradeItem | null => {
      if (isProjectGradeItem(item)) {
        return {
          name: item.name,
          mark: typeof item.mark === "number" ? item.mark : null,
        };
      }
      if (typeof item === "number") {
        return {
          name: `Exam #${idx + 1}`,
          mark: item,
        };
      }
      if (typeof item === "string" && item.trim()) {
        return {
          name: item.trim(),
          mark: null,
        };
      }
      return null;
    })
    .filter((entry): entry is ProjectGradeItem => entry !== null);
}

function formatMark(mark: number | null): string {
  if (mark === null) return "Sin nota";
  return `${mark}%`;
}

function getMarkStatus(mark: number | null): "passed" | "failed" | "neutral" {
  if (mark === null) return "neutral";
  return mark >= 50 ? "passed" : "failed";
}

function getLocationLabel(p: Piscinero): string {
  const record = p as unknown as Record<string, unknown>;
  const candidates = [record.location, record.currentLocation, record.host];
  for (const val of candidates) {
    if (typeof val === "string") {
      const trimmed = val.trim();
      if (trimmed && trimmed.toLowerCase() !== "unavailable") {
        return trimmed;
      }
    }
  }
  return "unavailable";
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
  const [coaLogoError, setCoaLogoError] = useState<boolean>(false);

  useEffect(() => {
    setCoaLogoError(false);
  }, [piscineroId, detail?.coalitionAvatarUrl]);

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

  const lastProject = normalizeLastProject(detail.last_proyect);
  const examsList = normalizeGradeItems(detail.exams);
  const projectsList = normalizeGradeItems(detail.proyects_list);
  const hasCoalitionLogo = Boolean(
    detail.coalitionAvatarUrl && detail.coalitionAvatarUrl.trim()
  );
  const locationLabel = getLocationLabel(detail);
  const isConnected = locationLabel !== "unavailable";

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

      <div className="piscinero-detail-coa-grid">
        <div className="piscinero-detail-stat">
          <div className="piscinero-detail-stat-label">Logo</div>
          <div className="piscinero-detail-coa-logo-wrap">
            {hasCoalitionLogo && !coaLogoError ? (
              <img
                src={detail.coalitionAvatarUrl!.trim()}
                alt={`Coalición ${detail.coalition ?? ""}`.trim()}
                className="piscinero-detail-coa-logo"
                referrerPolicy="no-referrer"
                onError={() => setCoaLogoError(true)}
              />
            ) : (
              <strong className="piscinero-detail-stat-value">-</strong>
            )}
          </div>
        </div>

        <div className="piscinero-detail-stat">
          <div className="piscinero-detail-stat-label">Coalición</div>
          <strong className="piscinero-detail-stat-value">
            {detail.coalition ?? "Sin coalición"}
          </strong>
        </div>

        <div className="piscinero-detail-stat">
          <div className="piscinero-detail-stat-label">Puntos</div>
          <strong className="piscinero-detail-stat-value is-amber">
            {detail.coa_pts !== null ? `${detail.coa_pts} pts` : "-"}
          </strong>
        </div>
      </div>

      <div className="piscinero-detail-notes">
        <div className="piscinero-detail-row">
          <span className="piscinero-detail-label">Localización actual</span>
          <span
            className={`piscinero-detail-location-value ${
              isConnected ? "is-connected" : "is-unavailable"
            }`}
          >
            {locationLabel}
          </span>
        </div>

        <div className="piscinero-detail-block">
          <div className="piscinero-detail-block-head">
            <span className="piscinero-detail-label">Último proyecto</span>
          </div>

          {lastProject ? (
            <ul className="piscinero-projects-grid piscinero-last-project-grid">
              <li
                className={`piscinero-project-item is-${getMarkStatus(lastProject.mark)}`}
              >
                <span className="piscinero-project-name">{lastProject.name}</span>
                <span
                  className={`piscinero-project-score is-${getMarkStatus(lastProject.mark)}`}
                >
                  {formatMark(lastProject.mark)}
                </span>
              </li>
            </ul>
          ) : (
            <span className="piscinero-detail-value">Ninguno</span>
          )}
        </div>

        <div className="piscinero-detail-row">
          <span className="piscinero-detail-label">Exámenes</span>
          {examsList.length > 0 ? (
            <div className="piscinero-exam-list">
              {examsList.map((exam, index) => (
                <span
                  key={`${detail.id}-exam-${index}-${exam.name}`}
                  className={`piscinero-exam-chip is-${getMarkStatus(exam.mark)}`}
                >
                  {exam.name}: <strong>{formatMark(exam.mark)}</strong>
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
            <span className="piscinero-project-count">{projectsList.length}</span>
          </div>

          {projectsList.length > 0 ? (
            <ul className="piscinero-projects-grid">
              {projectsList.map((proj, index) => {
                const status = getMarkStatus(proj.mark);
                return (
                  <li
                    key={`${detail.id}-proj-${index}-${proj.name}`}
                    className={`piscinero-project-item is-${status}`}
                  >
                    <span className="piscinero-project-name">{proj.name}</span>
                    <span className={`piscinero-project-score is-${status}`}>
                      {formatMark(proj.mark)}
                    </span>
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