import type { Student } from "@prisma/client";
import { db } from "../lib/db";
import type { AuthErrorCode } from "./errors";
import {
  findUSUniversityByName,
  isEmailAllowedForSchool,
  isUSUniversityName,
} from "./schools";

type LoginValidationInput = {
  email: string;
  schoolName: string;
};

type LoginValidationResult =
  | {
      ok: true;
      student: Student;
    }
  | {
      errorCode: AuthErrorCode;
      ok: false;
    };

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

export async function validateLoginRequest({
  email,
  schoolName,
}: LoginValidationInput): Promise<LoginValidationResult> {
  const normalizedSchoolName = schoolName.trim();
  const normalizedEmail = normalizeEmail(email);

  if (!isUSUniversityName(normalizedSchoolName)) {
    return {
      ok: false,
      errorCode: "unsupported-school",
    };
  }

  if (!findUSUniversityByName(normalizedSchoolName)) {
    return {
      ok: false,
      errorCode: "unsupported-school",
    };
  }

  if (
    !isEmailAllowedForSchool({
      email: normalizedEmail,
      schoolName: normalizedSchoolName,
    })
  ) {
    return {
      ok: false,
      errorCode: "invalid-school-email",
    };
  }

  const student = await db.student.findFirst({
    where: {
      email: normalizedEmail,
      schoolName: normalizedSchoolName,
    },
  });

  if (!student || student.status !== "active" || !student.duoEnabled) {
    return {
      ok: false,
      errorCode: "student-not-found",
    };
  }

  return {
    ok: true,
    student,
  };
}
