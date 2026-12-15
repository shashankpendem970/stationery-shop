-- AlterEnum
ALTER TYPE "PrintingPaymentStatus" ADD VALUE 'PENDING_VERIFICATION';

-- AlterTable
ALTER TABLE "printing_orders" ADD COLUMN     "paymentRejectedAt" TIMESTAMP(3),
ADD COLUMN     "paymentRejectionReason" TEXT,
ADD COLUMN     "paymentVerifiedByName" TEXT,
ADD COLUMN     "paymentVerifiedByUserId" TEXT;
