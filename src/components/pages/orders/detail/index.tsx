"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowLeft, MapPin, Package, Receipt, User } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { OrderStatus, OptionGroupKind } from "@/generated/prisma/enums";
import { getLocalizedField } from "@/lib/i18n/content";
import { formatCurrency } from "@/lib/format-currency";
import { stringToColor } from "@/lib/color";
import { hasPermission } from "@/lib/permissions";
import { PERMISSION } from "@/constants/permissions";
import { useOrderDetailPage, type OrderDetail } from "./helper";

function resolveCustomization(
  product: OrderDetail["items"][number]["product"],
  customization: OrderDetail["items"][number]["customization"],
  locale: string,
  deletedLabel: string,
) {
  const sizeGroup = product.optionGroups.find((group) => group.kind === OptionGroupKind.SIZE);
  const sizeOption = sizeGroup?.options.find((option) => option.id === customization.sizeOptionId) ?? null;

  // Orders placed before the per-bead customization migration stored the old flat
  // { [groupId]: optionId } shape with no wholePiece/beads/sizeOptionId keys at all — guard
  // against that (and any other malformed JSON) rather than assuming the current shape.
  const wholePieceLabels = Object.entries(customization.wholePiece ?? {}).map(([groupId, optionId]) => {
    const group = product.optionGroups.find((candidate) => candidate.id === groupId);
    const option = group?.options.find((candidate) => candidate.id === optionId);
    return option ? getLocalizedField(option.labelI18n, locale) : deletedLabel;
  });

  const beadPoolById = new Map(
    product.optionGroups
      .filter((group) => group.kind === OptionGroupKind.BEAD_CATALOG)
      .flatMap((group) => group.options)
      .map((option) => [option.id, option]),
  );
  const beads = (customization.beads ?? []).map((optionId) => {
    const option = beadPoolById.get(optionId);
    return option
      ? { label: getLocalizedField(option.labelI18n, locale), color: stringToColor(option.meshRef ?? option.id) }
      : { label: deletedLabel, color: "#9ca3af" };
  });

  return {
    sizeLabel: sizeOption ? getLocalizedField(sizeOption.labelI18n, locale) : null,
    beadCount: sizeOption?.beadCount ?? beads.length,
    wholePieceLabels,
    beads,
  };
}

function SectionCard({
  icon: Icon,
  title,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Icon className="size-4 text-muted-foreground" />
          <CardTitle className="text-base">{title}</CardTitle>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col gap-1">{children}</CardContent>
    </Card>
  );
}

function PaymentSection({
  order,
  canApprove,
  paymentActions,
  t,
}: {
  order: OrderDetail;
  canApprove: boolean;
  paymentActions: ReturnType<typeof useOrderDetailPage>["paymentActions"];
  t: ReturnType<typeof useTranslations>;
}) {
  const [isRejecting, setIsRejecting] = useState(false);
  const [reason, setReason] = useState("");

  if (!order.paymentSlipUrl && !order.paymentApprovedAt && !order.paymentRejectedReason) {
    return (
      <SectionCard icon={Receipt} title={t("payment.title")}>
        <p className="text-sm text-muted-foreground">{t("payment.noSlipYet")}</p>
      </SectionCard>
    );
  }

  return (
    <SectionCard icon={Receipt} title={t("payment.title")}>
      {order.paymentSlipUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={order.paymentSlipUrl} alt="" className="max-h-64 w-fit rounded border object-contain" />
      )}
      {order.paymentApprovedAt && (
        <p className="text-sm text-emerald-600">{t("payment.approvedAt", { date: new Date(order.paymentApprovedAt).toLocaleString() })}</p>
      )}
      {order.paymentRejectedReason && (
        <p className="text-sm text-destructive">{t("payment.rejectedReason", { reason: order.paymentRejectedReason })}</p>
      )}

      {canApprove && order.status === "pending_payment" && order.paymentSlipUrl && (
        <div className="flex flex-col gap-2 pt-2">
          {isRejecting ? (
            <>
              <Textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={t("payment.rejectReasonPlaceholder")}
              />
              <div className="flex gap-2">
                <Button
                  variant="destructive"
                  size="sm"
                  disabled={paymentActions.isRejecting || !reason.trim()}
                  onClick={async () => {
                    await paymentActions.reject(reason);
                    setIsRejecting(false);
                    setReason("");
                  }}
                >
                  {t("payment.confirmReject")}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setIsRejecting(false)}>
                  {t("payment.cancel")}
                </Button>
              </div>
            </>
          ) : (
            <div className="flex gap-2">
              <Button size="sm" disabled={paymentActions.isApproving} onClick={paymentActions.approve}>
                {paymentActions.isApproving ? t("payment.approving") : t("payment.approve")}
              </Button>
              <Button variant="outline" size="sm" onClick={() => setIsRejecting(true)}>
                {t("payment.reject")}
              </Button>
            </div>
          )}
          {paymentActions.error && <p className="text-sm text-destructive">{paymentActions.error}</p>}
        </div>
      )}
    </SectionCard>
  );
}

export function OrderDetailPage({ orderId }: { orderId: string }) {
  const t = useTranslations("admin.orders");
  const locale = useLocale();
  const { data: session } = useSession();
  const { query, statusForm, paymentActions } = useOrderDetailPage(orderId);

  if (query.isLoading) return <p className="p-8 text-sm text-muted-foreground">{t("loading")}</p>;
  if (!query.order) return <p className="p-8 text-sm text-destructive">{t("notFound")}</p>;

  const order = query.order;
  const address = order.shippingAddress;
  const canApprovePayments = hasPermission(session, PERMISSION.PAYMENTS_APPROVE);

  return (
    <div className="flex max-w-2xl flex-col gap-6 p-8">
      <div>
        <Button
          variant="ghost"
          size="sm"
          className="-ml-2 mb-2"
          nativeButton={false}
          render={<Link href="/admin/orders" />}
        >
          <ArrowLeft />
          {t("backToList")}
        </Button>
        <h1 className="text-2xl font-semibold">
          {t("detailTitle")} #{order.id.slice(0, 10)}
        </h1>
      </div>

      <Card>
        <CardContent className="flex flex-wrap items-center gap-3 pt-4">
          <Select
            items={Object.values(OrderStatus).map((value) => ({ value, label: t(`status.${value}`) }))}
            value={statusForm.status}
            onValueChange={(value) => statusForm.setStatus(value ?? "")}
          >
            <SelectTrigger className="w-56">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.values(OrderStatus).map((value) => (
                <SelectItem key={value} value={value}>
                  {t(`status.${value}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button onClick={statusForm.save} disabled={statusForm.isSaving}>
            {statusForm.isSaving ? t("saving") : t("saveStatus")}
          </Button>
          {statusForm.saveError && <p className="text-sm text-destructive">{statusForm.saveError}</p>}
        </CardContent>
      </Card>

      <PaymentSection order={order} canApprove={canApprovePayments} paymentActions={paymentActions} t={t} />

      <SectionCard icon={User} title={t("customer")}>
        <p className="text-sm">{order.customer.name ?? "-"}</p>
        <p className="text-sm text-muted-foreground">{order.customer.email}</p>
        {order.customer.phone && <p className="text-sm text-muted-foreground">{order.customer.phone}</p>}
      </SectionCard>

      <SectionCard icon={MapPin} title={t("shippingAddress")}>
        <p className="text-sm">{address.recipientName}</p>
        <p className="text-sm">{address.phone}</p>
        <p className="text-sm">
          {address.addressLine}, {address.district}, {address.province} {address.postalCode}
        </p>
      </SectionCard>

      <SectionCard icon={Package} title={t("items")}>
        <div className="flex flex-col gap-4">
          {order.items.map((item) => {
            const resolved = resolveCustomization(item.product, item.customization, locale, t("deletedOption"));
            return (
              <div key={item.id} className="flex gap-4 border-t border-border/60 pt-4 first:border-t-0 first:pt-0">
                {item.snapshotUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.snapshotUrl} alt="" className="h-20 w-20 rounded border object-cover" />
                )}
                <div className="flex flex-1 flex-col gap-1 text-sm">
                  <span className="font-medium">{getLocalizedField(item.product.nameI18n, locale)}</span>
                  <span className="text-muted-foreground">
                    {t("quantity")}: {item.quantity} × {formatCurrency(item.unitPrice)}
                  </span>
                  {resolved.sizeLabel && (
                    <span className="text-muted-foreground">
                      {t("size")}: {resolved.sizeLabel} ({t("beadCountLabel", { count: resolved.beadCount })})
                    </span>
                  )}
                  {resolved.wholePieceLabels.length > 0 && (
                    <span className="text-muted-foreground">
                      {t("cord")}: {resolved.wholePieceLabels.join(", ")}
                    </span>
                  )}
                  {resolved.beads.length > 0 && (
                    <>
                      <div className="flex flex-wrap gap-1">
                        {resolved.beads.map((bead, index) => (
                          <span
                            key={index}
                            title={bead.label}
                            className="size-3 shrink-0 rounded-full ring-1 ring-foreground/10"
                            style={{ backgroundColor: bead.color }}
                          />
                        ))}
                      </div>
                      <details className="text-xs text-muted-foreground">
                        <summary className="cursor-pointer select-none">{t("showAllBeads")}</summary>
                        <ol className="mt-1 list-inside list-decimal">
                          {resolved.beads.map((bead, index) => (
                            <li key={index}>{bead.label}</li>
                          ))}
                        </ol>
                      </details>
                    </>
                  )}
                </div>
              </div>
            );
          })}
          <p className="border-t border-border/60 pt-4 text-right font-semibold">
            {t("total")}: {formatCurrency(order.totalPrice)}
          </p>
        </div>
      </SectionCard>
    </div>
  );
}
