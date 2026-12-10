-- CreateEnum
CREATE TYPE "PrintingOrderType" AS ENUM ('DOCUMENT_PRINTING', 'MINI_XEROX_PHOTOS');

-- CreateEnum
CREATE TYPE "PrintingColorMode" AS ENUM ('BW', 'COLOUR', 'MIXED');

-- CreateEnum
CREATE TYPE "PrintingPaperSize" AS ENUM ('A4', 'A3', 'LETTER');

-- CreateEnum
CREATE TYPE "PrintingSide" AS ENUM ('SINGLE_SIDED', 'DOUBLE_SIDED');

-- CreateEnum
CREATE TYPE "PrintingBinding" AS ENUM ('NONE', 'SPIRAL', 'THERMAL');

-- CreateEnum
CREATE TYPE "PrintingOrderStatus" AS ENUM ('PENDING_REVIEW', 'ACCEPTED', 'PAYMENT_PENDING', 'PAID', 'PRINTING_IN_PROGRESS', 'READY_FOR_COLLECTION', 'COMPLETED', 'REJECTED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "PrintingPaymentMethod" AS ENUM ('COUNTER_CASH', 'UPI', 'CARD');

-- CreateEnum
CREATE TYPE "PrintingPaymentStatus" AS ENUM ('PENDING', 'PAID', 'FAILED', 'REFUNDED');

-- CreateTable
CREATE TABLE "printing_pricing_configs" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL DEFAULT 'default',
    "bwPerPageA4" DECIMAL(10,2) NOT NULL DEFAULT 2.00,
    "colourPerPageA4" DECIMAL(10,2) NOT NULL DEFAULT 5.00,
    "mixedPerPageA4" DECIMAL(10,2) NOT NULL DEFAULT 3.50,
    "a3BwPerPage" DECIMAL(10,2) NOT NULL DEFAULT 4.00,
    "a3ColourPerPage" DECIMAL(10,2) NOT NULL DEFAULT 10.00,
    "a3MixedPerPage" DECIMAL(10,2) NOT NULL DEFAULT 7.00,
    "letterBwPerPage" DECIMAL(10,2) NOT NULL DEFAULT 2.00,
    "letterColourPerPage" DECIMAL(10,2) NOT NULL DEFAULT 5.00,
    "letterMixedPerPage" DECIMAL(10,2) NOT NULL DEFAULT 3.50,
    "miniXeroxPhotoPerUnit" DECIMAL(10,2) NOT NULL DEFAULT 10.00,
    "doubleSidedDiscountPercent" DECIMAL(5,2) NOT NULL DEFAULT 10.00,
    "spiralBindingCharge" DECIMAL(10,2) NOT NULL DEFAULT 20.00,
    "thermalBindingCharge" DECIMAL(10,2) NOT NULL DEFAULT 50.00,
    "laminationCharge" DECIMAL(10,2) NOT NULL DEFAULT 40.00,
    "stickFileCharge" DECIMAL(10,2) NOT NULL DEFAULT 20.00,
    "urgentPriorityCharge" DECIMAL(10,2) NOT NULL DEFAULT 20.00,
    "bulkDiscountThresholdPages" INTEGER NOT NULL DEFAULT 100,
    "bulkDiscountPercent" DECIMAL(5,2) NOT NULL DEFAULT 10.00,
    "maxFileSizeMb" INTEGER NOT NULL DEFAULT 25,
    "maxFilesPerOrder" INTEGER NOT NULL DEFAULT 10,
    "updatedByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "printing_pricing_configs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "printing_orders" (
    "id" TEXT NOT NULL,
    "orderNumber" TEXT NOT NULL,
    "idempotencyKey" TEXT,
    "userId" TEXT NOT NULL,
    "customerId" TEXT,
    "orderType" "PrintingOrderType" NOT NULL,
    "copies" INTEGER NOT NULL DEFAULT 1,
    "totalPages" INTEGER NOT NULL DEFAULT 1,
    "colorMode" "PrintingColorMode" NOT NULL DEFAULT 'BW',
    "paperSize" "PrintingPaperSize" NOT NULL DEFAULT 'A4',
    "printingSide" "PrintingSide" NOT NULL DEFAULT 'SINGLE_SIDED',
    "binding" "PrintingBinding" NOT NULL DEFAULT 'NONE',
    "lamination" BOOLEAN NOT NULL DEFAULT false,
    "stickFile" BOOLEAN NOT NULL DEFAULT false,
    "urgentPriority" BOOLEAN NOT NULL DEFAULT false,
    "customerName" TEXT NOT NULL,
    "customerEmail" TEXT NOT NULL,
    "customerPhone" TEXT NOT NULL,
    "instructions" TEXT,
    "fulfilmentMethod" TEXT NOT NULL DEFAULT 'COUNTER_PICKUP',
    "printingCharges" DECIMAL(10,2) NOT NULL,
    "additionalCharges" DECIMAL(10,2) NOT NULL,
    "bulkDiscountAmount" DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    "estimatedTotal" DECIMAL(10,2) NOT NULL,
    "confirmedTotal" DECIMAL(10,2),
    "isPriceConfirmed" BOOLEAN NOT NULL DEFAULT false,
    "requiresStaffReview" BOOLEAN NOT NULL DEFAULT false,
    "pricingSnapshot" JSONB NOT NULL,
    "status" "PrintingOrderStatus" NOT NULL DEFAULT 'PENDING_REVIEW',
    "rejectionReason" TEXT,
    "adminNotes" TEXT,
    "paymentMethod" "PrintingPaymentMethod" NOT NULL DEFAULT 'COUNTER_CASH',
    "paymentStatus" "PrintingPaymentStatus" NOT NULL DEFAULT 'PENDING',
    "paymentReference" TEXT,
    "paidAt" TIMESTAMP(3),
    "readyAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "printing_orders_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "printing_documents" (
    "id" TEXT NOT NULL,
    "orderId" TEXT,
    "uploadedByUserId" TEXT,
    "originalName" TEXT NOT NULL,
    "storedFilename" TEXT NOT NULL,
    "storagePath" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "extension" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "sha256" TEXT NOT NULL,
    "detectedPages" INTEGER,
    "pageCount" INTEGER NOT NULL DEFAULT 1,
    "pageCountSource" TEXT NOT NULL DEFAULT 'MANUAL',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "printing_documents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "printing_order_status_history" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "fromStatus" "PrintingOrderStatus",
    "toStatus" "PrintingOrderStatus" NOT NULL,
    "note" TEXT,
    "changedByUserId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "printing_order_status_history_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "printing_pricing_configs_key_key" ON "printing_pricing_configs"("key");

-- CreateIndex
CREATE UNIQUE INDEX "printing_orders_orderNumber_key" ON "printing_orders"("orderNumber");

-- CreateIndex
CREATE UNIQUE INDEX "printing_orders_idempotencyKey_key" ON "printing_orders"("idempotencyKey");

-- CreateIndex
CREATE INDEX "printing_orders_userId_createdAt_idx" ON "printing_orders"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "printing_orders_customerId_idx" ON "printing_orders"("customerId");

-- CreateIndex
CREATE INDEX "printing_orders_status_createdAt_idx" ON "printing_orders"("status", "createdAt");

-- CreateIndex
CREATE INDEX "printing_orders_orderNumber_idx" ON "printing_orders"("orderNumber");

-- CreateIndex
CREATE INDEX "printing_documents_orderId_idx" ON "printing_documents"("orderId");

-- CreateIndex
CREATE INDEX "printing_documents_uploadedByUserId_idx" ON "printing_documents"("uploadedByUserId");

-- CreateIndex
CREATE INDEX "printing_order_status_history_orderId_createdAt_idx" ON "printing_order_status_history"("orderId", "createdAt");

-- AddForeignKey
ALTER TABLE "printing_orders" ADD CONSTRAINT "printing_orders_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "printing_orders" ADD CONSTRAINT "printing_orders_customerId_fkey" FOREIGN KEY ("customerId") REFERENCES "customers"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "printing_documents" ADD CONSTRAINT "printing_documents_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "printing_orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "printing_documents" ADD CONSTRAINT "printing_documents_uploadedByUserId_fkey" FOREIGN KEY ("uploadedByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "printing_order_status_history" ADD CONSTRAINT "printing_order_status_history_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "printing_orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "printing_order_status_history" ADD CONSTRAINT "printing_order_status_history_changedByUserId_fkey" FOREIGN KEY ("changedByUserId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
