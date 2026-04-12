CREATE TYPE "PaymentRequestStatus" AS ENUM ('PENDING', 'ACCEPTED');

CREATE TABLE "payment_requests" (
  "id" TEXT NOT NULL,
  "request_key" TEXT NOT NULL,
  "requester_id" TEXT NOT NULL,
  "recipient_id" TEXT NOT NULL,
  "amount" DECIMAL(10, 2) NOT NULL,
  "reason" TEXT NOT NULL,
  "status" "PaymentRequestStatus" NOT NULL DEFAULT 'PENDING',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expires_at" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "payment_requests_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "payment_requests_request_key_key" ON "payment_requests"("request_key");
CREATE INDEX "payment_requests_requester_id_idx" ON "payment_requests"("requester_id");
CREATE INDEX "payment_requests_recipient_id_idx" ON "payment_requests"("recipient_id");
CREATE INDEX "payment_requests_status_idx" ON "payment_requests"("status");
CREATE INDEX "payment_requests_expires_at_idx" ON "payment_requests"("expires_at");

ALTER TABLE "payment_requests"
ADD CONSTRAINT "payment_requests_requester_id_fkey"
FOREIGN KEY ("requester_id")
REFERENCES "students"("id")
ON DELETE CASCADE
ON UPDATE CASCADE;

ALTER TABLE "payment_requests"
ADD CONSTRAINT "payment_requests_recipient_id_fkey"
FOREIGN KEY ("recipient_id")
REFERENCES "students"("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
