"use client";

import { useTranslations } from "next-intl";
import { ArrowLeft } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DynamicFormFields } from "@/components/form/dynamic-form-fields";
import { roleFields } from "./config";
import { PermissionCheckboxGrid } from "./permission-checkbox-grid";
import { useRoleFormPage } from "./helper";

export function RoleForm({ roleId }: { roleId?: string }) {
  const t = useTranslations("admin.settings.roles");
  const { form } = useRoleFormPage(roleId);

  if (form.isLoadingInitial) {
    return <p className="p-8 text-sm text-muted-foreground">{t("loading")}</p>;
  }

  return (
    <div className="flex max-w-xl flex-col gap-6 p-8">
      <Button variant="ghost" size="sm" className="-ml-2 w-fit" nativeButton={false} render={<Link href="/admin/settings/roles" />}>
        <ArrowLeft />
        {t("backToList")}
      </Button>

      <Card>
        <CardHeader>
          <CardTitle>{roleId ? t("editTitle") : t("addTitle")}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={form.submit} className="flex flex-col gap-6">
            {/* DynamicFormFields' shared field wrappers all declare `control: Control<any>` — a
                precisely-typed Control<RoleFormValues> isn't assignable to that (RHF's Control
                is invariant on field-name unions in a way index-signature types aren't), so this
                boundary needs a cast; PermissionCheckboxGrid below stays precisely typed. */}
            <DynamicFormFields fields={roleFields} control={form.control as never} />
            <PermissionCheckboxGrid control={form.control} />
            {form.submitError && <p className="text-sm text-destructive">{form.submitError}</p>}
            <Button type="submit" disabled={form.isSubmitting} className="w-fit">
              {form.isSubmitting ? t("saving") : t("save")}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
