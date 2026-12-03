export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3001";
export const TOKEN_KEY = "babel_jwt";

export const FALLBACK_AVATAR_URL =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48">
      <rect width="48" height="48" rx="24" fill="#27272a"/>
      <text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#f4f4f5" font-family="system-ui, sans-serif" font-size="16" font-weight="600">42</text>
    </svg>`
  );

export interface Piscinero {
  id: number;
  intraId: number | null;
  login: string;
  name: string;
  email: string | null;
  avatarUrl: string | null;
  lvl: number | null;
  eval_point: number | null;
  coalition: string | null;
  coa_pts: number | null;
  last_proyect: string | null;
  log_time: number | null;
  exam_pts: number[];
  proyects_list: string[];
}