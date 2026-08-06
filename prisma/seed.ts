import bcrypt from "bcryptjs";
import { PERMISSION } from "../src/constants/permissions";
import { prisma } from "../src/lib/prisma";
import { OptionGroupKind, ProductMediaKind, ProductType } from "../src/generated/prisma/enums";
import type { Prisma } from "../src/generated/prisma/client";

async function seedStaff() {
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

// A flat solid-color square with a label, as a data: URI — no real product photography exists
// yet, and this needs no file on disk / storage driver to work (renders directly in <img src>,
// unlike a public/uploads path which would require an actual file to be present in each dev
// checkout).
function placeholderImage(hexColor: string, label: string): string {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800">` +
    `<rect width="800" height="800" fill="${hexColor}"/>` +
    `<text x="400" y="420" font-family="sans-serif" font-size="56" fill="#ffffff" text-anchor="middle">${label}</text>` +
    `</svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

function i18n(th: string, en: string): Prisma.InputJsonValue {
  return { th, en };
}

// Demo catalog covering every product "shape" the system supports, so all four can be browsed/
// tested end-to-end without needing real photography or .glb assets yet:
//   A. SIMPLE, zero option groups (stock tracked directly on Product)
//   B. CONFIGURATOR — SIZE + BEAD_CATALOG, the core customizable-bracelet flow (size picks bead
//      count, beads freely assigned from a flat pool)
//   C. VARIANT — WHOLE_PIECE only, a single-select choice (e.g. cord color), no beads at all
//   D. CONFIGURATOR — SIZE + WHOLE_PIECE + two BEAD_CATALOG groups, full combo, also exercises
//      multiple bead groups pooling into one flat assignable catalog (see OptionGroupKind's
//      schema comment)
//
// Re-running this is safe but not idempotent-by-content like the staff/role upserts above: each
// product is looked up by its unique slug and skipped entirely if it already exists, rather than
// reconciling every nested OptionGroup/Option/InventoryItem row on every run (this is throwaway
// dev demo data, not data that needs to converge to an exact shape over repeated seeds).
async function seedProducts() {
  await seedFinishedProduct();
  await seedSizeAndBeadsProduct();
  await seedWholePieceOnlyProduct();
  await seedFullComboProduct();
}

async function seedFinishedProduct() {
  const slug = "rose-quartz-classic";
  if (await prisma.product.findUnique({ where: { slug } })) return;

  await prisma.product.create({
    data: {
      slug,
      nameI18n: i18n("สร้อยข้อมือโรสควอตซ์ คลาสสิก", "Rose Quartz Classic Bracelet"),
      descriptionI18n: i18n(
        "สร้อยข้อมือหินโรสควอตซ์ทรงกลม ดีไซน์สำเร็จรูป ไม่ต้องปรับแต่ง พร้อมส่ง",
        "A ready-made round rose quartz bracelet — fixed design, no customization, ships as-is.",
      ),
      basePrice: 590,
      type: ProductType.SIMPLE,
      requiresModel: false,
      inventoryItem: { create: { nameI18n: i18n("สต็อก: โรสควอตซ์ คลาสสิก", "Stock: Rose Quartz Classic"), stock: 15 } },
      media: {
        create: [{ kind: ProductMediaKind.IMAGE, url: placeholderImage("#e8b4bc", "Rose Quartz"), isPrimary: true, sortOrder: 0 }],
      },
    },
  });
  console.log("Seeded product (no options):", slug);
}

async function seedSizeAndBeadsProduct() {
  const slug = "custom-gemstone-bracelet";
  if (await prisma.product.findUnique({ where: { slug } })) return;

  await prisma.product.create({
    data: {
      slug,
      nameI18n: i18n("สร้อยข้อมือหินมงคล ปรับแต่งได้", "Custom Gemstone Bracelet"),
      descriptionI18n: i18n(
        "เลือกไซส์ข้อมือแล้วจัดเรียงเม็ดหินได้อิสระทีละเม็ด",
        "Pick your wrist size, then freely arrange each bead's stone.",
      ),
      basePrice: 390,
      type: ProductType.CONFIGURATOR,
      requiresModel: true,
      media: {
        create: [{ kind: ProductMediaKind.IMAGE, url: placeholderImage("#8e7cc3", "Custom Gemstone"), isPrimary: true, sortOrder: 0 }],
      },
      optionGroups: {
        create: [
          {
            kind: OptionGroupKind.SIZE,
            nameI18n: i18n("ไซส์ข้อมือ", "Wrist size"),
            sortOrder: 0,
            options: {
              create: [
                { labelI18n: i18n("S (14 เม็ด)", "S (14 beads)"), priceDelta: 0, beadCount: 14 },
                { labelI18n: i18n("M (16 เม็ด)", "M (16 beads)"), priceDelta: 0, beadCount: 16 },
                { labelI18n: i18n("L (18 เม็ด)", "L (18 beads)"), priceDelta: 20, beadCount: 18 },
              ],
            },
          },
          {
            kind: OptionGroupKind.BEAD_CATALOG,
            nameI18n: i18n("เม็ดหินให้เลือก", "Beads"),
            sortOrder: 1,
            options: {
              create: [
                {
                  labelI18n: i18n("โรสควอตซ์", "Rose quartz"),
                  priceDelta: 0,
                  meshRef: "rose_quartz",
                  inventoryItem: { create: { nameI18n: i18n("หิน: โรสควอตซ์", "Bead: Rose quartz"), stock: 100 } },
                },
                {
                  labelI18n: i18n("อเมทิสต์", "Amethyst"),
                  priceDelta: 15,
                  meshRef: "amethyst",
                  inventoryItem: { create: { nameI18n: i18n("หิน: อเมทิสต์", "Bead: Amethyst"), stock: 80 } },
                },
                {
                  labelI18n: i18n("คริสตัลใส", "Clear crystal"),
                  priceDelta: 10,
                  meshRef: "clear_crystal",
                  inventoryItem: { create: { nameI18n: i18n("หิน: คริสตัลใส", "Bead: Clear crystal"), stock: 90 } },
                },
                {
                  labelI18n: i18n("เงินสเตอร์ลิง", "Sterling silver"),
                  priceDelta: 25,
                  meshRef: "sterling_silver",
                  inventoryItem: { create: { nameI18n: i18n("หิน: เงินสเตอร์ลิง", "Bead: Sterling silver"), stock: 40 } },
                },
              ],
            },
          },
        ],
      },
    },
  });
  console.log("Seeded product (SIZE + BEAD_CATALOG):", slug);
}

async function seedWholePieceOnlyProduct() {
  const slug = "minimal-cord-necklace";
  if (await prisma.product.findUnique({ where: { slug } })) return;

  await prisma.product.create({
    data: {
      slug,
      nameI18n: i18n("สร้อยคอเชือกถักมินิมอล", "Minimal Cord Necklace"),
      descriptionI18n: i18n("สร้อยคอเชือกถักเรียบง่าย เลือกสีเชือกได้ ไม่มีเม็ดหินให้ปรับแต่ง", "A simple braided cord necklace — choose a cord color, no beads to customize."),
      basePrice: 290,
      type: ProductType.VARIANT,
      requiresModel: false,
      media: {
        create: [{ kind: ProductMediaKind.IMAGE, url: placeholderImage("#6b705c", "Cord Necklace"), isPrimary: true, sortOrder: 0 }],
      },
      optionGroups: {
        create: [
          {
            kind: OptionGroupKind.WHOLE_PIECE,
            nameI18n: i18n("สีเชือก", "Cord color"),
            sortOrder: 0,
            options: {
              create: [
                {
                  labelI18n: i18n("ดำ", "Black"),
                  priceDelta: 0,
                  meshRef: "cord_black",
                  inventoryItem: { create: { nameI18n: i18n("เชือก: ดำ", "Cord: Black"), stock: 30 } },
                },
                {
                  labelI18n: i18n("น้ำตาล", "Brown"),
                  priceDelta: 0,
                  meshRef: "cord_brown",
                  inventoryItem: { create: { nameI18n: i18n("เชือก: น้ำตาล", "Cord: Brown"), stock: 25 } },
                },
                {
                  labelI18n: i18n("เทา", "Gray"),
                  priceDelta: 0,
                  meshRef: "cord_gray",
                  inventoryItem: { create: { nameI18n: i18n("เชือก: เทา", "Cord: Gray"), stock: 20 } },
                },
              ],
            },
          },
        ],
      },
    },
  });
  console.log("Seeded product (WHOLE_PIECE only):", slug);
}

async function seedFullComboProduct() {
  const slug = "full-custom-bracelet";
  if (await prisma.product.findUnique({ where: { slug } })) return;

  await prisma.product.create({
    data: {
      slug,
      nameI18n: i18n("สร้อยข้อมือดีไซน์พิเศษ ปรับแต่งเต็มรูปแบบ", "Full Custom Bracelet"),
      descriptionI18n: i18n(
        "เลือกไซส์ วัสดุสาย อัญมณีหลัก และจี้เสริมมงคล ครบทุกการปรับแต่ง",
        "Choose your size, cord material, main gemstone, and lucky charm — every option combined.",
      ),
      basePrice: 690,
      type: ProductType.CONFIGURATOR,
      requiresModel: true,
      media: {
        create: [{ kind: ProductMediaKind.IMAGE, url: placeholderImage("#c9a227", "Full Custom"), isPrimary: true, sortOrder: 0 }],
      },
      optionGroups: {
        create: [
          {
            kind: OptionGroupKind.SIZE,
            nameI18n: i18n("ไซส์ข้อมือ", "Wrist size"),
            sortOrder: 0,
            options: {
              create: [
                { labelI18n: i18n("S (14 เม็ด)", "S (14 beads)"), priceDelta: 0, beadCount: 14 },
                { labelI18n: i18n("M (16 เม็ด)", "M (16 beads)"), priceDelta: 0, beadCount: 16 },
                { labelI18n: i18n("L (18 เม็ด)", "L (18 beads)"), priceDelta: 15, beadCount: 18 },
              ],
            },
          },
          {
            kind: OptionGroupKind.WHOLE_PIECE,
            nameI18n: i18n("วัสดุสาย", "Cord material"),
            sortOrder: 1,
            options: {
              create: [
                {
                  labelI18n: i18n("สายหนัง", "Leather cord"),
                  priceDelta: 0,
                  meshRef: "cord_leather",
                  inventoryItem: { create: { nameI18n: i18n("สาย: หนัง", "Cord: Leather"), stock: 20 } },
                },
                {
                  labelI18n: i18n("สายเชือกถัก", "Braided cord"),
                  priceDelta: -20,
                  meshRef: "cord_braided",
                  inventoryItem: { create: { nameI18n: i18n("สาย: เชือกถัก", "Cord: Braided"), stock: 25 } },
                },
              ],
            },
          },
          {
            kind: OptionGroupKind.BEAD_CATALOG,
            nameI18n: i18n("อัญมณีหลัก", "Main gemstones"),
            sortOrder: 2,
            options: {
              create: [
                {
                  labelI18n: i18n("มุก", "Pearl"),
                  priceDelta: 20,
                  meshRef: "pearl",
                  inventoryItem: { create: { nameI18n: i18n("หิน: มุก", "Bead: Pearl"), stock: 60 } },
                },
                {
                  labelI18n: i18n("โกเมน", "Garnet"),
                  priceDelta: 15,
                  meshRef: "garnet",
                  inventoryItem: { create: { nameI18n: i18n("หิน: โกเมน", "Bead: Garnet"), stock: 50 } },
                },
              ],
            },
          },
          {
            // A second BEAD_CATALOG group — purely organizational (see OptionGroupKind's schema
            // comment): at the application layer these pool flat with the group above into one
            // freely-assignable catalog, nothing restricts which bead position uses which option.
            kind: OptionGroupKind.BEAD_CATALOG,
            nameI18n: i18n("จี้เสริมมงคล", "Lucky charms"),
            sortOrder: 3,
            options: {
              create: [
                {
                  labelI18n: i18n("จี้ทอง", "Gold charm"),
                  priceDelta: 30,
                  meshRef: "charm_gold",
                  inventoryItem: { create: { nameI18n: i18n("จี้: ทอง", "Charm: Gold"), stock: 15 } },
                },
                {
                  labelI18n: i18n("จี้เงิน", "Silver charm"),
                  priceDelta: 20,
                  meshRef: "charm_silver",
                  inventoryItem: { create: { nameI18n: i18n("จี้: เงิน", "Charm: Silver"), stock: 20 } },
                },
              ],
            },
          },
        ],
      },
    },
  });
  console.log("Seeded product (SIZE + WHOLE_PIECE + 2x BEAD_CATALOG):", slug);
}

async function main() {
  await seedStaff();
  await seedProducts();
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
