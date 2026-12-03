const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3001";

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

export interface PiscinerosResponse {
  total: number;
  data: Piscinero[];
}

export async function fetchPiscineros(token: string): Promise<PiscinerosResponse> {
  const res = await fetch(`${API_URL}/api/piscineros`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
  });

  if (!res.ok) {
    const errBody = await res.json().catch(() => ({}));
    throw new Error(errBody.error || `Error ${res.status} al obtener piscineros`);
  }

  return (await res.json()) as PiscinerosResponse;
}