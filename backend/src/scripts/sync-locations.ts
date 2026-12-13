import "dotenv/config";
import { prisma } from "../prisma.js";

interface FortyTwoTokenResponse {
  access_token: string;
}

interface FortyTwoUserLocationProfile {
  id: number;
  login: string;
  location?: string | null;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function getClientCredentialsToken(): Promise<string> {
  const clientId = process.env.FORTYTWO_CLIENT_ID;
  const clientSecret = process.env.FORTYTWO_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error("Faltan FORTYTWO_CLIENT_ID o FORTYTWO_CLIENT_SECRET");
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
    throw new Error(`Error pidiendo token a 42 (${res.status}): ${body}`);
  }

  const data = (await res.json()) as FortyTwoTokenResponse;
  if (!data.access_token) {
    throw new Error("La respuesta del token de 42 no incluye access_token");
  }

  return data.access_token;
}

async function fetchUserLocation(
  token: string,
  user: { id: number; login: string; intraId: number | null }
): Promise<string | null> {
  const identifier =
    typeof user.intraId === "number"
      ? String(user.intraId)
      : encodeURIComponent(user.login);
  const url = `https://api.intra.42.fr/v2/users/${identifier}`;

  while (true) {
    const res = await fetch(url, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (res.status === 429) {
      const retryAfterSec = Number(res.headers.get("Retry-After") ?? "2");
      await sleep(retryAfterSec * 1000);
      continue;
    }

    if (!res.ok) {
      const body = await res.text();
      throw new Error(
        `Error consultando perfil de '${user.login}' (${res.status}): ${body}`
      );
    }

    const data = (await res.json()) as FortyTwoUserLocationProfile;
    const rawLocation = typeof data?.location === "string" ? data.location.trim() : "";

    return rawLocation.length > 0 ? rawLocation : null;
  }
}

async function syncLocations(delayMs = 250): Promise<void> {
  const piscineros = await prisma.piscine_user.findMany({
    select: {
      id: true,
      login: true,
      intraId: true,
      location: true,
    },
    orderBy: {
      login: "asc",
    },
  });

  if (piscineros.length === 0) {
    console.log("No hay piscineros en la base de datos.");
    return;
  }

  const token = await getClientCredentialsToken();
  let updatedCount = 0;

  for (let i = 0; i < piscineros.length; i += 1) {
    const piscinero = piscineros[i];
    const nextLocation = await fetchUserLocation(token, piscinero);

    await prisma.piscine_user.update({
      where: { id: piscinero.id },
      data: { location: nextLocation },
    });

    updatedCount += 1;
    console.log(`[${piscinero.login}] location -> ${nextLocation ?? "null"}`);

    if (delayMs > 0 && i < piscineros.length - 1) {
      await sleep(delayMs);
    }
  }

  console.log(`Localizaciones actualizadas: ${updatedCount}/${piscineros.length}`);
}

syncLocations()
  .catch((err) => {
    console.error("[SYNC LOCATIONS ERROR]", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });