-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "paymentApprovedAt" TIMESTAMP(3),
ADD COLUMN     "paymentApprovedById" TEXT,
ADD COLUMN     "paymentRejectedReason" TEXT,
ADD COLUMN     "paymentSlipUrl" TEXT;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_paymentApprovedById_fkey" FOREIGN KEY ("paymentApprovedById") REFERENCES "StaffUser"("id") ON DELETE SET NULL ON UPDATE CASCADE;
