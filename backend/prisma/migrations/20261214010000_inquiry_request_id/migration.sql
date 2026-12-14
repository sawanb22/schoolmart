ALTER TABLE "contactenquiry" ADD COLUMN "clientRequestId" TEXT;
ALTER TABLE "contactenquiry" ADD COLUMN "requestFingerprint" TEXT;
CREATE UNIQUE INDEX "contactenquiry_clientRequestId_key" ON "contactenquiry"("clientRequestId");
