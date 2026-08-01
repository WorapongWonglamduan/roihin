-- CreateEnum
CREATE TYPE "OptionGroupKind" AS ENUM ('WHOLE_PIECE', 'BEAD_CATALOG', 'SIZE');

-- AlterTable
ALTER TABLE "Option" ADD COLUMN     "beadCount" INTEGER;

-- AlterTable
ALTER TABLE "OptionGroup" ADD COLUMN     "kind" "OptionGroupKind" NOT NULL DEFAULT 'WHOLE_PIECE';
