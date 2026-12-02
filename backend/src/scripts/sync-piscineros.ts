import "dotenv/config";
import { prisma } from "../prisma.js";
import { syncPiscinerosFromFortyTwo } from "../piscineros/piscineros.service.js";

async function main() {
  const campusId = process.env.PISCINE_CAMPUS_ID
    ? Number(process.env.PISCINE_CAMPUS_ID)
    : undefined;
  const poolMonth = process.env.PISCINE_POOL_MONTH || undefined;
  const poolYear = process.env.PISCINE_POOL_YEAR || undefined;

  console.log("Iniciando sincronización de piscineros desde 42...", {
    campusId,
    poolMonth,
    poolYear,
  });

  const result = await syncPiscinerosFromFortyTwo({
    campusId,
    poolMonth,
    poolYear,
  });

  console.log("Sincronización completada:", result);
}

main()
  .catch((err) => {
    console.error("Error en sync-piscineros:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });