-- CreateEnum
CREATE TYPE "ProductType" AS ENUM ('SIMPLE', 'VARIANT', 'CONFIGURATOR');

-- AlterTable
ALTER TABLE "Option" ADD COLUMN     "imageUrl" TEXT,
ADD COLUMN     "modelUrl" TEXT;

-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "type" "ProductType" NOT NULL DEFAULT 'SIMPLE';
