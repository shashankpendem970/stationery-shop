-- AlterEnum
ALTER TYPE "PrintingPaymentMethod" ADD VALUE 'QR_CODE';

-- AlterTable
ALTER TABLE "printing_orders" ADD COLUMN     "paymentProvider" TEXT;
