import bcrypt from "bcryptjs";
import { db } from "../lib/db";

const BCRYPT_ROUNDS = 12;

export async function saveStudentPin({
  pin,
  studentId,
}: {
  pin: string;
  studentId: string;
}) {
  const pinHash = await bcrypt.hash(pin, BCRYPT_ROUNDS);

  await db.student.update({
    where: {
      id: studentId,
    },
    data: {
      pinHash,
    },
  });
}

export async function completeStudentOnboarding({
  sendingLimit,
  studentId,
}: {
  sendingLimit: number | null;
  studentId: string;
}) {
  await db.student.update({
    where: {
      id: studentId,
    },
    data: {
      onboardingCompleted: true,
      sendingLimit,
    },
  });
}
