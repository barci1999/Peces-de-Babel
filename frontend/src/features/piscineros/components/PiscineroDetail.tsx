import { useEffect, useState, type FormEvent } from "react";
import { API_URL } from "../../../config/env";
import { FALLBACK_AVATAR_URL } from "../types";
import type { Piscinero, ProjectGradeItem } from "../types";
import "./PiscineroDetail.css";

interface PiscineroDetailProps {
  piscineroId: number;
  initialPiscinero: Piscinero | null;
  token: string;
  isViewerStaff?: boolean;
  onBack: () => void;
  onStatusChange?: (msg: string) => void;
}

interface ParsedClusterLocation {
  raw: string;
  cluster: number;
  row: number;
  seat: number;
}

interface ObservationAuthor {
  id: number;
  login: string;
  avatarUrl: string | null;
  staff: boolean;
}

interface ObservationItem {
  id: number;
  content: string;
  createdAt?: string;
  authorId?: number;
  piscineUserId?: number;
  author?: ObservationAuthor;
}

const CLUSTER_ROWS: Record<number, number> = {
  1: 17,
  2: 19,
  3: 14,
};
const CLUSTER_IDS = [1, 2, 3] as const;
const DEFAULT_SEATS_PER_ROW = 6;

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

function formatObservationDate(rawDate?: string): string {
  if (!rawDate) return "";
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) return rawDate;
  return parsed.toLocaleString("es-ES", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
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

function parseClusterLocation(locationLabel: string): ParsedClusterLocation | null {
  if (!locationLabel || locationLabel.toLowerCase() === "unavailable") {
    return null;
  }
  const match = locationLabel.match(/c(\d+)\s*r(\d+)\s*s(\d+)/i);
  if (!match) return null;

  const cluster = Number(match[1]);
  const row = Number(match[2]);
  const seat = Number(match[3]);

  if (
    !Number.isInteger(cluster) ||
    cluster <= 0 ||
    !Number.isInteger(row) ||
    row <= 0 ||
    !Number.isInteger(seat) ||
    seat <= 0
  ) {
    return null;
  }

  return {
    raw: locationLabel,
    cluster,
    row,
    seat,
  };
}

function ClusterMapBlock({
  locationLabel,
  parsedLocation,
}: {
  locationLabel: string;
  parsedLocation: ParsedClusterLocation | null;
}) {
  const isConnected = locationLabel !== "unavailable";
  const clusterNumbers: number[] = [...CLUSTER_IDS];
  if (parsedLocation && !clusterNumbers.includes(parsedLocation.cluster)) {
    clusterNumbers.push(parsedLocation.cluster);
    clusterNumbers.sort((a, b) => a - b);
  }

  return (
    <details className="piscinero-detail-collapse">
      <summary className="piscinero-detail-collapse-summary">
        <span className="piscinero-detail-label">Localización actual</span>
        <span className="piscinero-detail-summary-right">
          <span
            className={`piscinero-detail-location-value ${
              isConnected ? "is-connected" : "is-unavailable"
            }`}
          >
            {locationLabel}
          </span>
          <span className="piscinero-detail-chevron" aria-hidden="true">
            ▾
          </span>
        </span>
      </summary>

      <div className="piscinero-detail-collapse-body">
        <div className="piscinero-clusters-board">
          {clusterNumbers.map((clusterNum) => {
            const isActiveCluster = parsedLocation?.cluster === clusterNum;
            const baseRowCount = CLUSTER_ROWS[clusterNum] ?? 14;
            const totalRows =
              isActiveCluster && parsedLocation
                ? Math.max(baseRowCount, parsedLocation.row)
                : baseRowCount;
            const rowNumbers: number[] = Array.from(
              { length: totalRows },
              (_, i) => totalRows - i
            );

            return (
              <div
                key={clusterNum}
                className={`piscinero-cluster-box ${isActiveCluster ? "is-active-cluster" : ""}`}
              >
                <div className="piscinero-cluster-title">
                  <span>Cluster {clusterNum}</span>
                  {isActiveCluster && parsedLocation && (
                    <span className="piscinero-cluster-badge">
                      r{parsedLocation.row} · s{parsedLocation.seat}
                    </span>
                  )}
                </div>

                <div className="piscinero-cluster-rows">
                  {rowNumbers.map((rowNum) => {
                    const seatCount =
                      isActiveCluster && parsedLocation && parsedLocation.row === rowNum
                        ? Math.max(DEFAULT_SEATS_PER_ROW, parsedLocation.seat)
                        : DEFAULT_SEATS_PER_ROW;

                    return (
                      <div key={rowNum} className="piscinero-cluster-row">
                        <span className="piscinero-cluster-row-label">r{rowNum}</span>
                        <div className="piscinero-cluster-seats">
                          {Array.from({ length: seatCount }, (_, idx) => {
                            const seatNum = idx + 1;
                            const isTargetSeat =
                              isActiveCluster &&
                              parsedLocation?.row === rowNum &&
                              parsedLocation?.seat === seatNum;

                            return (
                              <span
                                key={seatNum}
                                title={`c${clusterNum}r${rowNum}s${seatNum}`}
                                className={`piscinero-seat-rect ${
                                  isTargetSeat ? "is-occupied" : "is-empty"
                                }`}
                              >
                                {seatNum}
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </details>
  );
}

export function PiscineroDetail({
  piscineroId,
  initialPiscinero,
  token,
  isViewerStaff = false,
  onBack,
  onStatusChange,
}: PiscineroDetailProps) {
  const [detail, setDetail] = useState<Piscinero | null>(initialPiscinero);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [coaLogoError, setCoaLogoError] = useState<boolean>(false);

  const [observations, setObservations] = useState<ObservationItem[]>([]);
  const [loadingObs, setLoadingObs] = useState<boolean>(true);
  const [obsError, setObsError] = useState<string | null>(null);
  const [obsContent, setObsContent] = useState<string>("");
  const [submittingObs, setSubmittingObs] = useState<boolean>(false);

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

  useEffect(() => {
    let cancelled = false;

    async function loadObservations() {
      setLoadingObs(true);
      setObsError(null);

      try {
        const res = await fetch(
          `${API_URL}/api/observations/piscinero/${piscineroId}`,
          {
            headers: token ? { Authorization: `Bearer ${token}` } : {},
          }
        );
        const data = await res.json().catch(() => ({}));

        if (cancelled) return;

        if (!res.ok) {
          setObsError(data.error || `No se pudieron cargar las observaciones (HTTP ${res.status})`);
          return;
        }

        const list = Array.isArray(data.data) ? (data.data as ObservationItem[]) : [];
        setObservations(list);
      } catch (err) {
        if (!cancelled) {
          setObsError(`Error al cargar observaciones: ${String(err)}`);
        }
      } finally {
        if (!cancelled) {
          setLoadingObs(false);
        }
      }
    }

    loadObservations();
    return () => {
      cancelled = true;
    };
  }, [piscineroId, token]);

  async function handleCreateObservation(e: FormEvent) {
    e.preventDefault();
    const cleaned = obsContent.trim();
    if (!cleaned || submittingObs) return;

    setSubmittingObs(true);
    setObsError(null);

    try {
      const res = await fetch(`${API_URL}/api/observations`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          piscineUserId: piscineroId,
          content: cleaned,
        }),
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        const msg = data.error || `No se pudo guardar la observación (HTTP ${res.status})`;
        setObsError(msg);
        onStatusChange?.(`POST /api/observations -> HTTP ${res.status}`);
        return;
      }

      if (data.data) {
        setObservations((prev) => [data.data as ObservationItem, ...prev]);
      }
      setObsContent("");
      onStatusChange?.(`POST /api/observations -> HTTP ${res.status}`);
    } catch (err) {
      setObsError(`Error al enviar la observación: ${String(err)}`);
    } finally {
      setSubmittingObs(false);
    }
  }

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
  const parsedLocation = parseClusterLocation(locationLabel);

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
        <ClusterMapBlock
          locationLabel={locationLabel}
          parsedLocation={parsedLocation}
        />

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

        <details className="piscinero-detail-collapse">
          <summary className="piscinero-detail-collapse-summary">
            <span className="piscinero-detail-label">Proyectos entregados</span>
            <span className="piscinero-detail-summary-right">
              <span className="piscinero-project-count">{projectsList.length}</span>
              <span className="piscinero-detail-chevron" aria-hidden="true">
                ▾
              </span>
            </span>
          </summary>

          <div className="piscinero-detail-collapse-body">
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
        </details>

        <details className="piscinero-detail-collapse">
          <summary className="piscinero-detail-collapse-summary">
            <span className="piscinero-detail-label">Observaciones</span>
            <span className="piscinero-detail-summary-right">
              <span className="piscinero-project-count">{observations.length}</span>
              <span className="piscinero-detail-chevron" aria-hidden="true">
                ▾
              </span>
            </span>
          </summary>

          <div className="piscinero-detail-collapse-body">
            <form className="piscinero-obs-form" onSubmit={handleCreateObservation}>
              <textarea
                className="piscinero-obs-textarea"
                rows={2}
                value={obsContent}
                onChange={(e) => setObsContent(e.target.value)}
                placeholder="Escribe una observación sobre este piscinero..."
                disabled={submittingObs}
              />
              <div className="piscinero-obs-actions">
                <button
                  type="submit"
                  className="piscinero-obs-submit"
                  disabled={submittingObs || !obsContent.trim()}
                >
                  {submittingObs ? "Guardando..." : "Añadir observación"}
                </button>
              </div>
            </form>

            {obsError && (
              <p className="piscinero-detail-error piscinero-obs-error">{obsError}</p>
            )}

            {loadingObs ? (
              <p className="piscinero-detail-muted">Cargando observaciones...</p>
            ) : observations.length === 0 ? (
              <p className="piscinero-detail-muted">
                Todavía no hay observaciones registradas para este piscinero.
              </p>
            ) : (
              <ul className="piscinero-obs-list">
                {observations.map((obs) => {
                  const formattedDate = formatObservationDate(obs.createdAt);
                  const showStaffMeta =
                    isViewerStaff && (Boolean(obs.author?.login) || Boolean(formattedDate));

                  return (
                    <li key={obs.id} className="piscinero-obs-item">
                      {showStaffMeta && (
                        <div className="piscinero-obs-meta">
                          {obs.author?.login && (
                            <span className="piscinero-obs-author">@{obs.author.login}</span>
                          )}
                          {obs.author?.staff && (
                            <span className="piscinero-obs-staff-badge">STAFF</span>
                          )}
                          {formattedDate && (
                            <span className="piscinero-obs-date">{formattedDate}</span>
                          )}
                        </div>
                      )}
                      <p className="piscinero-obs-content">{obs.content}</p>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </details>
      </div>
    </section>
  );
}