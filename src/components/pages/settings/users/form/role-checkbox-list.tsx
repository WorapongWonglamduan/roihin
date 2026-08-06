"use client";

import { Controller, type Control } from "react-hook-form";
import { useTranslations } from "next-intl";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import type { UserFormValues } from "./config";

export function RoleCheckboxList({
  control,
  roles,
}: {
  control: Control<UserFormValues>;
  roles: { id: string; name: string }[];
}) {
  const t = useTranslations("admin.settings.users");

  return (
    <Controller
      name="roleIds"
      control={control}
      render={({ field }) => (
        <div className="flex flex-col gap-2">
          <Label>{t("fields.roles")}</Label>
          {roles.length === 0 && <p className="text-sm text-muted-foreground">{t("noRoles")}</p>}
          <div className="flex flex-col gap-2">
            {roles.map((role) => (
              <label key={role.id} className="flex items-center gap-2 text-sm">
                <Checkbox
                  checked={field.value.includes(role.id)}
                  onCheckedChange={(checked) =>
                    field.onChange(checked ? [...field.value, role.id] : field.value.filter((id) => id !== role.id))
                  }
                />
                {role.name}
              </label>
            ))}
          </div>
        </div>
      )}
    />
  );
}
