/*
  Warnings:

  - You are about to drop the column `coverImageUrl` on the `Product` table. All the data in the column will be lost.
  - You are about to drop the column `modelUrl` on the `Product` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Product" DROP COLUMN "coverImageUrl",
DROP COLUMN "modelUrl",
ADD COLUMN     "requiresModel" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "ProductMedia" ADD COLUMN     "isPrimary" BOOLEAN NOT NULL DEFAULT false;
