-- CreateEnum
CREATE TYPE "RuleCategory" AS ENUM ('LOYALTY', 'CHANNEL', 'QUANTITY', 'SEASONAL');

-- CreateEnum
CREATE TYPE "DiscountType" AS ENUM ('PERCENTAGE', 'FIXED');

-- CreateEnum
CREATE TYPE "CustomerType" AS ENUM ('NEW', 'RETURNING', 'LOYALTY_MEMBER');

-- CreateEnum
CREATE TYPE "LoyaltyTier" AS ENUM ('SILVER', 'GOLD', 'PLATINUM');

-- CreateEnum
CREATE TYPE "SalesChannel" AS ENUM ('WEB', 'MOBILE_APP', 'CALL_CENTER', 'AGENT');

-- CreateTable
CREATE TABLE "rules" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" "RuleCategory" NOT NULL,
    "conditions" JSONB NOT NULL,
    "discountType" "DiscountType" NOT NULL,
    "discountValue" DOUBLE PRECISION NOT NULL,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "stackable" BOOLEAN NOT NULL DEFAULT true,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "startDate" TIMESTAMP(3),
    "endDate" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "rules_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "evaluation_logs" (
    "id" TEXT NOT NULL,
    "context" JSONB NOT NULL,
    "basePrice" DOUBLE PRECISION NOT NULL,
    "matchedRuleIds" JSONB NOT NULL,
    "appliedRuleIds" JSONB NOT NULL,
    "rejectedRules" JSONB NOT NULL,
    "totalDiscount" DOUBLE PRECISION NOT NULL,
    "finalPrice" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "evaluation_logs_pkey" PRIMARY KEY ("id")
);
