export const AUTH_ERROR_MESSAGES = {
  "unsupported-school": {
    title: "Invalid School",
    description:
      "The selected school is not a valid United States school in the FLEXED dataset.",
  },
  "invalid-school-email": {
    title: "Invalid School Email",
    description:
      "Use an email address that matches the selected school's approved domains.",
  },
  "student-not-found": {
    title: "Student Profile Not Found",
    description:
      "Your school email was valid, but your FLEXED demo profile was not found or access has not been provisioned yet.",
  },
  "authentication-failed": {
    title: "Authentication Failed",
    description:
      "The authentication step could not be completed. Start again from the login page.",
  },
} as const;

export type AuthErrorCode = keyof typeof AUTH_ERROR_MESSAGES;

export function isAuthErrorCode(
  value: string | undefined,
): value is AuthErrorCode {
  return typeof value === "string" && value in AUTH_ERROR_MESSAGES;
}

export function buildAuthErrorUrl(code: AuthErrorCode) {
  return `/auth/error?code=${code}`;
}
