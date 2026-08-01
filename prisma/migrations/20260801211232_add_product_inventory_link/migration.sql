/*
  Warnings:

  - A unique constraint covering the columns `[inventoryItemId]` on the table `Product` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "inventoryItemId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Product_inventoryItemId_key" ON "Product"("inventoryItemId");

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_inventoryItemId_fkey" FOREIGN KEY ("inventoryItemId") REFERENCES "InventoryItem"("id") ON DELETE SET NULL ON UPDATE CASCADE;
