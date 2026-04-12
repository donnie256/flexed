CREATE TYPE "RequestStatus" AS ENUM ('pending', 'accepted', 'declined');
CREATE TYPE "NotificationType" AS ENUM ('info', 'warning', 'success');

CREATE TABLE "transactions" (
  "id" UUID NOT NULL,
  "user_id" TEXT NOT NULL,
  "amount" DECIMAL(10, 2) NOT NULL,
  "category" TEXT NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "transactions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "requests" (
  "id" UUID NOT NULL,
  "sender_id" TEXT NOT NULL,
  "receiver_id" TEXT NOT NULL,
  "amount" DECIMAL(10, 2) NOT NULL,
  "status" "RequestStatus" NOT NULL DEFAULT 'pending',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "requests_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "notifications" (
  "id" UUID NOT NULL,
  "user_id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "type" "NotificationType" NOT NULL,
  "read" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "transactions_user_id_idx" ON "transactions"("user_id");
CREATE INDEX "transactions_user_id_created_at_idx" ON "transactions"("user_id", "created_at");

CREATE INDEX "requests_sender_id_idx" ON "requests"("sender_id");
CREATE INDEX "requests_receiver_id_idx" ON "requests"("receiver_id");
CREATE INDEX "requests_receiver_id_status_idx" ON "requests"("receiver_id", "status");

CREATE INDEX "notifications_user_id_idx" ON "notifications"("user_id");
CREATE INDEX "notifications_user_id_read_idx" ON "notifications"("user_id", "read");
CREATE INDEX "notifications_user_id_created_at_idx" ON "notifications"("user_id", "created_at");

ALTER TABLE "transactions"
ADD CONSTRAINT "transactions_user_id_fkey"
FOREIGN KEY ("user_id")
REFERENCES "students"("id")
ON DELETE CASCADE
ON UPDATE CASCADE;

ALTER TABLE "requests"
ADD CONSTRAINT "requests_sender_id_fkey"
FOREIGN KEY ("sender_id")
REFERENCES "students"("id")
ON DELETE CASCADE
ON UPDATE CASCADE;

ALTER TABLE "requests"
ADD CONSTRAINT "requests_receiver_id_fkey"
FOREIGN KEY ("receiver_id")
REFERENCES "students"("id")
ON DELETE CASCADE
ON UPDATE CASCADE;

ALTER TABLE "notifications"
ADD CONSTRAINT "notifications_user_id_fkey"
FOREIGN KEY ("user_id")
REFERENCES "students"("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
