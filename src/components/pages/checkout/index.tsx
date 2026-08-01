"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { DynamicFormFields } from "@/components/form/dynamic-form-fields";
import { shippingAddressFields } from "./config";
import { useCheckoutPage } from "./helper";

export function CheckoutPage() {
  const t = useTranslations("shop.checkout");
  const { query, session, cart, form, result } = useCheckoutPage();

  if (!query.hasHydrated || query.sessionStatus === "loading") {
    return <p className="p-8 text-sm text-muted-foreground">...</p>;
  }

  if (result.orderId) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
        <h1 className="text-2xl font-semibold">{t("successTitle")}</h1>
        <p>{t("successMessage", { orderId: result.orderId })}</p>
        <Button nativeButton={false} render={<Link href="/" />}>
          {t("backToShop")}
        </Button>
      </div>
    );
  }

  if (session.principal !== "customer") {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8">
        <p>{t("loginRequired")}</p>
        <Button nativeButton={false} render={<Link href="/login" />}>
          {t("loginButton")}
        </Button>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center p-8">
        <p className="text-muted-foreground">{t("empty")}</p>
      </div>
    );
  }

  return (
    <form onSubmit={form.submit} className="mx-auto flex max-w-lg flex-1 flex-col gap-6 p-8">
      <h1 className="text-2xl font-semibold">{t("title")}</h1>
      <DynamicFormFields fields={shippingAddressFields} control={form.control} />
      {form.submitError && <p className="text-sm text-destructive">{form.submitError}</p>}
      <div className="flex items-center justify-between border-t pt-4">
        <span className="text-lg font-semibold">{cart.total.toLocaleString()}</span>
        <Button type="submit" disabled={form.isSubmitting}>
          {form.isSubmitting ? t("submitting") : t("submit")}
        </Button>
      </div>
    </form>
  );
}
