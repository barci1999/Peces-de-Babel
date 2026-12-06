import { useCallback, useMemo, useState } from "react";
import { fetchPiscineros } from "../api/piscineros.api";
import type { Piscinero } from "../types";

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function usePiscineros(token: string) {
  const [piscineros, setPiscineros] = useState<Piscinero[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>("");

  const filteredPiscineros = useMemo(() => {
    const query = normalizeText(searchQuery);
    if (!query) return piscineros;

    return piscineros.filter((p) => {
      const loginMatch = normalizeText(p.login).includes(query);
      const nameMatch = normalizeText(p.name).includes(query);
      return loginMatch || nameMatch;
    });
  }, [piscineros, searchQuery]);

  const loadPiscineros = useCallback(async () => {
    if (!token) {
      return {
        ok: false as const,
        message: "No hay token en localStorage. Inicia sesión o pega un JWT.",
      };
    }

    setLoading(true);
    try {
      const response = await fetchPiscineros(token);
      const list = Array.isArray(response.data) ? response.data : [];
      setPiscineros(list);
      setSearchQuery("");
      return {
        ok: true as const,
        message: `GET /api/piscineros -> HTTP 200 (${list.length} perfiles)`,
      };
    } catch (err) {
      return {
        ok: false as const,
        message: `Error al cargar piscineros: ${String(err)}`,
      };
    } finally {
      setLoading(false);
    }
  }, [token]);

  const resetPiscineros = useCallback(() => {
    setPiscineros([]);
    setSearchQuery("");
  }, []);

  return {
    piscineros,
    filteredPiscineros,
    loading,
    searchQuery,
    setSearchQuery,
    loadPiscineros,
    resetPiscineros,
  };
}