import { Prisma } from "@/generated/prisma/client";
import { ProductMediaKind } from "@/generated/prisma/enums";

type Tx = Prisma.TransactionClient;

// Every product's media list has at most one primary per kind (IMAGE / MODEL) — not enforced at
// the DB level, so every mutation that touches `isPrimary` goes through these three helpers
// rather than a bare create/update/delete. Mirrors the stock auto-clear pattern already used for
// Option/InventoryItem (see POST /api/options).

export async function createProductMedia(tx: Tx, productId: string, kind: ProductMediaKind, url: string) {
  const last = await tx.productMedia.findFirst({ where: { productId, kind }, orderBy: { sortOrder: "desc" } });

  // The first item of a kind has nothing to conflict with, so it becomes primary automatically —
  // every product gets exactly one primary per kind "for free" without a separate default-picking
  // step anywhere else that reads media.
  return tx.productMedia.create({
    data: { productId, kind, url, sortOrder: (last?.sortOrder ?? -1) + 1, isPrimary: last === null },
  });
}

export async function setPrimaryProductMedia(tx: Tx, productId: string, mediaId: string, kind: ProductMediaKind) {
  await tx.productMedia.updateMany({ where: { productId, kind, isPrimary: true }, data: { isPrimary: false } });
  await tx.productMedia.update({ where: { id: mediaId }, data: { isPrimary: true } });
}

export async function deleteProductMediaAndPromoteNext(tx: Tx, productId: string, mediaId: string) {
  const deleted = await tx.productMedia.delete({ where: { id: mediaId } });
  if (!deleted.isPrimary) return;

  // Don't let a product silently end up with zero primary of a kind while other media of that
  // kind still exists — promote the next one in line.
  const next = await tx.productMedia.findFirst({
    where: { productId, kind: deleted.kind },
    orderBy: { sortOrder: "asc" },
  });
  if (next) await tx.productMedia.update({ where: { id: next.id }, data: { isPrimary: true } });
}
