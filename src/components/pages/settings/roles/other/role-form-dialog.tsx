"use client";

import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { EntityFormDialog } from "@/components/ui/entity-form-dialog";
import { useEntityFormDialog } from "@/hooks/useEntityFormDialog";
import { roleFields, roleSchema, roleDefaultValues, type RoleFormValues } from "../form/config";
import { PermissionCheckboxGrid } from "../form/permission-checkbox-grid";
import type { RoleListItem } from "../list/helper";

export function RoleFormDialog({
  open,
  onOpenChange,
  editing,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: RoleListItem | null;
  onSaved: () => void;
}) {
  const t = useTranslations("admin.settings.roles");
  const tCommon = useTranslations("common");

  const { control, submit, isSubmitting, submitError } = useEntityFormDialog<RoleListItem, RoleFormValues>({
    open,
    editing,
    schema: roleSchema,
    defaultValues: roleDefaultValues,
    baseEndpoint: "/api/roles",
    toFormValues: (item) => ({ name: item.name, permissions: item.permissions }),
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
      title={editing ? t("editTitle") : t("addTitle")}
      fields={roleFields}
      control={control as never}
      isSubmitting={isSubmitting}
      submitError={submitError}
      onSubmit={submit}
      saveLabel={t("save")}
      savingLabel={t("saving")}
      cancelLabel={t("cancel")}
      contentClassName="sm:max-w-lg max-h-[85vh] overflow-y-auto"
    >
      <PermissionCheckboxGrid control={control} />
    </EntityFormDialog>
  );
}
