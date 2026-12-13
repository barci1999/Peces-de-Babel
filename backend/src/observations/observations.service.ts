import { prisma } from "../prisma.js";
import type { CreateObservationInput, ObservationDTO } from "./observations.types.js";

export class ObservationError extends Error {
  public readonly statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

const observationSelect = {
  id: true,
  content: true,
  createdAt: true,
  authorId: true,
  piscineUserId: true,
  author: {
    select: {
      id: true,
      login: true,
      avatarUrl: true,
      staff: true,
    },
  },
} as const;

export async function listObservationsByPiscinero(
  piscineUserId: number
): Promise<ObservationDTO[]> {
  const piscinero = await prisma.piscine_user.findUnique({
    where: { id: piscineUserId },
    select: { id: true },
  });

  if (!piscinero) {
    throw new ObservationError(404, "Piscinero no encontrado");
  }

  return prisma.observation.findMany({
    where: { piscineUserId },
    orderBy: { createdAt: "desc" },
    select: observationSelect,
  });
}

export async function createObservation(
  input: CreateObservationInput
): Promise<ObservationDTO> {
  const cleanedContent = input.content.trim();
  if (!cleanedContent) {
    throw new ObservationError(400, "El contenido de la observación es obligatorio");
  }

  const piscinero = await prisma.piscine_user.findUnique({
    where: { id: input.piscineUserId },
    select: { id: true },
  });

  if (!piscinero) {
    throw new ObservationError(404, "Piscinero no encontrado");
  }

  return prisma.observation.create({
    data: {
      content: cleanedContent,
      authorId: input.authorId,
      piscineUserId: input.piscineUserId,
    },
    select: observationSelect,
  });
}