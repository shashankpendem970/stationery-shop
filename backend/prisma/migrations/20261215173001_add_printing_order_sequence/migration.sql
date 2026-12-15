-- CreateTable
CREATE TABLE "printing_order_sequences" (
    "year" INTEGER NOT NULL,
    "lastValue" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "printing_order_sequences_pkey" PRIMARY KEY ("year")
);
