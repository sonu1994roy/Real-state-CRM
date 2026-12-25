BEGIN;

-- AlterTable
ALTER TABLE "PropertyListing" ADD COLUMN     "descriptionAr" TEXT,
ADD COLUMN     "externalId" TEXT,
ADD COLUMN     "localityAr" TEXT,
ADD COLUMN     "madmounQrUrl" TEXT,
ADD COLUMN     "madmounUrl" TEXT,
ADD COLUMN     "permitExpiresAt" TIMESTAMP(3),
ADD COLUMN     "permitNumber" TEXT,
ADD COLUMN     "sourceUpdatedAt" TIMESTAMP(3),
ADD COLUMN     "titleAr" TEXT,
ADD COLUMN     "uaeSourceId" TEXT;

-- CreateTable
CREATE TABLE "UaeViewingNotice" (
    "id" TEXT NOT NULL,
    "visitId" TEXT NOT NULL,
    "scheduledAt" TEXT NOT NULL,
    "channel" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'sending',
    "providerRef" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UaeViewingNotice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UaeInventorySource" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "termsRef" TEXT NOT NULL,
    "disabledAt" TIMESTAMP(3),
    "lastSyncAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UaeInventorySource_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UaeBuyerRequest" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "requestId" TEXT NOT NULL,
    "leadId" TEXT NOT NULL,
    "locale" TEXT NOT NULL,
    "requirements" JSONB NOT NULL,
    "scoreReasons" TEXT[],
    "noticeVersion" TEXT NOT NULL,
    "contactChannel" TEXT NOT NULL,
    "consentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UaeBuyerRequest_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "InvestorOpportunity" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "listingId" TEXT,
    "investorName" TEXT NOT NULL,
    "evidenceUrl" TEXT NOT NULL,
    "mandate" TEXT NOT NULL,
    "budgetMinor" BIGINT,
    "horizonMonths" INTEGER,
    "score" INTEGER NOT NULL,
    "stage" TEXT NOT NULL DEFAULT 'research',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InvestorOpportunity_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "UaeViewingNotice_visitId_scheduledAt_key" ON "UaeViewingNotice"("visitId", "scheduledAt");

-- CreateIndex
CREATE UNIQUE INDEX "UaeInventorySource_tenantId_id_key" ON "UaeInventorySource"("tenantId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "UaeInventorySource_tenantId_code_key" ON "UaeInventorySource"("tenantId", "code");

-- CreateIndex
CREATE UNIQUE INDEX "UaeBuyerRequest_leadId_key" ON "UaeBuyerRequest"("leadId");

-- CreateIndex
CREATE INDEX "UaeBuyerRequest_tenantId_consentAt_idx" ON "UaeBuyerRequest"("tenantId", "consentAt");

-- CreateIndex
CREATE UNIQUE INDEX "UaeBuyerRequest_tenantId_requestId_key" ON "UaeBuyerRequest"("tenantId", "requestId");

-- CreateIndex
CREATE INDEX "InvestorOpportunity_tenantId_stage_updatedAt_idx" ON "InvestorOpportunity"("tenantId", "stage", "updatedAt");

-- CreateIndex
CREATE INDEX "PropertyListing_tenantId_uaeSourceId_publishStatus_status_idx" ON "PropertyListing"("tenantId", "uaeSourceId", "publishStatus", "status");

-- CreateIndex
CREATE UNIQUE INDEX "PropertyListing_tenantId_id_key" ON "PropertyListing"("tenantId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "PropertyListing_uaeSourceId_externalId_key" ON "PropertyListing"("uaeSourceId", "externalId");

-- AddForeignKey
ALTER TABLE "UaeViewingNotice" ADD CONSTRAINT "UaeViewingNotice_visitId_fkey" FOREIGN KEY ("visitId") REFERENCES "SiteVisit"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PropertyListing" ADD CONSTRAINT "PropertyListing_tenantId_uaeSourceId_fkey" FOREIGN KEY ("tenantId", "uaeSourceId") REFERENCES "UaeInventorySource"("tenantId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UaeInventorySource" ADD CONSTRAINT "UaeInventorySource_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UaeBuyerRequest" ADD CONSTRAINT "UaeBuyerRequest_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UaeBuyerRequest" ADD CONSTRAINT "UaeBuyerRequest_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InvestorOpportunity" ADD CONSTRAINT "InvestorOpportunity_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "InvestorOpportunity" ADD CONSTRAINT "InvestorOpportunity_tenantId_listingId_fkey" FOREIGN KEY ("tenantId", "listingId") REFERENCES "PropertyListing"("tenantId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

COMMIT;
