import { Router, type Request, type Response } from "express";
import { requireAuth, type AuthenticatedRequest } from "../auth/requireAuth.js";
import {
  buildFortyTwoLoginUrl,
  handleFortyTwoCallback,
  HttpServiceError,
  registerBabelUserByStaff,
} from "./login.service.js";

export const loginRouter = Router();

function sendErrorResponse(res: Response, err: unknown, fallbackMessage: string) {
  if (err instanceof HttpServiceError) {
    res.status(err.statusCode).json({
      error: err.message,
      ...(err.extraPayload ?? {}),
    });
    return;
  }

  const message = err instanceof Error ? err.message : fallbackMessage;
  res.status(500).json({ error: message });
}

loginRouter.get("/api/me", requireAuth, (req: AuthenticatedRequest, res: Response) => {
  res.status(200).json({
    authenticated: true,
    user: req.authUser,
  });
});

loginRouter.get("/auth/42/login", (_req: Request, res: Response) => {
  try {
    const loginUrl = buildFortyTwoLoginUrl();
    res.redirect(302, loginUrl);
  } catch (err) {
    sendErrorResponse(res, err, "Internal server error");
  }
});

loginRouter.get("/auth/42/callback", async (req: Request, res: Response) => {
  try {
    const redirectTarget = await handleFortyTwoCallback(req.query.code, req.query.error);
    res.redirect(302, redirectTarget);
  } catch (err) {
    sendErrorResponse(res, err, "Internal server error");
  }
});

loginRouter.post(
  "/staff/babel/user/register",
  requireAuth,
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const payload = await registerBabelUserByStaff(
        req.authUser?.login,
        req.authUser?.role,
        {
          login: req.body?.login,
          accessFrom: req.body?.accessFrom,
          accessUntil: req.body?.accessUntil,
        }
      );

      res.status(201).json(payload);
    } catch (err) {
      sendErrorResponse(res, err, "Internal server error");
    }
  }
);

loginRouter.post("/auth/logout", requireAuth, (req: AuthenticatedRequest, res: Response) => {
  res.status(200).json({
    message: "Logout successful. Discard your session token on the client.",
    user: {
      userId: req.authUser?.userId,
      login: req.authUser?.login,
    },
  });
});