"use client";

import { useTranslations } from "next-intl";
import { ArrowLeft } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DynamicFormFields } from "@/components/form/dynamic-form-fields";
import { getUserFields } from "./config";
import { RoleCheckboxList } from "./role-checkbox-list";
import { useUserFormPage } from "./helper";

export function UserForm({ userId }: { userId?: string }) {
  const t = useTranslations("admin.settings.users");
  const { form, roles, isEdit } = useUserFormPage(userId);

  if (form.isLoadingInitial) {
    return <p className="p-8 text-sm text-muted-foreground">{t("loading")}</p>;
  }

  return (
    <div className="flex max-w-xl flex-col gap-6 p-8">
      <Button variant="ghost" size="sm" className="-ml-2 w-fit" nativeButton={false} render={<Link href="/admin/settings/users" />}>
        <ArrowLeft />
        {t("backToList")}
      </Button>

      <Card>
        <CardHeader>
          <CardTitle>{userId ? t("editTitle") : t("addTitle")}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={form.submit} className="flex flex-col gap-6">
            {/* See settings/roles/form/index.tsx's comment on this same cast — a precisely-typed
                Control<UserFormValues> isn't assignable to the shared wrappers' Control<any>. */}
            <DynamicFormFields fields={getUserFields(isEdit)} control={form.control as never} />
            <RoleCheckboxList control={form.control} roles={roles} />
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
