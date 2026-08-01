"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { DynamicFormFields } from "@/components/form/dynamic-form-fields";
import { registerFields } from "./config";
import { useCustomerRegisterForm } from "./helper";

const ERROR_KEY: Record<string, string> = {
  EMAIL_TAKEN: "emailTaken",
  EMAIL_LINKED_SOCIAL: "emailLinkedSocial",
  INVALID_INPUT: "invalidInput",
};

export function CustomerRegisterPage() {
  const t = useTranslations("shop.register");
  const { control, submit, isSubmitting, submitError } = useCustomerRegisterForm();

  return (
    <div className="flex flex-1 items-center justify-center bg-muted/30">
      <form
        onSubmit={submit}
        className="flex w-full max-w-sm flex-col gap-4 rounded-lg border border-border bg-background p-8"
      >
        <h1 className="text-xl font-semibold text-foreground">{t("title")}</h1>
        <DynamicFormFields fields={registerFields} control={control as never} />
        {submitError && (
          <p className="text-sm text-destructive">{t(ERROR_KEY[submitError] ?? "invalidInput")}</p>
        )}
        <Button type="submit" disabled={isSubmitting} className="w-full">
          {isSubmitting ? t("submitting") : t("submit")}
        </Button>
        <p className="text-center text-sm text-muted-foreground">
          {t("haveAccount")}{" "}
          <Link href="/login" className="font-medium text-primary hover:underline">
            {t("loginLink")}
          </Link>
        </p>
      </form>
    </div>
  );
}
