import { prisma } from "../prisma.js";

interface FortyTwoTokenResponse {
  access_token: string;
}

interface FortyTwoUserLocationResponse {
  id: number;
  login?: string;
  location?: string | null;
}

export type PiscinerosLocationsMap = Record<string, string>;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function getClientCredentialsToken(): Promise<string> {
  const clientId = process.env.FORTYTWO_CLIENT_ID;
  const clientSecret = process.env.FORTYTWO_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error("Missing FORTYTWO_CLIENT_ID or FORTYTWO_CLIENT_SECRET");
  }

  const res = await fetch("https://api.intra.42.fr/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: clientId,
      client_secret: clientSecret,
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`42 token request failed (${res.status}): ${body}`);
  }

  const data = (await res.json()) as FortyTwoTokenResponse;
  if (!data.access_token) {
    throw new Error("42 token response did not contain access_token");
  }

  return data.access_token;
}

async function fetchSingleUserLocation(
  token: string,
  intraId: number
): Promise<string> {
  const url = `https://api.intra.42.fr/v2/users/${intraId}`;

  while (true) {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (res.status === 429) {
      const retryAfter = Number(res.headers.get("Retry-After") ?? "2");
      await sleep(retryAfter * 1000);
      continue;
    }

    if (!res.ok) {
      return "unavailable";
    }

    const data = (await res.json()) as FortyTwoUserLocationResponse;
    const loc = typeof data?.location === "string" ? data.location.trim() : "";
    console.log(data.login)

    return loc.length > 0 ? loc : "unavailable";
  }
}

export async function getPiscinerosLocationsMap(
  delayMs = 250
): Promise<PiscinerosLocationsMap> {
  const users = await prisma.piscine_user.findMany({
    select: {
      login: true,
      intraId: true,
    },
    orderBy: {
      login: "asc",
    },
  });

  const result: PiscinerosLocationsMap = {};
  const usersWithIntraId = users.filter(
    (u): u is { login: string; intraId: number } => typeof u.intraId === "number"
  );

  if (usersWithIntraId.length === 0) {
    return result;
  }

  const token = await getClientCredentialsToken();

  for (let i = 0; i < usersWithIntraId.length; i += 1) {
    const user = usersWithIntraId[i];
    result[user.login] = await fetchSingleUserLocation(token, user.intraId);

    if (delayMs > 0 && i < usersWithIntraId.length - 1) {
      await sleep(delayMs);
    }
  }
  return result;
}