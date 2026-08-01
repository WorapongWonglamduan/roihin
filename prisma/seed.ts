import bcrypt from "bcryptjs";
import { PERMISSION } from "../src/constants/permissions";
import { prisma } from "../src/lib/prisma";

async function main() {
  const passwordHash = await bcrypt.hash("password123", 10);

  const adminRole = await prisma.role.upsert({
    where: { name: "Admin" },
    update: { permissions: Object.values(PERMISSION) },
    create: { name: "Admin", permissions: Object.values(PERMISSION) },
  });

  const staffUser = await prisma.staffUser.upsert({
    where: { email: "admin@roihin.local" },
    update: {},
    create: {
      email: "admin@roihin.local",
      name: "Roihin Admin",
      passwordHash,
      roles: {
        create: { roleId: adminRole.id },
      },
    },
  });

  console.log("Seeded staff user:", staffUser.email, "/ password123");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
