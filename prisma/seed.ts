import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

// Hard-refuse to run against production unless explicitly enabled.
// Prevents `npm run db:seed` from leaking test credentials into a live DB.
if (process.env.ALLOW_SEED !== "1") {
  console.error("❌ Refusing to seed without ALLOW_SEED=1.");
  console.error("   This guard prevents accidental seeding of a production database.");
  console.error("   Run: ALLOW_SEED=1 npm run db:seed        (Linux / macOS)");
  console.error('        $env:ALLOW_SEED="1"; npm run db:seed (PowerShell)');
  process.exit(1);
}

async function main() {
  const institute = await prisma.institute.upsert({
    where: { code: "DEMO" },
    update: {},
    create: { name: "Platform Funnel Demo Institute", code: "DEMO" },
  });

  const [masterPw, teacherPw, studentPw] = await Promise.all([
    bcrypt.hash("Master@123", 12),
    bcrypt.hash("Teacher@123", 12),
    bcrypt.hash("Student@123", 12),
  ]);

  const users = [
    {
      email: "master1@platform.test",
      fullName: "Master Admin One",
      role: "MASTER" as const,
      passwordHash: masterPw,
    },
    {
      email: "master2@platform.test",
      fullName: "Master Admin Two",
      role: "MASTER" as const,
      passwordHash: masterPw,
    },
    {
      email: "teacher1@platform.test",
      fullName: "Teacher One",
      role: "TEACHER" as const,
      passwordHash: teacherPw,
    },
    {
      email: "student1@platform.test",
      fullName: "Student One",
      role: "STUDENT" as const,
      passwordHash: studentPw,
      enrollmentNo: "ENR-0001",
      registrationNo: "REG-0001",
    },
  ];

  for (const u of users) {
    await prisma.user.upsert({
      where: { email: u.email },
      update: { passwordHash: u.passwordHash, role: u.role, fullName: u.fullName },
      create: { ...u, instituteId: institute.id },
    });
  }

  console.log("\n✅ Seed complete. Test credentials:");
  console.log("   MASTER  master1@platform.test / Master@123");
  console.log("   MASTER  master2@platform.test / Master@123");
  console.log("   TEACHER teacher1@platform.test / Teacher@123");
  console.log("   STUDENT student1@platform.test / Student@123\n");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
