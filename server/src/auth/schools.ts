import fs from "node:fs";
import path from "node:path";

type UniversityRecord = {
  alpha_two_code: string;
  country: string;
  domains: string[];
  name: string;
  web_pages: string[];
  "state-province": string | null;
};

let universitiesCache: UniversityRecord[] | null = null;
let usUniversitiesCache: UniversityRecord[] | null = null;

function loadUniversityDataset() {
  if (universitiesCache) {
    return universitiesCache;
  }

  // Data directory lives at server/data/, two levels above server/src/auth/.
  // Works for both tsx (src/auth/) and compiled output (dist/auth/).
  const datasetPath = path.resolve(
    __dirname,
    "..",
    "..",
    "data",
    "world_universities_and_domains.json",
  );

  const fileContents = fs.readFileSync(datasetPath, "utf8");
  universitiesCache = JSON.parse(fileContents) as UniversityRecord[];

  return universitiesCache;
}

export function getUSUniversities() {
  if (usUniversitiesCache) {
    return usUniversitiesCache;
  }

  const dedupedByName = new Map<string, UniversityRecord>();

  for (const school of loadUniversityDataset()) {
    if (school.country !== "United States") {
      continue;
    }

    if (!dedupedByName.has(school.name)) {
      dedupedByName.set(school.name, school);
    }
  }

  usUniversitiesCache = [...dedupedByName.values()].sort((left, right) =>
    left.name.localeCompare(right.name),
  );

  return usUniversitiesCache;
}

export function findUSUniversityByName(name: string) {
  return getUSUniversities().find((school) => school.name === name) ?? null;
}

export function isUSUniversityName(schoolName: string) {
  return findUSUniversityByName(schoolName) !== null;
}

export function getSchoolEmailExample(schoolName: string) {
  const school = findUSUniversityByName(schoolName);
  const primaryDomain = school?.domains[0]?.toLowerCase();

  return primaryDomain ? `name@${primaryDomain}` : "name@school.edu";
}

export function extractEmailDomain(email: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const separatorIndex = normalizedEmail.lastIndexOf("@");

  if (separatorIndex <= 0 || separatorIndex === normalizedEmail.length - 1) {
    return null;
  }

  return normalizedEmail.slice(separatorIndex + 1);
}

function matchesAllowedDomain(emailDomain: string, allowedDomain: string) {
  return (
    emailDomain === allowedDomain || emailDomain.endsWith(`.${allowedDomain}`)
  );
}

export function isEmailAllowedForSchool({
  email,
  schoolName,
}: {
  email: string;
  schoolName: string;
}) {
  if (!isUSUniversityName(schoolName)) {
    return false;
  }

  const university = findUSUniversityByName(schoolName);
  const emailDomain = extractEmailDomain(email);

  if (!university || !emailDomain) {
    return false;
  }

  return university.domains.some((domain) =>
    matchesAllowedDomain(emailDomain, domain.toLowerCase()),
  );
}
