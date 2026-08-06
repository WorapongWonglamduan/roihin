/*
  Warnings:

  - You are about to drop the column `imageUrl` on the `Option` table. All the data in the column will be lost.
  - You are about to drop the column `modelUrl` on the `Option` table. All the data in the column will be lost.

*/
-- CreateTable
CREATE TABLE "OptionMedia" (
    "id" TEXT NOT NULL,
    "optionId" TEXT NOT NULL,
    "kind" "ProductMediaKind" NOT NULL,
    "url" TEXT NOT NULL,
    "isPrimary" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OptionMedia_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "OptionMedia" ADD CONSTRAINT "OptionMedia_optionId_fkey" FOREIGN KEY ("optionId") REFERENCES "Option"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Backfill: carry existing Option.imageUrl/modelUrl scalars into OptionMedia rows (as the
-- primary item of their kind) before the source columns are dropped below.
INSERT INTO "OptionMedia" (id, "optionId", kind, url, "isPrimary", "sortOrder", "createdAt")
SELECT id || '_image', id, 'IMAGE', "imageUrl", true, 0, now() FROM "Option" WHERE "imageUrl" IS NOT NULL;

INSERT INTO "OptionMedia" (id, "optionId", kind, url, "isPrimary", "sortOrder", "createdAt")
SELECT id || '_model', id, 'MODEL', "modelUrl", true, 0, now() FROM "Option" WHERE "modelUrl" IS NOT NULL;

-- AlterTable
ALTER TABLE "Option" DROP COLUMN "imageUrl",
DROP COLUMN "modelUrl";
