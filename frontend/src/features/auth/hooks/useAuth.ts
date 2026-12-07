import { useCallback, useEffect, useState } from "react";
import { TOKEN_KEY } from "../../../config/env";
import { fetchMe, logoutRequest } from "../api/auth.api";
import type { AuthActionResult } from "../types";

interface UseAuthOptions {
  onAfterLogout?: () => void;
}

export function useAuth(options?: UseAuthOptions) {
  const [token, setToken] = useState<string>(() => localStorage.getItem(TOKEN_KEY) || "");
  const [statusMessage, setStatusMessage] = useState<string>("Listo para probar.");

  useEffect(() => {
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const urlToken = hashParams.get("token");

    if (urlToken) {
      localStorage.setItem(TOKEN_KEY, urlToken);
      setToken(urlToken);
      window.history.replaceState({}, document.title, window.location.pathname);
      setStatusMessage("Token capturado desde la URL y guardado en localStorage.");
    }
  }, []);

  const saveManualToken = useCallback(() => {
    const clean = token.trim();
    if (!clean) {
      localStorage.removeItem(TOKEN_KEY);
      setStatusMessage("Token vacío eliminado de localStorage.");
      return;
    }
    localStorage.setItem(TOKEN_KEY, clean);
    setStatusMessage("Token guardado en localStorage.");
  }, [token]);

  const testProtectedRoute = useCallback(async (): Promise<AuthActionResult> => {
    if (!token) {
      const msg = "No hay token en localStorage. Inicia sesión o pega un JWT.";
      setStatusMessage(msg);
      return { ok: false, message: msg };
    }

    try {
      const { status, data } = await fetchMe(token);
      const msg = `GET /api/me -> HTTP ${status}\n${JSON.stringify(data, null, 2)}`;
      setStatusMessage(msg);
      return { ok: status >= 200 && status < 300, message: msg };
    } catch (err) {
      const msg = `Error al conectar con el backend: ${String(err)}`;
      setStatusMessage(msg);
      return { ok: false, message: msg };
    }
  }, [token]);

  const logout = useCallback(async (): Promise<AuthActionResult> => {
    let backendInfo = "Sin llamada al backend (no había token)";

    if (token) {
      try {
        backendInfo = await logoutRequest(token);
      } catch (err) {
        backendInfo = `Error llamando a POST /auth/logout: ${String(err)}`;
      }
    }

    localStorage.removeItem(TOKEN_KEY);
    setToken("");
    options?.onAfterLogout?.();

    const msg = `Logout completado y token borrado.\n${backendInfo}`;
    setStatusMessage(msg);
    return { ok: true, message: msg };
  }, [token, options]);

  return {
    token,
    setToken,
    statusMessage,
    setStatusMessage,
    saveManualToken,
    testProtectedRoute,
    logout,
  };
}