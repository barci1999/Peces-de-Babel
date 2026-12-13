import express, { type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import { piscinerosRouter } from "./piscineros/piscineros.routes.js";
import { loginRouter } from "./login/login.routes.js";
import { observationsRouter } from "./observations/observations.routes.js";

const allowedOrigin = process.env.FRONTEND_URL || "http://localhost:5173";

const app = express();
const port: number = Number(process.env.PORT) || 3001;

app.use(
  cors({
    origin: allowedOrigin,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json());

app.get("/", (_req: Request, res: Response) => {
  res.json({ message: "hola" });
});

app.use("/api/piscineros", piscinerosRouter);
app.use("/", loginRouter);
app.use("/api/observations", observationsRouter);

app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: "Ruta no encontrada" });
});

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  const message: string =
    error instanceof Error ? error.message : "Error interno del servidor";
  res.status(500).json({ error: message });
});

app.listen(port, () => {
  console.log(`Servidor escuchando en http://localhost:${port}`);
});