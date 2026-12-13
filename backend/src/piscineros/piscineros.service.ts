import { prisma } from "../prisma.js";

const AVATAR_FALLBACK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48">
  <rect width="48" height="48" rx="24" fill="#27272a"/>
  <text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#f4f4f5" font-family="system-ui, sans-serif" font-size="16" font-weight="600">42</text>
</svg>`;

let cachedFortyTwoToken: { token: string; expiresAt: number } | null = null;

export async function getFortyTwoAppToken(): Promise<string | null> {
  const now = Date.now();
  if (cachedFortyTwoToken && now < cachedFortyTwoToken.expiresAt - 10_000) {
    return cachedFortyTwoToken.token;
  }

  const clientId = process.env.FORTYTWO_CLIENT_ID;
  const clientSecret = process.env.FORTYTWO_CLIENT_SECRET;
  if (!clientId || !clientSecret) return null;

  try {
    const res = await fetch("https://api.intra.42.fr/oauth/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_id: clientId,
        client_secret: clientSecret,
      }),
    });

    if (!res.ok) return null;

    const data = await res.json();
    if (typeof data.access_token !== "string" || !data.access_token) {
      return null;
    }

    const expiresInMs =
      typeof data.expires_in === "number" ? data.expires_in * 1000 : 3600 * 1000;

    cachedFortyTwoToken = {
      token: data.access_token,
      expiresAt: now + expiresInMs,
    };

    return cachedFortyTwoToken.token;
  } catch {
    return null;
  }
}

export function getAvatarFallbackSvg(): string {
  return AVATAR_FALLBACK_SVG;
}

export async function listPiscineros() {
  return prisma.piscine_user.findMany({
    orderBy: [{ lvl: "desc" }, { login: "asc" }],
  });
}

export async function findPiscineroById(id: number) {
  return prisma.piscine_user.findUnique({
    where: { id },
  });
}

export async function findPiscineroAvatarSource(id: number) {
  return prisma.piscine_user.findUnique({
    where: { id },
    select: { id: true, login: true, avatarUrl: true },
  });
}