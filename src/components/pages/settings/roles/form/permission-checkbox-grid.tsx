"use client";

import { Controller, type Control } from "react-hook-form";
import { useTranslations } from "next-intl";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { PERMISSION } from "@/constants/permissions";
import type { RoleFormValues } from "./config";

const GROUPED_PERMISSIONS = Object.values(PERMISSION).reduce<Record<string, string[]>>((groups, permission) => {
  const [resource] = permission.split(".");
  (groups[resource] ??= []).push(permission);
  return groups;
}, {});

export function PermissionCheckboxGrid({ control }: { control: Control<RoleFormValues> }) {
  const t = useTranslations("admin.settings.roles");

  return (
    <Controller
      name="permissions"
      control={control}
      render={({ field }) => (
        <div className="flex flex-col gap-3">
          <Label>{t("fields.permissions")}</Label>
          <div className="flex flex-col gap-3">
            {Object.entries(GROUPED_PERMISSIONS).map(([resource, permissions]) => (
              <div key={resource} className="flex flex-col gap-1.5 rounded-lg border p-3">
                <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">{resource}</span>
                <div className="flex flex-wrap gap-x-4 gap-y-2">
                  {permissions.map((permission) => (
                    <label key={permission} className="flex items-center gap-2 text-sm">
                      <Checkbox
                        checked={field.value.includes(permission)}
                        onCheckedChange={(checked) =>
                          field.onChange(
                            checked ? [...field.value, permission] : field.value.filter((p) => p !== permission),
                          )
                        }
                      />
                      {permission}
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    />
  );
}
