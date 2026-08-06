"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { EntityFormDialog } from "@/components/ui/entity-form-dialog";
import { useEntityFormDialog } from "@/hooks/useEntityFormDialog";
import { getUserFields, getUserSchema, userDefaultValues, type UserFormValues } from "../form/config";
import { RoleCheckboxList } from "../form/role-checkbox-list";
import type { StaffUserListItem } from "../list/helper";

interface RoleOption {
  id: string;
  name: string;
}

// Rendered with `key={editing?.id ?? "create"}` by the list page (see list/index.tsx) — schema
// differs between create/edit (password required only on create), and react-hook-form freezes
// its resolver/defaultValues at mount, so switching modes on a *persistent* dialog instance (add
// → close → edit, or edit user A → edit user B) needs a fresh mount to pick up the right schema.
export function UserFormDialog({
  open,
  onOpenChange,
  editing,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing: StaffUserListItem | null;
  onSaved: () => void;
}) {
  const t = useTranslations("admin.settings.users");
  const tCommon = useTranslations("common");
  const [roles, setRoles] = useState<RoleOption[]>([]);
  const isEdit = Boolean(editing);

  useEffect(() => {
    fetch("/api/roles?limit=100")
      .then((res) => res.json())
      .then((body) => setRoles(body.data ?? []));
  }, []);

  const schema = useMemo(() => getUserSchema(isEdit), [isEdit]);

  const { control, submit, isSubmitting, submitError } = useEntityFormDialog<StaffUserListItem, UserFormValues>({
    open,
    editing,
    schema,
    defaultValues: userDefaultValues,
    baseEndpoint: "/api/staff-users",
    toFormValues: (item) => ({
      email: item.email,
      name: item.name,
      password: "",
      isActive: item.isActive,
      roleIds: item.roles.map((r) => r.role.id),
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
      title={editing ? t("editTitle") : t("addTitle")}
      fields={getUserFields(isEdit)}
      control={control as never}
      isSubmitting={isSubmitting}
      submitError={submitError}
      onSubmit={submit}
      saveLabel={t("save")}
      savingLabel={t("saving")}
      cancelLabel={t("cancel")}
      contentClassName="sm:max-w-lg max-h-[85vh] overflow-y-auto"
    >
      <RoleCheckboxList control={control} roles={roles} />
    </EntityFormDialog>
  );
}
