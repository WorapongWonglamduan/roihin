"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { EntityFormDialog } from "@/components/ui/entity-form-dialog";
import { useEntityFormDialog } from "@/hooks/useEntityFormDialog";
import { OptionGroupKind } from "@/generated/prisma/enums";
import { PRODUCT_TYPE, type ProductTypeValue } from "@/constants/product-types";
import { MediaManager } from "./media-manager";
import { useEntityMedia } from "./media-helper";
import { usePendingMedia } from "./pending-media-helper";
import {
  optionFields,
  optionSchema,
  optionDefaultValues,
  sizeOptionFields,
  sizeOptionSchema,
  sizeOptionDefaultValues,
  type OptionFormValues,
  type SizeOptionFormValues,
} from "./config";
import type { OptionItem } from "./helper";

interface OptionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  groupId: string;
  groupKind: OptionGroupKind;
  // The parent product's type — governs whether this option's media gallery shows an images
  // section (VARIANT) or a models section (CONFIGURATOR). SIZE-kind options never show either,
  // regardless of productType.
  productType: ProductTypeValue;
  option: OptionItem | null;
  onSaved: () => void;
}

// Mounts only for an existing option (edit mode) — a separate component so useEntityMedia is
// only ever called while actually rendered, same "don't call the real hook conditionally" trick
// as ProductManageSections in product-manage-dialog.tsx.
function OptionMediaSection({
  optionId,
  sections,
}: {
  optionId: string;
  sections: ("images" | "models")[];
}) {
  const media = useEntityMedia(`/api/options/${optionId}`);
  return <MediaManager media={media} sections={sections} />;
}

export function OptionDialog({
  open,
  onOpenChange,
  groupId,
  groupKind,
  productType,
  option,
  onSaved,
}: OptionDialogProps) {
  const t = useTranslations("admin.products.options");
  const tCommon = useTranslations("common");
  const isSize = groupKind === OptionGroupKind.SIZE;

  const sections: ("images" | "models")[] = isSize
    ? []
    : productType === PRODUCT_TYPE.VARIANT
      ? ["images"]
      : productType === PRODUCT_TYPE.CONFIGURATOR
        ? ["models"]
        : [];

  // Lets the media gallery be usable on the option's create form itself, before the option
  // exists — same MediaManager UI as edit mode, just backed by local state until the create
  // submit links these into real OptionMedia rows (see transformCreateBody below). Called
  // unconditionally (cheap, no-op when unused) so it's available regardless of create/edit mode.
  const pendingMedia = usePendingMedia();

  // This component stays mounted across dialog open/close (parent renders it whenever
  // optionDialog.editing is set, independent of `open`), so without this a previous "add
  // option" session's uploaded photos/models would still show up the next time the dialog
  // opens fresh for a new create.
  useEffect(() => {
    if (open && !option) pendingMedia.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, option]);

  const { control, submit, isSubmitting, submitError } = useEntityFormDialog<
    OptionItem,
    OptionFormValues | SizeOptionFormValues
  >({
    open,
    editing: option,
    schema: isSize ? sizeOptionSchema : optionSchema,
    defaultValues: isSize ? sizeOptionDefaultValues : optionDefaultValues,
    baseEndpoint: "/api/options",
    toFormValues: (item) => ({
      labelI18n: item.labelI18n,
      priceDelta: Number(item.priceDelta),
      meshRef: item.meshRef ?? "",
      ...(isSize ? { beadCount: item.beadCount ?? 1 } : {}),
    }),
    transformCreateBody: (values) => ({
      ...values,
      optionGroupId: groupId,
      media: pendingMedia.pendingItems.map(
        ({ kind, url, isPrimary, sortOrder }) => ({
          kind,
          url,
          isPrimary,
          sortOrder,
        }),
      ),
    }),
    onSuccess: () => {
      onOpenChange(false);
      onSaved();
      toast.success(tCommon("toast.saved"));
    },
  });

  return (
    <EntityFormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={option ? t("editTitle") : t("addTitle")}
      fields={isSize ? sizeOptionFields : optionFields}
      control={control}
      isSubmitting={isSubmitting}
      submitError={submitError}
      onSubmit={submit}
      saveLabel={t("save")}
      savingLabel={t("saving")}
      cancelLabel={t("cancel")}
    >
      {sections.length > 0 &&
        (option ? (
          <OptionMediaSection optionId={option.id} sections={sections} />
        ) : (
          <MediaManager media={pendingMedia} sections={sections} />
        ))}
    </EntityFormDialog>
  );
}
