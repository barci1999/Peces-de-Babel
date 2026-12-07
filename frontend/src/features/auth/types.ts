export interface AuthUser {
  userId?: number;
  id?: number;
  login: string;
  role?: string;
  staff?: boolean;
}

export interface MeResponse {
  authenticated?: boolean;
  user?: AuthUser;
}

export interface AuthActionResult {
  ok: boolean;
  message: string;
}