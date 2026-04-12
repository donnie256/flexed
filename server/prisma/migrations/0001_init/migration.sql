-- CreateTable
CREATE TABLE "students" (
  "id" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "school_name" TEXT NOT NULL,
  "first_name" TEXT NOT NULL,
  "last_name" TEXT NOT NULL,
  "meal_plan_type" TEXT NOT NULL,
  "flex_balance" DECIMAL(10, 2) NOT NULL,
  "duo_enabled" BOOLEAN NOT NULL DEFAULT true,
  "status" TEXT NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "students_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
  "id" TEXT NOT NULL,
  "student_id" TEXT NOT NULL,
  "session_token_hash" TEXT NOT NULL,
  "expires_at" TIMESTAMP(3) NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "students_email_key" ON "students"("email");

-- CreateIndex
CREATE INDEX "students_school_name_idx" ON "students"("school_name");

-- CreateIndex
CREATE UNIQUE INDEX "sessions_session_token_hash_key" ON "sessions"("session_token_hash");

-- CreateIndex
CREATE INDEX "sessions_student_id_idx" ON "sessions"("student_id");

-- AddForeignKey
ALTER TABLE "sessions"
ADD CONSTRAINT "sessions_student_id_fkey"
FOREIGN KEY ("student_id")
REFERENCES "students"("id")
ON DELETE CASCADE
ON UPDATE CASCADE;
