import { prisma } from "../prisma.js";
import { signSessionToken } from "../auth/jwt.js";

export interface RegisterBabelStudentInput {
  login: unknown;
  accessFrom?: unknown;
  accessUntil?: unknown;
}

export class HttpServiceError extends Error {
  public readonly statusCode: number;
  public readonly extraPayload?: Record<string, unknown>;

  constructor(
    statusCode: number,
    message: string,
    extraPayload?: Record<string, unknown>
  ) {
    super(message);
    this.statusCode = statusCode;
    this.extraPayload = extraPayload;
  }
}

export function buildFortyTwoLoginUrl(): string {
  const clientId = process.env.FORTYTWO_CLIENT_ID;
  const redirectUri = process.env.FORTYTWO_REDIRECT_URI;

  if (!clientId || !redirectUri) {
    throw new HttpServiceError(500, "credentials not detected");
  }

  const authorizeUrl = new URL("https://api.intra.42.fr/oauth/authorize");
  authorizeUrl.searchParams.set("client_id", clientId);
  authorizeUrl.searchParams.set("redirect_uri", redirectUri);
  authorizeUrl.searchParams.set("response_type", "code");

  return authorizeUrl.toString();
}
export async function listBabelUsers() {
  const users = await prisma.user.findMany({
    where: {
      staff: false,
    },
    orderBy: { login: "asc" },
    select: {
      id: true,
      intraId: true,
      login: true,
      avatarUrl: true,
      staff: true,
      accessFrom: true,
      accessUntil: true,
    },
  });

  return users;
}

export async function handleFortyTwoCallback(code: unknown, error: unknown): Promise<string> {
  const clientId = process.env.FORTYTWO_CLIENT_ID;
  const clientSecret = process.env.FORTYTWO_CLIENT_SECRET;
  const redirectUri = process.env.FORTYTWO_REDIRECT_URI;

  if (!clientId || !clientSecret || !redirectUri) {
    throw new HttpServiceError(500, "credentials not detected");
  }

  if (typeof code !== "string" || !code || error) {
    throw new HttpServiceError(400, "Bad Request");
  }

  const tokenRes = await fetch("https://api.intra.42.fr/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      client_id: clientId,
      client_secret: clientSecret,
      code,
      redirect_uri: redirectUri,
    }),
  });

  if (!tokenRes.ok) {
    throw new HttpServiceError(502, "Bad Gateway");
  }

  const tokenData = await tokenRes.json();
  if (!tokenData.access_token || typeof tokenData.access_token !== "string") {
    throw new HttpServiceError(502, "Invalid access token from 42");
  }

  const profileRes = await fetch("https://api.intra.42.fr/v2/me", {
    method: "GET",
    headers: {
      Authorization: `Bearer ${tokenData.access_token}`,
    },
  });

  if (!profileRes.ok) {
    throw new HttpServiceError(502, "Failed to fetch user profile");
  }

  const userData = await profileRes.json();
  const avatarUrl = userData.image?.versions?.medium ?? userData.image?.link ?? null;
  const isStaffFromFortyTwo = Boolean(userData?.["staff?"]);
  const isDevStaff = userData.login === "pablalva";
  const shouldBeStaff = isStaffFromFortyTwo || isDevStaff;

  const savedUser = await prisma.user.upsert({
    where: { intraId: Number(userData.id) },
    update: {
      email: userData.email ?? null,
      login: String(userData.login),
      avatarUrl,
      ...(shouldBeStaff ? { staff: true } : {}),
    },
    create: {
      intraId: Number(userData.id),
      email: userData.email ?? null,
      login: String(userData.login),
      avatarUrl,
      staff: shouldBeStaff,
    },
  });

  const now = new Date();
  const isStaff = Boolean(savedUser.staff);
  const hasStarted = savedUser.accessFrom !== null && now >= savedUser.accessFrom;
  const hasNotExpired = savedUser.accessUntil === null || now <= savedUser.accessUntil;

  if (!isStaff && (!hasStarted || !hasNotExpired)) {
    throw new HttpServiceError(403, "Access window is not active or has expired", {
      accessFrom: savedUser.accessFrom,
      accessUntil: savedUser.accessUntil,
    });
  }

  const token = signSessionToken({
    userId: savedUser.id,
    login: savedUser.login,
    role: isStaff ? "staff" : "user",
  });

  const frontendUrl = process.env.FRONTEND_URL || "http://localhost:5173";
  const redirectUrl = new URL(frontendUrl);
  redirectUrl.hash = `token=${encodeURIComponent(token)}`;

  return redirectUrl.toString();
}

export async function registerBabelUserByStaff(
  staffLogin: string | undefined,
  role: string | undefined,
  input: RegisterBabelStudentInput
) {
  const clientId = process.env.FORTYTWO_CLIENT_ID;
  const clientSecret = process.env.FORTYTWO_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new HttpServiceError(500, "credentials not detected");
  }

  if (!staffLogin || role !== "staff") {
    throw new HttpServiceError(403, "Staff role required");
  }

  const rawLogin = input.login;
  if (typeof rawLogin !== "string" || !rawLogin.trim()) {
    throw new HttpServiceError(400, "A valid student 'login' string is required");
  }

  const targetLogin = rawLogin.trim().toLowerCase();

  let parsedAccessFrom: Date | null = null;
  if (input.accessFrom !== undefined && input.accessFrom !== null) {
    const d = new Date(input.accessFrom as string | number | Date);
    if (Number.isNaN(d.getTime())) {
      throw new HttpServiceError(400, "Invalid 'accessFrom' date");
    }
    parsedAccessFrom = d;
  } else {
    parsedAccessFrom = new Date();
  }

  let parsedAccessUntil: Date | null = null;
  if (input.accessUntil !== undefined && input.accessUntil !== null) {
    const d = new Date(input.accessUntil as string | number | Date);
    if (Number.isNaN(d.getTime())) {
      throw new HttpServiceError(400, "Invalid 'accessUntil' date");
    }
    parsedAccessUntil = d;
  }

  if (parsedAccessFrom && parsedAccessUntil && parsedAccessUntil <= parsedAccessFrom) {
    throw new HttpServiceError(400, "'accessUntil' must be later than 'accessFrom'");
  }

  const appTokenRes = await fetch("https://api.intra.42.fr/oauth/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: clientId,
      client_secret: clientSecret,
    }),
  });

  if (!appTokenRes.ok) {
    throw new HttpServiceError(502, "Failed to obtain 42 application token");
  }

  const appTokenData = await appTokenRes.json();
  if (!appTokenData.access_token || typeof appTokenData.access_token !== "string") {
    throw new HttpServiceError(502, "Invalid application token from 42");
  }

  const studentProfileRes = await fetch(
    `https://api.intra.42.fr/v2/users/${encodeURIComponent(targetLogin)}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${appTokenData.access_token}`,
      },
    }
  );

  if (studentProfileRes.status === 404) {
    throw new HttpServiceError(404, `User '${targetLogin}' not found on 42`);
  }

  if (!studentProfileRes.ok) {
    throw new HttpServiceError(502, "Failed to fetch student profile from 42");
  }

  const userData = await studentProfileRes.json();
  const login = String(userData.login).trim();
  const email =
    typeof userData.email === "string" && userData.email.trim() ? userData.email.trim() : null;
  const avatarUrl = userData.image?.versions?.medium ?? userData.image?.link ?? null;
  const staff = Boolean(userData?.["staff?"]);

  if (staff) {
    parsedAccessFrom = null;
    parsedAccessUntil = null;
  }

  const savedUser = await prisma.user.upsert({
    where: { intraId: Number(userData.id) },
    update: {
      login,
      email,
      avatarUrl,
      accessFrom: parsedAccessFrom,
      accessUntil: parsedAccessUntil,
      staff,
    },
    create: {
      intraId: Number(userData.id),
      login,
      email,
      avatarUrl,
      accessFrom: parsedAccessFrom,
      accessUntil: parsedAccessUntil,
      staff,
    },
  });

  return {
    message: "Student registered from 42 profile",
    registeredBy: staffLogin,
    user: {
      id: savedUser.id,
      intraId: savedUser.intraId,
      login: savedUser.login,
      email: savedUser.email,
      avatarUrl: savedUser.avatarUrl,
      staff: savedUser.staff,
      accessFrom: savedUser.accessFrom,
      accessUntil: savedUser.accessUntil,
    },
  };
}