-- CreateTable
CREATE TABLE "Scheduled" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "type" "TxType" NOT NULL,
    "dueDate" TIMESTAMP(3) NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Scheduled_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Scheduled_userId_dueDate_idx" ON "Scheduled"("userId", "dueDate");

-- AddForeignKey
ALTER TABLE "Scheduled" ADD CONSTRAINT "Scheduled_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Scheduled" ADD CONSTRAINT "Scheduled_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
