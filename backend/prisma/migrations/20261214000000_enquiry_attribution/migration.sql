BEGIN;
ALTER TABLE "contactenquiry" ADD COLUMN "attribution" JSONB;
ALTER TABLE "quoterequest" ADD COLUMN "attribution" JSONB;
COMMIT;
