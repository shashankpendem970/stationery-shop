-- AlterTable
ALTER TABLE "categories" ADD COLUMN     "isActive" BOOLEAN NOT NULL DEFAULT true;

-- AlterTable
ALTER TABLE "products" ADD COLUMN     "mrp" DECIMAL(10,2);

-- CreateIndex
CREATE INDEX "categories_isActive_idx" ON "categories"("isActive");
