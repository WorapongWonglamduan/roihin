import bcrypt from "bcryptjs";
import type { Session } from "next-auth";
import { prisma } from "@/lib/prisma";
import { PERMISSION } from "@/constants/permissions";
import { OptionGroupKind } from "@/generated/prisma/enums";

// Deletes in FK-dependent-first order so a fresh DB (or one left over from a previous failed
// run) always wipes cleanly. Run this in `afterEach`, not `beforeEach` — leaves the DB empty
// for manual inspection if a test run gets interrupted.
export async function resetDb() {
  await prisma.orderItem.deleteMany();
  await prisma.shipment.deleteMany();
  await prisma.order.deleteMany();
  await prisma.savedDesign.deleteMany();
  await prisma.customerAccount.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.productMedia.deleteMany();
  await prisma.option.deleteMany();
  await prisma.optionGroup.deleteMany();
  await prisma.product.deleteMany();
  await prisma.inventoryItem.deleteMany();
  await prisma.staffUserRole.deleteMany();
  await prisma.role.deleteMany();
  await prisma.staffUser.deleteMany();
  await prisma.promotion.deleteMany();
}

// A staff user with every permission, a customer, and one product with a SIZE option
// (beadCount 2) and a BEAD_CATALOG option — enough to place a real order end-to-end.
export async function seedBasics() {
  const passwordHash = await bcrypt.hash("password123", 10);

  const role = await prisma.role.create({
    data: { name: "Admin", permissions: Object.values(PERMISSION) },
  });
  const staffUser = await prisma.staffUser.create({
    data: {
      email: "staff@test.local",
      name: "Test Staff",
      passwordHash,
      roles: { create: { roleId: role.id } },
    },
  });

  const customer = await prisma.customer.create({
    data: { email: "customer@test.local", passwordHash, name: "Test Customer" },
  });

  const sizeStock = await prisma.inventoryItem.create({
    data: { nameI18n: { th: "ไซส์ S", en: "Size S" }, stock: 10 },
  });
  const beadStock = await prisma.inventoryItem.create({
    data: { nameI18n: { th: "หินสีแดง", en: "Red stone" }, stock: 5 },
  });

  const product = await prisma.product.create({
    data: {
      slug: "test-bracelet",
      nameI18n: { th: "สร้อยทดสอบ", en: "Test bracelet" },
      descriptionI18n: { th: "", en: "" },
      basePrice: 100,
      isActive: true,
      requiresModel: false,
      optionGroups: {
        create: [
          {
            kind: OptionGroupKind.SIZE,
            nameI18n: { th: "ไซส์", en: "Size" },
            options: {
              create: [{ labelI18n: { th: "S", en: "S" }, priceDelta: 0, beadCount: 2, inventoryItemId: sizeStock.id }],
            },
          },
          {
            kind: OptionGroupKind.BEAD_CATALOG,
            nameI18n: { th: "หิน", en: "Beads" },
            options: {
              create: [{ labelI18n: { th: "แดง", en: "Red" }, priceDelta: 20, inventoryItemId: beadStock.id }],
            },
          },
        ],
      },
    },
    include: { optionGroups: { include: { options: true } } },
  });

  const sizeOption = product.optionGroups.find((g) => g.kind === OptionGroupKind.SIZE)!.options[0];
  const beadOption = product.optionGroups.find((g) => g.kind === OptionGroupKind.BEAD_CATALOG)!.options[0];

  return { role, staffUser, customer, product, sizeOption, beadOption, sizeStock, beadStock };
}

export function fakeStaffSession(staffUserId: string, permissions: string[]): Session {
  return {
    user: { id: staffUserId, principal: "staff", permissions, name: null, email: null, image: null },
    expires: new Date(Date.now() + 3_600_000).toISOString(),
  };
}

export function fakeCustomerSession(customerId: string): Session {
  return {
    user: { id: customerId, principal: "customer", name: null, email: null, image: null },
    expires: new Date(Date.now() + 3_600_000).toISOString(),
  };
}
