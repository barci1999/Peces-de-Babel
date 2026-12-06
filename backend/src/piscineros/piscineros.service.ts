import { prisma } from "../prisma.js";

interface FortyTwoTokenResponse {
  access_token: string;
  expires_in?: number;
}

interface FortyTwoUser {
  id: number;
  login: string;
  email?: string | null;
  usual_full_name?: string | null;
  displayname?: string | null;
  image?: {
    link?: string | null;
    versions?: {
      medium?: string | null;
    } | null;
  } | null;
  correction_point?: number | null;
  pool_month?: string | null;
  pool_year?: string | null;
  cursus_users?: Array<{
    level?: number;
    cursus?: { slug?: string; name?: string };
  }>;
  projects_users?: Array<{
    updated_at?: string;
    final_mark?: number | null;
    "validated?"?: boolean;
    project?: { name?: string; slug?: string };
  }>;
}

interface FortyTwoCoalitionUser {
  id?: number;
  coalition_id?: number;
  user_id?: number;
  score?: number | null;
  points?: number | null;
  updated_at?: string;
  created_at?: string;
  coalition?: {
    id?: number;
    name?: string | null;
    slug?: string | null;
    score?: number | null;
  } | null;
}

type FortyTwoLocationsStats = Record<string, string>;

export interface SyncPiscinerosOptions {
  campusId?: number;
  poolMonth?: string;
  poolYear?: string;
  pageSize?: number;
  delayMsBetweenPages?: number;
  delayMsBetweenDetails?: number;
  logFullUser?: boolean;
}

const COALITION_NAMES_BY_ID: Record<number, string> = {
  555: "Corvus",
  556: "Volans",
  553: "Cassiopeia",
};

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

async function fetchPiscineUsersPage(
  token: string,
  page: number,
  options: SyncPiscinerosOptions
): Promise<FortyTwoUser[]> {
  const url = new URL("https://api.intra.42.fr/v2/users");
  url.searchParams.set("page[number]", String(page));
  url.searchParams.set("page[size]", String(options.pageSize ?? 100));

  if (options.campusId) {
    url.searchParams.set("filter[primary_campus_id]", String(options.campusId));
  }
  if (options.poolMonth) {
    url.searchParams.set("filter[pool_month]", options.poolMonth);
  }
  if (options.poolYear) {
    url.searchParams.set("filter[pool_year]", options.poolYear);
  }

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
      const body = await res.text();
      throw new Error(`42 users fetch failed on page ${page} (${res.status}): ${body}`);
    }

    return (await res.json()) as FortyTwoUser[];
  }
}

async function fetchUserDetail(token: string, intraId: number): Promise<FortyTwoUser> {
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
      const body = await res.text();
      throw new Error(`42 user detail failed for intraId ${intraId} (${res.status}): ${body}`);
    }

    return (await res.json()) as FortyTwoUser;
  }
}

async function fetchUserCoalitions(
  token: string,
  intraId: number
): Promise<FortyTwoCoalitionUser[]> {
  const url = `https://api.intra.42.fr/v2/users/${intraId}/coalitions_users`;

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
      const body = await res.text();
      throw new Error(
        `42 coalitions_users fetch failed for intraId ${intraId} (${res.status}): ${body}`
      );
    }

    const raw = await res.json();
    return Array.isArray(raw) ? (raw as FortyTwoCoalitionUser[]) : [];
  }
}

async function fetchUserLocationsStats(
  token: string,
  intraId: number
): Promise<FortyTwoLocationsStats> {
  const url = `https://api.intra.42.fr/v2/users/${intraId}/locations_stats`;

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
      const body = await res.text();
      throw new Error(
        `42 locations_stats fetch failed for intraId ${intraId} (${res.status}): ${body}`
      );
    }

    const raw = await res.json();
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return {};
    }
    return raw as FortyTwoLocationsStats;
  }
}

function durationStringToSeconds(durationStr: string): number {
  // Formato esperado: "HH:MM:SS.ffffff" o "HH:MM:SS"
  const parts = durationStr.trim().split(":");
  if (parts.length < 3) return 0;

  const hours = Number(parts[0]);
  const minutes = Number(parts[1]);
  const seconds = Number(parts[2]);

  if (Number.isNaN(hours) || Number.isNaN(minutes) || Number.isNaN(seconds)) {
    return 0;
  }

  return hours * 3600 + minutes * 60 + seconds;
}

function getTodayDateKey(): string {
  // Fecha local YYYY-MM-DD hasta el día de hoy
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function extractTotalLogHours(stats: FortyTwoLocationsStats): number {
  const todayKey = getTodayDateKey();
  let totalSeconds = 0;

  for (const [dateKey, duration] of Object.entries(stats)) {
    if (typeof duration !== "string") continue;
    // Considera solo fechas hasta hoy inclusive
    if (dateKey <= todayKey) {
      totalSeconds += durationStringToSeconds(duration);
    }
  }

  const totalHours = totalSeconds / 3600;
  return Math.round(totalHours * 100) / 100;
}

function extractCoalitionInfo(coalitionsUsers: FortyTwoCoalitionUser[]): {
  coalition: string | null;
  coaPts: number | null;
} {
  if (!Array.isArray(coalitionsUsers) || coalitionsUsers.length === 0) {
    return { coalition: null, coaPts: null };
  }

  const sorted = [...coalitionsUsers].sort((a, b) => {
    const da = a.updated_at ? Date.parse(a.updated_at) : a.created_at ? Date.parse(a.created_at) : 0;
    const db = b.updated_at ? Date.parse(b.updated_at) : b.created_at ? Date.parse(b.created_at) : 0;
    return db - da;
  });

  const primary = sorted[0];
  const coalitionId = primary?.coalition_id ?? primary?.coalition?.id;

  const coalitionName =
    typeof coalitionId === "number" && COALITION_NAMES_BY_ID[coalitionId]
      ? COALITION_NAMES_BY_ID[coalitionId]
      : typeof primary?.coalition?.name === "string" && primary.coalition.name.trim().length > 0
        ? primary.coalition.name.trim()
        : typeof primary?.coalition?.slug === "string" && primary.coalition.slug.trim().length > 0
          ? primary.coalition.slug.trim()
          : null;

  const rawPts =
    typeof primary?.score === "number"
      ? primary.score
      : typeof primary?.points === "number"
        ? primary.points
        : null;

  const coaPts = rawPts !== null ? Math.round(rawPts) : null;

  return { coalition: coalitionName, coaPts };
}

function extractLevel(user: FortyTwoUser): number | null {
  if (!Array.isArray(user.cursus_users) || user.cursus_users.length === 0) {
    return null;
  }
  const piscineCursus = user.cursus_users.find(
    (c) =>
      c.cursus?.slug?.includes("piscine") ||
      c.cursus?.name?.toLowerCase().includes("piscine")
  );
  const target = piscineCursus ?? user.cursus_users[user.cursus_users.length - 1];
  if (typeof target?.level !== "number" || Number.isNaN(target.level)) {
    return null;
  }
  return Math.round(target.level * 100) / 100;
}

function extractProjects(user: FortyTwoUser): {
  lastProject: string | null;
  projectsList: string[];
  examPts: number[];
} {
  const list = Array.isArray(user.projects_users) ? [...user.projects_users] : [];
  list.sort((a, b) => {
    const da = a.updated_at ? Date.parse(a.updated_at) : 0;
    const db = b.updated_at ? Date.parse(b.updated_at) : 0;
    return db - da;
  });

  const projectsList = list
    .map((p) => p.project?.name)
    .filter((name): name is string => Boolean(name));

  const lastProject = projectsList[0] ?? null;

  const examPts = list
    .filter((p) => {
      const slug = p.project?.slug?.toLowerCase() ?? "";
      const name = p.project?.name?.toLowerCase() ?? "";
      return (slug.includes("exam") || name.includes("exam")) && typeof p.final_mark === "number";
    })
    .map((p) => p.final_mark as number);

  return { lastProject, projectsList, examPts };
}

export async function syncPiscinerosFromFortyTwo(options: SyncPiscinerosOptions = {}) {
  const token = await getClientCredentialsToken();
  const pageSize = options.pageSize ?? 100;
  const pageDelayMs = options.delayMsBetweenPages ?? 400;
  const detailDelayMs = options.delayMsBetweenDetails ?? 300;
  const shouldLogFullUser = options.logFullUser ?? false;

  // Fase 1: recolectar todos los intraId recorriendo las páginas del listado
  let page = 1;
  const collectedIds: number[] = [];

  while (true) {
    const users = await fetchPiscineUsersPage(token, page, options);
    if (users.length === 0) {
      break;
    }

    for (const u of users) {
      if (typeof u.id === "number") {
        collectedIds.push(u.id);
      }
    }

    if (users.length < pageSize) {
      break;
    }

    page += 1;
    if (pageDelayMs > 0) {
      await sleep(pageDelayMs);
    }
  }

  const uniqueIntraIds = Array.from(new Set(collectedIds));

  // Fase 2: consultar detalle + coaliciones + locations_stats y hacer upsert en BD
  let totalSynced = 0;

  for (const intraId of uniqueIntraIds) {
    const fullUser = await fetchUserDetail(token, intraId);
    if (detailDelayMs > 0) {
      await sleep(detailDelayMs);
    }

    const coalitionsUsers = await fetchUserCoalitions(token, intraId);
    if (detailDelayMs > 0) {
      await sleep(detailDelayMs);
    }

    const locationsStats = await fetchUserLocationsStats(token, intraId);

    const login = String(fullUser.login);
    const name = (fullUser.usual_full_name || fullUser.displayname || login).trim();
    const email =
      typeof fullUser.email === "string" && fullUser.email.trim().length > 0
        ? fullUser.email.trim()
        : null;
    const avatarUrl = fullUser.image?.versions?.medium ?? fullUser.image?.link ?? null;
    const lvl = extractLevel(fullUser);
    const evalPoint =
      typeof fullUser.correction_point === "number" ? fullUser.correction_point : null;
    const { lastProject, projectsList, examPts } = extractProjects(fullUser);
    const { coalition, coaPts } = extractCoalitionInfo(coalitionsUsers);
    const logTimeHours = extractTotalLogHours(locationsStats);

    // if (shouldLogFullUser) {
    //   console.log(`[42 /v2/users/${intraId}] userData:`, JSON.stringify(fullUser, null, 2));
    //   console.log(
    //     `[42 /v2/users/${intraId}/coalitions_users]:`,
    //     JSON.stringify(coalitionsUsers, null, 2)
    //   );
    //   console.log(
    //     `[42 /v2/users/${intraId}/locations_stats]:`,
    //     JSON.stringify(locationsStats, null, 2)
    //   );
    // }
    console.log(login)

    const mappedData = {
      intraId: Number(fullUser.id),
      login,
      name,
      email,
      avatarUrl,
      lvl,
      eval_point: evalPoint,
      coalition,
      coa_pts: coaPts,
      last_proyect: lastProject,
      exam_pts: examPts,
      proyects_list: projectsList,
      // Asegúrate de tener `log_time Float?` en prisma/schema.prisma para guardar horas decimales
      log_time: logTimeHours,
    };

    await prisma.piscine_user.upsert({
      where: { intraId: Number(fullUser.id) },
      update: mappedData,
      create: mappedData,
    });

    totalSynced += 1;

    if (detailDelayMs > 0) {
      await sleep(detailDelayMs);
    }
  }

  return {
    totalFound: uniqueIntraIds.length,
    totalSynced,
    pagesProcessed: page,
  };
}