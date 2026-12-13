import { Router, type Response } from "express";
import { requireAuth, type AuthenticatedRequest } from "../auth/requireAuth.js";
import {
  createObservation,
  listObservationsByPiscinero,
  ObservationError,
} from "./observations.service.js";

export const observationsRouter = Router();

function handleObservationError(res: Response, err: unknown, fallback: string) {
  if (err instanceof ObservationError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  const message = err instanceof Error ? err.message : fallback;
  res.status(500).json({ error: message });
}

observationsRouter.get(
  "/piscinero/:piscineUserId",
  requireAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    const piscineUserId = Number(req.params.piscineUserId);
    if (!Number.isInteger(piscineUserId) || piscineUserId <= 0) {
      res.status(400).json({ error: "ID de piscinero inválido" });
      return;
    }

    try {
      const data = await listObservationsByPiscinero(piscineUserId);
      res.status(200).json({ total: data.length, data });
    } catch (err) {
      handleObservationError(res, err, "Error al obtener las observaciones");
    }
  }
);

observationsRouter.post(
  "/",
  requireAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    const authorId = Number(req.authUser?.userId);
    if (!Number.isInteger(authorId) || authorId <= 0) {
      res.status(401).json({ error: "Usuario no autenticado o ID inválido" });
      return;
    }

    const piscineUserId = Number(req.body?.piscineUserId);
    if (!Number.isInteger(piscineUserId) || piscineUserId <= 0) {
      res.status(400).json({ error: "ID de piscinero inválido" });
      return;
    }

    const rawContent = req.body?.content;
    if (typeof rawContent !== "string") {
      res.status(400).json({ error: "El campo 'content' debe ser un texto" });
      return;
    }

    try {
      const created = await createObservation({
        authorId,
        piscineUserId,
        content: rawContent,
      });
      res.status(201).json({ data: created });
    } catch (err) {
      handleObservationError(res, err, "Error al crear la observación");
    }
  }
);