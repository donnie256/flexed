import {
  NotificationType,
  PrismaClient,
  RequestStatus,
} from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import "dotenv/config";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL is not set.");
const adapter = new PrismaPg({ connectionString: databaseUrl });
const prisma = new PrismaClient({ adapter });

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
    onboardingCompleted: true,
    pinHash: null,
    sendingLimit: 25.0,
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

const transactionTemplates = [
  { daysAgo: 9, category: "Dining Hall", amount: 11.25 },
  { daysAgo: 8, category: "Coffee Shops", amount: 6.5 },
  { daysAgo: 7, category: "Dining Hall", amount: 13.1 },
  { daysAgo: 6, category: "Campus Store", amount: 14.75 },
  { daysAgo: 5, category: "Coffee Shops", amount: 5.8 },
  { daysAgo: 4, category: "Dining Hall", amount: 12.4 },
  { daysAgo: 3, category: "Campus Store", amount: 8.6 },
  { daysAgo: 2, category: "Dining Hall", amount: 10.95 },
  { daysAgo: 1, category: "Coffee Shops", amount: 7.2 },
  { daysAgo: 0, category: "Campus Store", amount: 18.5 },
];

async function main() {
  await prisma.notification.deleteMany();
  await prisma.moneyRequest.deleteMany();
  await prisma.spendingTransaction.deleteMany();
  await prisma.transfer.deleteMany();
  await prisma.session.deleteMany();
  await prisma.student.deleteMany();

  await prisma.student.createMany({
    data: students.map((student) => ({
      ...student,
      email: student.email.toLowerCase(),
    })),
  });

  const now = new Date();

  for (const [studentIndex, student] of students.entries()) {
    await prisma.spendingTransaction.createMany({
      data: transactionTemplates.map((template, templateIndex) => ({
        studentId: student.id,
        amount: Number((template.amount + studentIndex * 0.65 + templateIndex * 0.15).toFixed(2)),
        category: template.category,
        createdAt: new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate() - template.daysAgo,
          11 + (templateIndex % 4),
          15,
        ),
      })),
    });

    await prisma.notification.create({
      data: {
        studentId: student.id,
        title: "Welcome back",
        message: "Insights and alerts are ready for your latest Flex activity.",
        type: NotificationType.INFO,
        read: studentIndex % 2 === 0,
      },
    });
  }

  await prisma.moneyRequest.create({
    data: {
      senderId: "usd-student-002",
      receiverId: "usd-student-004",
      amount: 15.5,
      status: RequestStatus.PENDING,
    },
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
