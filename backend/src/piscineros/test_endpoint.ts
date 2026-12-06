import "dotenv/config";

interface FortyTwoTokenResponse {
  access_token: string;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function getToken(): Promise<string> {
  const clientId = process.env.FORTYTWO_CLIENT_ID;
  const clientSecret = process.env.FORTYTWO_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error("Faltan FORTYTWO_CLIENT_ID o FORTYTWO_CLIENT_SECRET en el entorno");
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
    const text = await res.text();
    throw new Error(`Error pidiendo token (${res.status}): ${text}`);
  }

  const data = (await res.json()) as FortyTwoTokenResponse;
  return data.access_token;
}

async function fetchEndpoint(token: string, rawPathOrUrl: string): Promise<void> {
  const url = rawPathOrUrl.startsWith("http")
    ? new URL(rawPathOrUrl)
    : new URL(
        rawPathOrUrl.startsWith("/")
          ? `https://api.intra.42.fr${rawPathOrUrl}`
          : `https://api.intra.42.fr/${rawPathOrUrl}`
      );

  while (true) {
    const res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (res.status === 429) {
      const retryAfter = Number(res.headers.get("Retry-After") ?? "2");
      console.warn(`[429] Rate limit en ${url.pathname}. Reintentando en ${retryAfter}s...`);
      await sleep(retryAfter * 1000);
      continue;
    }

    const bodyText = await res.text();
    console.log(`\n=== ${res.status} ${url.toString()} ===`);

    if (!res.ok) {
      console.error(bodyText);
      return;
    }

    try {
      const parsed = JSON.parse(bodyText);
      console.log(JSON.stringify(parsed, null, 2));
    } catch {
      console.log(bodyText);
    }
    return;
  }
}

async function main() {
  // Puedes pasar rutas por argumento o dejar endpoints por defecto aquí
  const endpoints =
    process.argv.slice(2).length > 0
      ? process.argv.slice(2)
      : [
          "/v2/users/280541",
          "/v2/users/280541/coalitions_users",
          "/v2/users/280541/locations",
        ];

  const token = await getToken();

  for (const endpoint of endpoints) {
    await fetchEndpoint(token, endpoint);
    await sleep(300);
  }
}

main().catch((err) => {
  console.error("Error en test-42-endpoint:", err);
  process.exitCode = 1;
});