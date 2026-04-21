-- CreateEnum
CREATE TYPE "CycleKind" AS ENUM ('WEEKLY', 'BIWEEKLY', 'SEMIMONTHLY', 'MONTHLY');

-- CreateEnum
CREATE TYPE "BudgetScope" AS ENUM ('MONTHLY', 'WEEKLY');

-- AlterTable (User)
ALTER TABLE "User"
  ADD COLUMN "weekStartDay" INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN "cycleKind" "CycleKind" NOT NULL DEFAULT 'MONTHLY',
  ADD COLUMN "cycleAnchorDate" TIMESTAMP(3);

-- AlterTable (Budget)
ALTER TABLE "Budget"
  ADD COLUMN "scope" "BudgetScope" NOT NULL DEFAULT 'MONTHLY';

-- Drop old unique + index (both were indexes, not table constraints)
DROP INDEX "Budget_userId_categoryId_month_key";
DROP INDEX "Budget_userId_month_idx";

-- CreateIndex (new unique includes scope)
CREATE UNIQUE INDEX "Budget_userId_categoryId_month_scope_key" ON "Budget"("userId", "categoryId", "month", "scope");
CREATE INDEX "Budget_userId_month_scope_idx" ON "Budget"("userId", "month", "scope");
