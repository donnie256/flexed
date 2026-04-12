CREATE TYPE "TransferType" AS ENUM ('SEND');

CREATE TABLE "transfers" (
  "id" TEXT NOT NULL,
  "request_id" TEXT NOT NULL,
  "sender_id" TEXT NOT NULL,
  "recipient_id" TEXT NOT NULL,
  "amount" DECIMAL(10, 2) NOT NULL,
  "type" "TransferType" NOT NULL DEFAULT 'SEND',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "transfers_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "transfers_request_id_key" ON "transfers"("request_id");
CREATE INDEX "transfers_sender_id_idx" ON "transfers"("sender_id");
CREATE INDEX "transfers_recipient_id_idx" ON "transfers"("recipient_id");

ALTER TABLE "transfers"
ADD CONSTRAINT "transfers_sender_id_fkey"
FOREIGN KEY ("sender_id")
REFERENCES "students"("id")
ON DELETE CASCADE
ON UPDATE CASCADE;

ALTER TABLE "transfers"
ADD CONSTRAINT "transfers_recipient_id_fkey"
FOREIGN KEY ("recipient_id")
REFERENCES "students"("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
