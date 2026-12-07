import { API_URL } from "../../config/env";

export const FALLBACK_AVATAR_URL =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48">
      <rect width="48" height="48" rx="24" fill="#27272a"/>
      <text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#f4f4f5" font-family="system-ui, sans-serif" font-size="16" font-weight="600">42</text>
    </svg>`
  );

export function getPiscineroAvatarUrl(piscinero: Pick<Piscinero, "id" | "avatarUrl">): string {
  return piscinero.avatarUrl && piscinero.avatarUrl.trim()
    ? `${API_URL}/api/piscineros/${piscinero.id}/avatar`
    : FALLBACK_AVATAR_URL;
}

export interface ProjectGradeItem {
  name: string;
  mark: number | null;
}

export interface Piscinero {
  id: number;
  intraId: number | null;
  login: string;
  name: string;
  email: string | null;
  avatarUrl: string | null;
  coalitionAvatarUrl?: string | null; // ajusta el nombre si en tu modelo/API es distinto
  lvl: number | null;
  eval_point: number | null;
  coalition: string | null;
  coa_pts: number | null;
  last_proyect: ProjectGradeItem | string | null;
  log_time: number | null;
  exams: Array<ProjectGradeItem | number> | null;
  proyects_list: Array<ProjectGradeItem | string> | null;
}