import { API_URL } from "../../../config/env";
import type { MeResponse } from "../types";

export async function fetchMe(token: string): Promise<{ status: number; data: MeResponse }> {
  const res = await fetch(`${API_URL}/api/me`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const data = (await res.json().catch(() => ({}))) as MeResponse;
  return { status: res.status, data };
}

export async function logoutRequest(token: string): Promise<string> {
  const res = await fetch(`${API_URL}/auth/logout`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  const body = await res.json().catch(() => ({}));
  return `POST /auth/logout -> HTTP ${res.status} (${JSON.stringify(body)})`;
}