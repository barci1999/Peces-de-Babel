import { API_URL } from "../../../config/env";
import { FALLBACK_AVATAR_URL } from "../types";
import type { Piscinero } from "../types";
import "./PiscineroCard.css";

interface PiscineroCardProps {
  piscinero: Piscinero;
  onSelect: (piscinero: Piscinero) => void;
}

export function PiscineroCard({ piscinero: p, onSelect }: PiscineroCardProps) {
  return (
    <article
      className="piscinero-card"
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
          <div className="piscinero-card-coa-name">
            <strong>{p.coalition ?? "Sin coalición"}</strong>
          </div>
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
    </article>
  );
}