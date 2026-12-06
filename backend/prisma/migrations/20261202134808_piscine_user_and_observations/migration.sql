-- AlterTable
ALTER TABLE "User" ADD COLUMN     "corrected_rushes_count" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "exam_proctored_hours" DOUBLE PRECISION NOT NULL DEFAULT 0,
ADD COLUMN     "piscine_event_hours" DOUBLE PRECISION NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "Piscine_user" (
    "id" SERIAL NOT NULL,
    "intraId" INTEGER,
    "login" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT,
    "avatarUrl" TEXT,
    "lvl" DOUBLE PRECISION,
    "eval_point" INTEGER,
    "coalition" TEXT,
    "coa_pts" INTEGER,
    "last_proyect" TEXT,
    "log_time" TIMESTAMP(3),
    "exam_pts" INTEGER[],
    "proyects_list" TEXT[],

    CONSTRAINT "Piscine_user_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Observation" (
    "id" SERIAL NOT NULL,
    "content" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "authorId" INTEGER NOT NULL,
    "piscineUserId" INTEGER NOT NULL,

    CONSTRAINT "Observation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Piscine_user_intraId_key" ON "Piscine_user"("intraId");

-- CreateIndex
CREATE UNIQUE INDEX "Piscine_user_login_key" ON "Piscine_user"("login");

-- CreateIndex
CREATE UNIQUE INDEX "Piscine_user_email_key" ON "Piscine_user"("email");

-- AddForeignKey
ALTER TABLE "Observation" ADD CONSTRAINT "Observation_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Observation" ADD CONSTRAINT "Observation_piscineUserId_fkey" FOREIGN KEY ("piscineUserId") REFERENCES "Piscine_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
