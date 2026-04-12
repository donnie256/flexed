CREATE TYPE "public"."SpendingSource" AS ENUM ('FLEXED', 'EXTERNAL');

CREATE TABLE "public"."spending_transactions" (
  "id" TEXT NOT NULL,
  "student_id" TEXT NOT NULL,
  "amount" DECIMAL(10, 2) NOT NULL,
  "merchant" TEXT NOT NULL,
  "category" TEXT NOT NULL,
  "source" "public"."SpendingSource" NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "spending_transactions_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "spending_transactions_student_id_idx"
ON "public"."spending_transactions"("student_id");

CREATE INDEX "spending_transactions_created_at_idx"
ON "public"."spending_transactions"("created_at");

ALTER TABLE "public"."spending_transactions"
ADD CONSTRAINT "spending_transactions_student_id_fkey"
FOREIGN KEY ("student_id")
REFERENCES "public"."students"("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
