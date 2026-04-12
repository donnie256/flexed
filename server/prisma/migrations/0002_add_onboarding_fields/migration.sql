ALTER TABLE "students"
ADD COLUMN "onboarding_completed" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN "pin_hash" TEXT,
ADD COLUMN "sending_limit" DECIMAL(10, 2);
