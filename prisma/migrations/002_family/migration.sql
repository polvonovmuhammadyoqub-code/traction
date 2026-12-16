ALTER TABLE "Session" ADD COLUMN family UUID NOT NULL DEFAULT gen_random_uuid();
