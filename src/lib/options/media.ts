import { Prisma } from "@/generated/prisma/client";
import { ProductMediaKind } from "@/generated/prisma/enums";

type Tx = Prisma.TransactionClient;

// Mirrors src/lib/products/media.ts exactly, targeting OptionMedia/optionId instead of
// ProductMedia/productId — kept as a separate file rather than a generic helper because
// tx.optionMedia and tx.productMedia are distinctly-typed Prisma delegates (a generic version
// would need `any`, against this repo's strict-no-`any` rule). Every option's media list has at
// most one primary per kind (IMAGE / MODEL) — not enforced at the DB level, so every mutation
// that touches `isPrimary` goes through these three helpers rather than a bare create/update/delete.

export async function createOptionMedia(
  tx: Tx,
  optionId: string,
  kind: ProductMediaKind,
  url: string,
) {
  const last = await tx.optionMedia.findFirst({
    where: { optionId, kind },
    orderBy: { sortOrder: "desc" },
  });

  // The first item of a kind has nothing to conflict with, so it becomes primary automatically —
  // every option gets exactly one primary per kind "for free" without a separate default-picking
  // step anywhere else that reads media.
  return tx.optionMedia.create({
    data: {
      optionId,
      kind,
      url,
      sortOrder: (last?.sortOrder ?? -1) + 1,
      isPrimary: last === null,
    },
  });
}

export async function setPrimaryOptionMedia(
  tx: Tx,
  optionId: string,
  mediaId: string,
  kind: ProductMediaKind,
) {
  await tx.optionMedia.updateMany({
    where: { optionId, kind, isPrimary: true },
    data: { isPrimary: false },
  });
  await tx.optionMedia.update({
    where: { id: mediaId },
    data: { isPrimary: true },
  });
}

export async function deleteOptionMediaAndPromoteNext(
  tx: Tx,
  optionId: string,
  mediaId: string,
) {
  const deleted = await tx.optionMedia.delete({ where: { id: mediaId } });
  if (!deleted.isPrimary) return;

  // Don't let an option silently end up with zero primary of a kind while other media of that
  // kind still exists — promote the next one in line.
  const next = await tx.optionMedia.findFirst({
    where: { optionId, kind: deleted.kind },
    orderBy: { sortOrder: "asc" },
  });
  if (next)
    await tx.optionMedia.update({
      where: { id: next.id },
      data: { isPrimary: true },
    });
}
