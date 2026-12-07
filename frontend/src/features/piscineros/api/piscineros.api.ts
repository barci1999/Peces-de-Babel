import { API_URL } from "../../../config/env";
import type { Piscinero, PiscinerosResponse } from "../types";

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

export async function fetchPiscineroById(id: number, token: string): Promise<Piscinero> {
  const res = await fetch(`${API_URL}/api/piscineros/${id}`, {
    method: "GET",
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  const body = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(body.error || `No se pudo cargar el detalle (HTTP ${res.status})`);
  }

  return (body.data ?? body) as Piscinero;
}