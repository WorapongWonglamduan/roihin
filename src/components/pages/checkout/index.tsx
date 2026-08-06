"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { DynamicFormFields } from "@/components/form/dynamic-form-fields";
import { shippingAddressFields, paymentSlipFields } from "./config";
import { useCheckoutPage } from "./helper";

export function CheckoutPage() {
  const t = useTranslations("shop.checkout");
  const { query, session, cart, form, result, slipForm } = useCheckoutPage();

  if (!query.hasHydrated || query.sessionStatus === "loading") {
    return <p className="p-8 text-sm text-muted-foreground">...</p>;
  }

  if (result.orderId) {
    return (
      <div className="mx-auto flex max-w-sm flex-1 flex-col items-center justify-center gap-4 p-8 text-center">
        <h1 className="text-2xl font-semibold">{t("successTitle")}</h1>
        <p>{t("successMessage", { orderId: result.orderId })}</p>

        {slipForm.submitted ? (
          <p className="rounded-lg border bg-muted/40 p-4 text-sm">{t("slipUpload.pendingReview")}</p>
        ) : (
          <form onSubmit={slipForm.submit} className="flex w-full flex-col gap-3 rounded-lg border p-4 text-left">
            <p className="text-sm font-medium">{t("slipUpload.title")}</p>
            <p className="text-xs text-muted-foreground">{t("slipUpload.description")}</p>
            <DynamicFormFields fields={paymentSlipFields} control={slipForm.control} />
            {slipForm.submitError && <p className="text-sm text-destructive">{slipForm.submitError}</p>}
            <Button type="submit" disabled={slipForm.isSubmitting}>
              {slipForm.isSubmitting ? t("slipUpload.submitting") : t("slipUpload.submit")}
            </Button>
          </form>
        )}

        <Button variant="ghost" nativeButton={false} render={<Link href="/" />}>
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

      <div className="flex flex-col gap-3 rounded-lg border p-4">
        <h2 className="text-sm font-medium text-muted-foreground">{t("orderSummaryTitle")}</h2>
        {cart.items.map((item) => (
          <div key={item.id} className="flex items-center gap-3 border-t border-border/60 pt-3 first:border-t-0 first:pt-0">
            {item.snapshotUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={item.snapshotUrl} alt={item.productName} className="h-14 w-14 shrink-0 rounded object-cover" />
            )}
            <div className="flex flex-1 flex-col gap-0.5">
              <span className="text-sm font-medium">{item.productName}</span>
              {(item.selections.size || item.selections.wholePiece.length > 0) && (
                <span className="text-xs text-muted-foreground">
                  {[item.selections.size?.label, ...item.selections.wholePiece.map((w) => w.label)]
                    .filter(Boolean)
                    .join(" · ")}
                </span>
              )}
              <span className="text-xs text-muted-foreground">
                {item.quantity} × {item.unitPrice.toLocaleString()}
              </span>
            </div>
            <span className="text-sm font-medium">{(item.unitPrice * item.quantity).toLocaleString()}</span>
          </div>
        ))}
      </div>

      <DynamicFormFields fields={shippingAddressFields} control={form.control} />
      {form.submitError && <p className="text-sm text-destructive">{form.submitError}</p>}
      <div className="flex items-center justify-between border-t pt-4">
        <span className="text-lg font-semibold">
          {t("total")}: {cart.total.toLocaleString()}
        </span>
        <Button type="submit" disabled={form.isSubmitting}>
          {form.isSubmitting ? t("submitting") : t("submit")}
        </Button>
      </div>
    </form>
  );
}
