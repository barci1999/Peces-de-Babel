import { Router, type Request, type Response } from "express";
import { requireAuth, type AuthenticatedRequest } from "../auth/requireAuth.js";
import {
  findPiscineroAvatarSource,
  findPiscineroById,
  getAvatarFallbackSvg,
  getFortyTwoAppToken,
  listPiscineros,
} from "./piscineros.service.js";

export const piscinerosRouter = Router();

function sendAvatarFallback(res: Response) {
  res.setHeader("Content-Type", "image/svg+xml");
  res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
  res.setHeader("Cache-Control", "public, max-age=300");
  res.status(200).send(getAvatarFallbackSvg());
}

piscinerosRouter.get("/", requireAuth, async (_req: AuthenticatedRequest, res: Response) => {
  try {
    const piscineros = await listPiscineros();
    res.status(200).json({
      total: piscineros.length,
      data: piscineros,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error al obtener los piscineros";
    res.status(500).json({ error: message });
  }
});

piscinerosRouter.get("/:id", async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: "ID inválido" });
    return;
  }

  try {
    const piscinero = await findPiscineroById(id);
    if (!piscinero) {
      res.status(404).json({ error: "Piscinero no encontrado" });
      return;
    }

    res.status(200).json({ data: piscinero });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error obteniendo el piscinero";
    res.status(500).json({ error: message });
  }
});

piscinerosRouter.get("/:id/avatar", async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: "ID inválido" });
    return;
  }

  try {
    const piscinero = await findPiscineroAvatarSource(id);
    if (!piscinero?.avatarUrl) {
      sendAvatarFallback(res);
      return;
    }

    const appToken = await getFortyTwoAppToken();

    const imgRes = await fetch(piscinero.avatarUrl, {
      headers: {
        ...(appToken ? { Authorization: `Bearer ${appToken}` } : {}),
        "User-Agent": "Mozilla/5.0",
        Referer: "https://intra.42.fr/",
        Accept: "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8",
      },
    });

    if (!imgRes.ok) {
      sendAvatarFallback(res);
      return;
    }

    const contentType = imgRes.headers.get("content-type") || "image/jpeg";
    const arrayBuffer = await imgRes.arrayBuffer();

    res.setHeader("Content-Type", contentType);
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.status(200).send(Buffer.from(arrayBuffer));
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error cargando avatar";
    console.error("[AVATAR] error:", message);
    sendAvatarFallback(res);
  }
});