import { useCallback, useEffect, useState, type FormEvent } from "react";
import "./staffPanel.css";
import { API_URL } from "../../../config/env";
import type { Piscinero } from "../../piscineros/types";

interface StaffPanelProps {
  token: string;
  piscineros: Piscinero[];
  onStatusChange?: (msg: string) => void;
}

interface BabelFishUser {
  id?: number | string;
  login: string;
  name?: string | null;
  avatarUrl?: string | null;
  accessFrom?: string | null;
  accessUntil?: string | null;
}

function triggerFileDownload(content: string, fileName: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function toIsoOrUndefined(localDateTime: string): string | undefined {
  const trimmed = localDateTime.trim();
  if (!trimmed) return undefined;
  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed.toISOString();
}

function formatDateRange(from?: string | null, until?: string | null): string {
  const fmt = (raw?: string | null) => {
    if (!raw) return null;
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return raw;
    return d.toLocaleString("es-ES", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const f = fmt(from);
  const u = fmt(until);

  if (!f && !u) return "Acceso sin ventana restringida";
  return `${f ?? "Inicio inmediato"} → ${u ?? "Sin fecha límite"}`;
}

function normalizeBabelUsers(payload: unknown): BabelFishUser[] {
  const rawList = Array.isArray(payload)
    ? payload
    : typeof payload === "object" &&
        payload !== null &&
        Array.isArray((payload as { data?: unknown }).data)
      ? (payload as { data: unknown[] }).data
      : [];

  return rawList
    .map((item, index): BabelFishUser | null => {
      if (typeof item === "string" && item.trim()) {
        return { id: `${item.trim()}-${index}`, login: item.trim() };
      }
      if (typeof item === "object" && item !== null) {
        const obj = item as Record<string, unknown>;
        const rawLogin =
          typeof obj.login === "string"
            ? obj.login
            : typeof obj.userLogin === "string"
              ? obj.userLogin
              : null;
        if (!rawLogin || !rawLogin.trim()) return null;

        return {
          id:
            typeof obj.id === "number" || typeof obj.id === "string"
              ? obj.id
              : `${rawLogin.trim()}-${index}`,
          login: rawLogin.trim(),
          name: typeof obj.name === "string" ? obj.name : null,
          avatarUrl: typeof obj.avatarUrl === "string" ? obj.avatarUrl : null,
          accessFrom:
            typeof obj.accessFrom === "string"
              ? obj.accessFrom
              : typeof obj.access_from === "string"
                ? obj.access_from
                : null,
          accessUntil:
            typeof obj.accessUntil === "string"
              ? obj.accessUntil
              : typeof obj.access_until === "string"
                ? obj.access_until
                : null,
        };
      }
      return null;
    })
    .filter((entry): entry is BabelFishUser => entry !== null);
}

export function StaffPanel({ token, piscineros, onStatusChange }: StaffPanelProps) {
  const [babelLogin, setBabelLogin] = useState<string>("");
  const [accessFrom, setAccessFrom] = useState<string>("");
  const [accessUntil, setAccessUntil] = useState<string>("");
  const [submittingBabel, setSubmittingBabel] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<string>("");

  const [babelUsers, setBabelUsers] = useState<BabelFishUser[]>([]);
  const [loadingBabelUsers, setLoadingBabelUsers] = useState<boolean>(false);
  const [babelListError, setBabelListError] = useState<string | null>(null);

  const reportStatus = useCallback(
    (msg: string) => {
      setFeedback(msg);
      onStatusChange?.(msg);
    },
    [onStatusChange]
  );

  const fetchBabelUsers = useCallback(
    async (silent = false) => {
      setLoadingBabelUsers(true);
      setBabelListError(null);

      try {
        // Ajusta esta ruta si tu backend usa otro endpoint para listar peces de Babel
        const res = await fetch(`${API_URL}/staff/babel/users`, {
          headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        });
        const data = await res.json().catch(() => ({}));

        if (!res.ok) {
          const errMsg =
            data.error || `No se pudo cargar la lista de peces de Babel (HTTP ${res.status})`;
          setBabelListError(errMsg);
          if (!silent) {
            reportStatus(errMsg);
          }
          return;
        }

        setBabelUsers(normalizeBabelUsers(data));
      } catch (err) {
        const errMsg = `Error de red al cargar peces de Babel: ${String(err)}`;
        setBabelListError(errMsg);
        if (!silent) {
          reportStatus(errMsg);
        }
      } finally {
        setLoadingBabelUsers(false);
      }
    },
    [token, reportStatus]
  );

  useEffect(() => {
    void fetchBabelUsers(true);
  }, [fetchBabelUsers]);

  async function handleRegisterBabel(e: FormEvent) {
    e.preventDefault();
    const cleanLogin = babelLogin.trim();
    if (!cleanLogin) {
      reportStatus("Introduce un login para designar como pez de Babel.");
      return;
    }

    const isoFrom = toIsoOrUndefined(accessFrom);
    const isoUntil = toIsoOrUndefined(accessUntil);

    if (accessFrom && !isoFrom) {
      reportStatus("La fecha de inicio ('Desde') no es válida.");
      return;
    }
    if (accessUntil && !isoUntil) {
      reportStatus("La fecha de fin ('Hasta') no es válida.");
      return;
    }
    if (isoFrom && isoUntil && new Date(isoFrom) > new Date(isoUntil)) {
      reportStatus("La fecha 'Desde' no puede ser posterior a 'Hasta'.");
      return;
    }

    const bodyPayload: {
      login: string;
      accessFrom?: string;
      accessUntil?: string;
    } = {
      login: cleanLogin,
    };
    if (isoFrom) bodyPayload.accessFrom = isoFrom;
    if (isoUntil) bodyPayload.accessUntil = isoUntil;

    setSubmittingBabel(true);
    try {
      const res = await fetch(`${API_URL}/staff/babel/user/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(bodyPayload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        reportStatus(
          `Error (${res.status}): ${data.error || "No se pudo registrar el pez de Babel"}`
        );
        return;
      }

      setBabelLogin("");
      setAccessFrom("");
      setAccessUntil("");
      reportStatus(`Alumno @${cleanLogin} designado como pez de Babel.`);
      await fetchBabelUsers(true);
    } catch (err) {
      reportStatus(`Error de red al registrar pez de Babel: ${String(err)}`);
    } finally {
      setSubmittingBabel(false);
    }
  }

  function handleExportJson() {
    if (piscineros.length === 0) {
      reportStatus("No hay datos de piscineros cargados para exportar.");
      return;
    }
    triggerFileDownload(
      JSON.stringify(piscineros, null, 2),
      "piscina-babel.json",
      "application/json"
    );
    reportStatus(`Exportados ${piscineros.length} perfiles en JSON.`);
  }

  function handleExportCsv() {
    if (piscineros.length === 0) {
      reportStatus("No hay datos de piscineros cargados para exportar.");
      return;
    }

    const headers = [
      "id",
      "intraId",
      "login",
      "name",
      "email",
      "coalition",
      "coa_pts",
      "lvl",
      "eval_point",
      "log_time",
      "last_proyect",
    ];

    const escapeCsv = (val: unknown) => {
      const str = val === null || val === undefined ? "" : String(val);
      return `"${str.replace(/"/g, '""')}"`;
    };

    const rows = piscineros.map((p) =>
      [
        p.id,
        p.intraId,
        p.login,
        p.name,
        p.email,
        p.coalition,
        p.coa_pts,
        p.lvl,
        p.eval_point,
        p.log_time,
        p.last_proyect,
      ]
        .map(escapeCsv)
        .join(",")
    );

    const csvContent = [headers.join(","), ...rows].join("\n");
    triggerFileDownload(csvContent, "piscina-babel.csv", "text/csv;charset=utf-8;");
    reportStatus(`Exportados ${piscineros.length} perfiles en CSV.`);
  }

  return (
    <section className="staff-panel">
      <article className="staff-card">
        <div className="staff-card-header">
          <div>
            <h2 className="staff-card-title">Peces de Babel</h2>
            <p className="staff-card-desc">
              Designa alumnos de la piscina como peces de Babel indicando su login y, si quieres,
              el rango de fechas de acceso a la página.
            </p>
          </div>
          <button
            type="button"
            className="molespov-btn molespov-btn-secondary"
            onClick={() => void fetchBabelUsers(false)}
            disabled={loadingBabelUsers}
          >
            {loadingBabelUsers ? "Actualizando..." : "Actualizar lista"}
          </button>
        </div>

        <form className="staff-form" onSubmit={handleRegisterBabel}>
          <input
            type="text"
            className="staff-input"
            value={babelLogin}
            onChange={(e) => setBabelLogin(e.target.value)}
            placeholder="Login del alumno (ej. mperales)"
            aria-label="Login del alumno"
          />

          <label className="staff-date-field">
            <span className="staff-date-label">Desde</span>
            <input
              type="datetime-local"
              className="staff-input staff-date-input"
              value={accessFrom}
              onChange={(e) => setAccessFrom(e.target.value)}
              aria-label="Acceso desde"
            />
          </label>

          <label className="staff-date-field">
            <span className="staff-date-label">Hasta</span>
            <input
              type="datetime-local"
              className="staff-input staff-date-input"
              value={accessUntil}
              onChange={(e) => setAccessUntil(e.target.value)}
              aria-label="Acceso hasta"
            />
          </label>

          <button
            type="submit"
            className="molespov-btn molespov-btn-primary"
            disabled={submittingBabel}
          >
            {submittingBabel ? "Registrando..." : "Designar pez de Babel"}
          </button>
        </form>

        <div className="staff-babel-list-wrap">
          <div className="staff-babel-list-head">
            <h3 className="staff-babel-list-title">
              Peces de Babel designados ({babelUsers.length})
            </h3>
          </div>

          {babelListError ? (
            <p className="staff-babel-error">{babelListError}</p>
          ) : loadingBabelUsers && babelUsers.length === 0 ? (
            <p className="staff-babel-muted">Cargando peces de Babel designados...</p>
          ) : babelUsers.length === 0 ? (
            <p className="staff-babel-muted">
              Aún no hay alumnos designados como peces de Babel.
            </p>
          ) : (
            <ul className="staff-babel-list">
              {babelUsers.map((user) => (
                <li key={user.id ?? user.login} className="staff-babel-item">
                  <div className="staff-babel-user-main">
                    <span className="staff-babel-login">@{user.login}</span>
                    {user.name && <span className="staff-babel-name">{user.name}</span>}
                  </div>
                  <span className="staff-babel-window">
                    {formatDateRange(user.accessFrom, user.accessUntil)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </article>

      <article className="staff-card">
        <h2 className="staff-card-title">Descargar datos de la piscina</h2>
        <p className="staff-card-desc">
          Descarga los datos actuales de la piscina ({piscineros.length} registros).
        </p>

        <div className="staff-actions">
          <button
            type="button"
            className="molespov-btn molespov-btn-secondary"
            onClick={handleExportJson}
          >
            Descargar JSON
          </button>
          <button
            type="button"
            className="molespov-btn molespov-btn-secondary"
            onClick={handleExportCsv}
          >
            Descargar CSV
          </button>
        </div>
      </article>

      {feedback && (
        <p className="staff-feedback">
          <strong>Estado:</strong> {feedback}
        </p>
      )}
    </section>
  );
}