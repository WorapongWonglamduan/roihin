"use client";

import { useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { DynamicFormFields } from "@/components/form/dynamic-form-fields";
import { AUTH_PROVIDER, ENABLED_OAUTH_PROVIDERS } from "@/constants/auth-providers";
import { loginFields } from "./config";
import { useCustomerLoginForm } from "./helper";

const PROVIDER_LABEL_KEY: Record<string, string> = {
  [AUTH_PROVIDER.GOOGLE]: "google",
  [AUTH_PROVIDER.FACEBOOK]: "facebook",
  [AUTH_PROVIDER.LINE]: "line",
};

// NextAuth redirects OAuth failures here as `?error=<code>` (pages.error points at this route —
// see CLAUDE.md's Authentication section). Codes not listed fall back to a generic message
// rather than collapsing everything into the account-linking message, which would actively
// mislead a user whose failure had nothing to do with account linking (e.g. a provider outage).
const SOCIAL_ERROR_MESSAGE_KEY: Record<string, string> = {
  OAuthAccountNotLinked: "socialLinkBlocked",
  AccessDenied: "socialAccessDenied",
};

export function CustomerLoginPage() {
  const t = useTranslations("shop.login");
  const searchParams = useSearchParams();
  const { control, submit, isSubmitting, submitError } = useCustomerLoginForm();
  const socialErrorCode = searchParams.get("error");
  const socialErrorMessage = socialErrorCode
    ? t(SOCIAL_ERROR_MESSAGE_KEY[socialErrorCode] ?? "socialGenericError")
    : null;

  return (
    <div className="flex flex-1 items-center justify-center bg-muted/30">
      <div className="flex w-full max-w-sm flex-col gap-3 rounded-lg border border-border bg-background p-8">
        <h1 className="mb-2 text-xl font-semibold text-foreground">{t("title")}</h1>

        {socialErrorMessage && <p className="text-sm text-destructive">{socialErrorMessage}</p>}

        <form onSubmit={submit} className="flex flex-col gap-4">
          <DynamicFormFields fields={loginFields} control={control} />
          {submitError && <p className="text-sm text-destructive">{t("invalidCredentials")}</p>}
          <Button type="submit" disabled={isSubmitting} className="w-full">
            {isSubmitting ? t("submitting") : t("submit")}
          </Button>
        </form>

        {ENABLED_OAUTH_PROVIDERS.length > 0 && (
          <>
            <div className="flex items-center gap-3 py-1 text-xs text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              {t("orDivider")}
              <span className="h-px flex-1 bg-border" />
            </div>

            {ENABLED_OAUTH_PROVIDERS.map((provider) => (
              <Button
                key={provider}
                type="button"
                variant="outline"
                onClick={() => signIn(provider, { callbackUrl: "/" })}
              >
                {t(PROVIDER_LABEL_KEY[provider])}
              </Button>
            ))}
          </>
        )}

        <p className="text-center text-sm text-muted-foreground">
          {t("noAccount")}{" "}
          <Link href="/register" className="font-medium text-primary hover:underline">
            {t("registerLink")}
          </Link>
        </p>
      </div>
    </div>
  );
}
