-- AlterEnum
ALTER TYPE "PrintingOrderType" ADD VALUE 'MICRO_XEROX';

-- AlterTable
ALTER TABLE "printing_orders" ADD COLUMN     "pageRange" TEXT,
ADD COLUMN     "reductionPercent" INTEGER;

-- AlterTable
ALTER TABLE "printing_pricing_configs" ADD COLUMN     "microXeroxBwA3" DECIMAL(10,2) NOT NULL DEFAULT 3.00,
ADD COLUMN     "microXeroxBwA4" DECIMAL(10,2) NOT NULL DEFAULT 1.50,
ADD COLUMN     "microXeroxColourA3" DECIMAL(10,2) NOT NULL DEFAULT 8.00,
ADD COLUMN     "microXeroxColourA4" DECIMAL(10,2) NOT NULL DEFAULT 4.00;
