import { db } from "@/lib/db";

export async function saveStudentPin({
  pinHash,
  studentId,
}: {
  pinHash: string;
  studentId: string;
}) {
  if (!pinHash.trim()) {
    throw new Error("PIN is required.");
  }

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
