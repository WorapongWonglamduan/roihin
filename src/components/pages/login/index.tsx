"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { DynamicFormFields } from "@/components/form/dynamic-form-fields";
import { loginFields } from "./config";
import { useAdminLoginForm } from "./helper";

export function AdminLoginForm() {
  const t = useTranslations("admin.login");
  const { control, submit, isSubmitting, submitError } = useAdminLoginForm();

  return (
    <div className="flex flex-1 items-center justify-center bg-muted/30">
      <form
        onSubmit={submit}
        className="flex w-full max-w-sm flex-col gap-4 rounded-lg border border-border bg-background p-8"
      >
        <h1 className="text-xl font-semibold text-foreground">{t("title")}</h1>
        <DynamicFormFields fields={loginFields} control={control} />
        {submitError && <p className="text-sm text-destructive">{t("invalidCredentials")}</p>}
        <Button type="submit" disabled={isSubmitting} className="w-full">
          {isSubmitting ? t("submitting") : t("submit")}
        </Button>
        {process.env.NODE_ENV !== "production" && (
          <p className="text-center text-xs text-muted-foreground">{t("demoHint")}</p>
        )}
      </form>
    </div>
  );
}
