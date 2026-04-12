import { PrismaClient, SpendingSource } from "@prisma/client";

const prisma = new PrismaClient();

const DAYS_TO_SEED = 45;

const CATEGORY_MERCHANTS = {
  "Dining Hall": ["Main Dining", "South Cafeteria"],
  "Coffee Shops": ["Campus Brew", "The Grind"],
  "Campus Store": ["Book Hub", "Yote Market"],
  Convenience: ["Quick Stop", "Dorm Essentials"],
  Transport: ["Campus Shuttle", "RideShare"],
} as const;

type SpendingCategory = keyof typeof CATEGORY_MERCHANTS;

type StudentPattern = "balanced" | "dining-heavy" | "mixed";

const students = [
  {
    id: "usd-student-001",
    schoolName: "University of South Dakota",
    email: "ebubechi.odigbo@coyotes.usd.edu",
    firstName: "Ebubechi",
    lastName: "Odigbo",
    mealPlanType: "Coyote Unlimited",
    flexBalance: 425.5,
    duoEnabled: true,
    status: "active",
    onboardingCompleted: false,
    pinHash: null,
    sendingLimit: null,
  },
  {
    id: "usd-student-002",
    schoolName: "University of South Dakota",
    email: "ecstacy.williams@coyotes.usd.edu",
    firstName: "Ecstacy",
    lastName: "Williams",
    mealPlanType: "Coyote 220",
    flexBalance: 310.25,
    duoEnabled: true,
    status: "active",
    onboardingCompleted: false,
    pinHash: null,
    sendingLimit: null,
  },
  {
    id: "usd-student-003",
    schoolName: "University of South Dakota",
    email: "donald.tumwesigye@coyotes.usd.edu",
    firstName: "Donald",
    lastName: "Tumwesigye",
    mealPlanType: "Coyote 180",
    flexBalance: 188.75,
    duoEnabled: true,
    status: "active",
    onboardingCompleted: false,
    pinHash: null,
    sendingLimit: null,
  },
  {
    id: "usd-student-004",
    schoolName: "University of South Dakota",
    email: "maya.johnson@coyotes.usd.edu",
    firstName: "Maya",
    lastName: "Johnson",
    mealPlanType: "Coyote Unlimited",
    flexBalance: 512.0,
    duoEnabled: true,
    status: "active",
    onboardingCompleted: false,
    pinHash: null,
    sendingLimit: null,
  },
  {
    id: "usd-student-005",
    schoolName: "University of South Dakota",
    email: "liam.peterson@coyotes.usd.edu",
    firstName: "Liam",
    lastName: "Peterson",
    mealPlanType: "Coyote 220",
    flexBalance: 276.4,
    duoEnabled: true,
    status: "active",
    onboardingCompleted: false,
    pinHash: null,
    sendingLimit: null,
  },
  {
    id: "usd-student-006",
    schoolName: "University of South Dakota",
    email: "ava.garcia@coyotes.usd.edu",
    firstName: "Ava",
    lastName: "Garcia",
    mealPlanType: "Coyote 180",
    flexBalance: 140.9,
    duoEnabled: true,
    status: "active",
    onboardingCompleted: false,
    pinHash: null,
    sendingLimit: null,
  },
  {
    id: "usd-student-007",
    schoolName: "University of South Dakota",
    email: "noah.reed@coyotes.usd.edu",
    firstName: "Noah",
    lastName: "Reed",
    mealPlanType: "Coyote Unlimited",
    flexBalance: 601.32,
    duoEnabled: true,
    status: "active",
    onboardingCompleted: false,
    pinHash: null,
    sendingLimit: null,
  },
  {
    id: "usd-student-008",
    schoolName: "University of South Dakota",
    email: "sophia.kim@coyotes.usd.edu",
    firstName: "Sophia",
    lastName: "Kim",
    mealPlanType: "Coyote 220",
    flexBalance: 289.55,
    duoEnabled: true,
    status: "active",
    onboardingCompleted: false,
    pinHash: null,
    sendingLimit: null,
  },
  {
    id: "usd-student-009",
    schoolName: "University of South Dakota",
    email: "jackson.lee@coyotes.usd.edu",
    firstName: "Jackson",
    lastName: "Lee",
    mealPlanType: "Coyote 180",
    flexBalance: 97.3,
    duoEnabled: true,
    status: "active",
    onboardingCompleted: false,
    pinHash: null,
    sendingLimit: null,
  },
  {
    id: "usd-student-010",
    schoolName: "University of South Dakota",
    email: "olivia.brown@coyotes.usd.edu",
    firstName: "Olivia",
    lastName: "Brown",
    mealPlanType: "Coyote Unlimited",
    flexBalance: 470.85,
    duoEnabled: true,
    status: "active",
    onboardingCompleted: false,
    pinHash: null,
    sendingLimit: null,
  },
];

function hashSeed(input: string) {
  let hash = 2166136261;

  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return hash >>> 0;
}

function createGenerator(seed: string) {
  let state = hashSeed(seed) || 1;

  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function pickOne<T>(items: readonly T[], random: () => number) {
  return items[Math.floor(random() * items.length)] ?? items[0];
}

function roundCurrency(value: number) {
  return Math.round(value * 100) / 100;
}

function amountInRange(min: number, max: number, random: () => number) {
  return roundCurrency(min + random() * (max - min));
}

function resolvePattern(studentId: string, index: number): StudentPattern {
  const patterns: StudentPattern[] = ["balanced", "dining-heavy", "mixed"];
  return patterns[(hashSeed(`${studentId}:${index}`) + index) % patterns.length]!;
}

function resolveCategory(pattern: StudentPattern, random: () => number): SpendingCategory {
  const roll = random();

  if (pattern === "balanced") {
    if (roll < 0.26) return "Dining Hall";
    if (roll < 0.46) return "Coffee Shops";
    if (roll < 0.66) return "Campus Store";
    if (roll < 0.84) return "Convenience";
    return "Transport";
  }

  if (pattern === "dining-heavy") {
    if (roll < 0.52) return "Dining Hall";
    if (roll < 0.68) return "Coffee Shops";
    if (roll < 0.8) return "Campus Store";
    if (roll < 0.92) return "Convenience";
    return "Transport";
  }

  if (roll < 0.22) return "Dining Hall";
  if (roll < 0.36) return "Coffee Shops";
  if (roll < 0.56) return "Campus Store";
  if (roll < 0.76) return "Convenience";
  return "Transport";
}

function resolveAmount(category: SpendingCategory, pattern: StudentPattern, random: () => number) {
  if (category === "Dining Hall") {
    return amountInRange(pattern === "dining-heavy" ? 8 : 6, 18, random);
  }

  if (category === "Coffee Shops") {
    return amountInRange(3, 9, random);
  }

  if (category === "Campus Store") {
    return amountInRange(4, 15, random);
  }

  if (category === "Convenience") {
    return amountInRange(2, 10, random);
  }

  return amountInRange(2, 18, random);
}

function resolveSource(pattern: StudentPattern, random: () => number) {
  const flexThreshold =
    pattern === "balanced" ? 0.64 : pattern === "dining-heavy" ? 0.7 : 0.56;

  return random() < flexThreshold ? SpendingSource.FLEXED : SpendingSource.EXTERNAL;
}

function resolveTransactionCount(dayIndex: number, pattern: StudentPattern, random: () => number) {
  const isWeekend = dayIndex % 7 === 0 || dayIndex % 7 === 6;
  const base =
    pattern === "dining-heavy" ? 3 : pattern === "mixed" ? 2 : 1;
  const weekendBoost = isWeekend ? 1 : 0;

  return Math.min(6, Math.max(2, 2 + Math.floor(random() * 3) + base + weekendBoost));
}

function buildTimestamp(dayOffset: number, txnIndex: number, random: () => number) {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() - dayOffset);

  const hour = 8 + ((txnIndex * 3 + Math.floor(random() * 3)) % 12);
  const minute = Math.floor(random() * 60);

  date.setHours(hour, minute, 0, 0);
  return date;
}

function buildSpendingTransactions(studentId: string, index: number) {
  const random = createGenerator(`spending:${studentId}:${index}`);
  const pattern = resolvePattern(studentId, index);
  const records: Array<{
    studentId: string;
    amount: number;
    merchant: string;
    category: SpendingCategory;
    source: SpendingSource;
    createdAt: Date;
  }> = [];

  for (let dayOffset = DAYS_TO_SEED - 1; dayOffset >= 0; dayOffset -= 1) {
    const dailyCount = resolveTransactionCount(dayOffset, pattern, random);

    for (let txnIndex = 0; txnIndex < dailyCount; txnIndex += 1) {
      const category = resolveCategory(pattern, random);
      const merchants = CATEGORY_MERCHANTS[category];

      records.push({
        studentId,
        amount: resolveAmount(category, pattern, random),
        merchant: pickOne(merchants, random),
        category,
        source: resolveSource(pattern, random),
        createdAt: buildTimestamp(dayOffset, txnIndex, random),
      });
    }
  }

  return records;
}

async function main() {
  await prisma.spendingTransaction.deleteMany();
  await prisma.paymentRequest.deleteMany();
  await prisma.transfer.deleteMany();
  await prisma.session.deleteMany();
  await prisma.student.deleteMany();

  await prisma.student.createMany({
    data: students.map((student) => ({
      ...student,
      email: student.email.toLowerCase(),
    })),
  });

  const seededStudents = await prisma.student.findMany({
    orderBy: {
      id: "asc",
    },
    select: {
      id: true,
    },
  });

  const spendingTransactions = seededStudents.flatMap((student, index) =>
    buildSpendingTransactions(student.id, index),
  );

  await prisma.spendingTransaction.createMany({
    data: spendingTransactions,
  });
}

main()
  .catch((error) => {
    console.error("Seed failed", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
