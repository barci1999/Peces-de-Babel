import { useEffect, useState } from "react";
import { API_URL } from "../../../config/env";
import { FALLBACK_AVATAR_URL } from "../types";
import type { Piscinero, ProjectGradeItem } from "../types";
import "./PiscineroCard.css";

interface PiscineroCardProps {
  piscinero: Piscinero;
  onSelect: (piscinero: Piscinero) => void;
}

function getLastProjectLabel(raw: Piscinero["last_proyect"]): string | null {
  if (!raw) return null;
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    return trimmed || null;
  }
  if (
    typeof raw === "object" &&
    "name" in raw &&
    typeof (raw as ProjectGradeItem).name === "string"
  ) {
    const item = raw as ProjectGradeItem;
    const base = item.name.trim();
    if (!base) return null;
    return typeof item.mark === "number" ? `${base} (${item.mark}%)` : base;
  }
  return null;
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

export function PiscineroCard({ piscinero: p, onSelect }: PiscineroCardProps) {
  const lastProjectLabel = getLastProjectLabel(p.last_proyect);
  const locationLabel = getLocationLabel(p);
  const isConnected = locationLabel !== "unavailable";
  const hasCoalitionLogo = Boolean(p.coalitionAvatarUrl && p.coalitionAvatarUrl.trim());
  const [coaLogoError, setCoaLogoError] = useState(false);

  useEffect(() => {
    setCoaLogoError(false);
  }, [p.id, p.coalitionAvatarUrl]);

  return (
    <article
      className={`piscinero-card ${isConnected ? "is-connected" : "is-disconnected"}`}
      role="button"
      tabIndex={0}
      onClick={() => onSelect(p)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect(p);
        }
      }}
    >
      <div className="piscinero-card-header">
        <div className="piscinero-card-user">
          <div className="piscinero-card-avatar-ring">
            <img
              className="piscinero-card-avatar"
              src={
                p.avatarUrl && p.avatarUrl.trim()
                  ? `${API_URL}/api/piscineros/${p.id}/avatar`
                  : FALLBACK_AVATAR_URL
              }
              alt={`Avatar de ${p.login}`}
              onError={(e) => {
                const target = e.currentTarget;
                if (target.dataset.fallbackApplied) return;
                target.dataset.fallbackApplied = "true";
                target.src = FALLBACK_AVATAR_URL;
              }}
            />
          </div>
          <div className="piscinero-card-names">
            <h3 className="piscinero-card-title">{p.name}</h3>
            <p className="piscinero-card-login">@{p.login}</p>
          </div>
        </div>

        <div className="piscinero-card-coa">
          {hasCoalitionLogo && !coaLogoError && (
            <img
              src={p.coalitionAvatarUrl!.trim()}
              alt={`Coalición ${p.coalition ?? ""}`.trim()}
              className="piscinero-card-coa-logo"
              referrerPolicy="no-referrer"
              onError={() => setCoaLogoError(true)}
            />
          )}
          <div className="piscinero-card-coa-pts">
            {p.coa_pts !== null ? `${p.coa_pts} pts` : "-"}
          </div>
        </div>
      </div>

      <div className="piscinero-card-stats">
        <div className="piscinero-stat-box">
          <div className="piscinero-stat-label">Nivel</div>
          <strong className="piscinero-stat-value">
            {p.lvl !== null ? p.lvl.toFixed(2) : "-"}
          </strong>
        </div>
        <div className="piscinero-stat-box">
          <div className="piscinero-stat-label">Eval. pts</div>
          <strong className="piscinero-stat-value">{p.eval_point ?? "-"}</strong>
        </div>
        <div className="piscinero-stat-box">
          <div className="piscinero-stat-label">Horas log</div>
          <strong className="piscinero-stat-value">
            {p.log_time !== null ? `${p.log_time}h` : "-"}
          </strong>
        </div>
      </div>

      <div className="piscinero-card-location">
        <span className="piscinero-card-footer-label">Puesto:</span>
        <span
          className={`piscinero-card-location-value ${
            isConnected ? "is-connected" : "is-unavailable"
          }`}
        >
          {locationLabel}
        </span>
      </div>

      {lastProjectLabel && (
        <div className="piscinero-card-footer">
          <span className="piscinero-card-footer-label">Último proyecto:</span>
          <span className="piscinero-card-footer-value">{lastProjectLabel}</span>
        </div>
      )}
    </article>
  );
}