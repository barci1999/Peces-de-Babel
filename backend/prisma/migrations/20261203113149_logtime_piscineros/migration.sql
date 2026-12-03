/*
  Warnings:

  - The `log_time` column on the `Piscine_user` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- AlterTable
ALTER TABLE "Piscine_user" DROP COLUMN "log_time",
ADD COLUMN     "log_time" DOUBLE PRECISION;
