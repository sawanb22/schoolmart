ALTER TABLE "contactenquiry" ADD COLUMN "clientRequestId" TEXT;
CREATE UNIQUE INDEX "contactenquiry_clientRequestId_key" ON "contactenquiry"("clientRequestId");
