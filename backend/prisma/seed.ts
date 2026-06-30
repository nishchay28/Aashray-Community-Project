import { PrismaClient } from "@prisma/client";
import * as bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding started...");

  // Clear existing data in reverse order of dependencies
  await prisma.notificationLog.deleteMany({});
  await prisma.reminderHistory.deleteMany({});
  await prisma.notification.deleteMany({});
  await prisma.whatsappLog.deleteMany({});
  await prisma.reminder.deleteMany({});
  await prisma.event.deleteMany({});
  await prisma.caseStudy.deleteMany({});
  await prisma.medicalRecord.deleteMany({});
  await prisma.child.deleteMany({});
  await prisma.visitor.deleteMany({});
  await prisma.inventoryTransaction.deleteMany({});
  await prisma.inventory.deleteMany({});
  await prisma.donationItem.deleteMany({});
  await prisma.donation.deleteMany({});
  await prisma.donor.deleteMany({});
  await prisma.user.deleteMany({});

  console.log("Cleared existing database tables.");

  // Create Users with notification preferences enabled by default
  const adminPassword = await bcrypt.hash("admin123", 10);
  const staffPassword = await bcrypt.hash("staff123", 10);

  await prisma.user.create({
    data: {
      username: "admin",
      password: adminPassword,
      name: "System Administrator",
      role: "ADMIN",
      emailNotificationsEnabled: true,
      whatsappNotificationsEnabled: true,
      inAppNotificationsEnabled: true,
    },
  });

  await prisma.user.create({
    data: {
      username: "staff",
      password: staffPassword,
      name: "Care Staff Member",
      role: "STAFF",
      emailNotificationsEnabled: true,
      whatsappNotificationsEnabled: true,
      inAppNotificationsEnabled: true,
    },
  });

  console.log("Seeded Users: admin, staff");
  console.log("No sample business records were seeded.");
  console.log("Seeding finished successfully.");
}

main()
  .catch((e) => {
    console.error("Error in seeding database:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
