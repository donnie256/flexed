import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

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

async function main() {
  await prisma.transfer.deleteMany();
  await prisma.session.deleteMany();
  await prisma.student.deleteMany();

  await prisma.student.createMany({
    data: students.map((student) => ({
      ...student,
      email: student.email.toLowerCase(),
    })),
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
