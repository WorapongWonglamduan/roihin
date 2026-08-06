"use client";

import { useLocale, useTranslations } from "next-intl";
import { Minus, Plus } from "lucide-react";
import { EntityDialog } from "@/components/ui/entity-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getLocalizedField } from "@/lib/i18n/content";
import { useStockAdjustDialog } from "./stock-adjust-dialog-helper";
import type { InventoryListItem } from "../list/helper";

export function StockAdjustDialog({
  open,
  onOpenChange,
  item,
  onAdjusted,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: InventoryListItem | null;
  onAdjusted: () => void;
}) {
  const t = useTranslations("admin.inventory.adjust");
  const locale = useLocale();
  const { movements, form } = useStockAdjustDialog(open ? (item?.id ?? null) : null, onAdjusted);
  // `item` is a snapshot from when the dialog opened — after a successful adjustment inside this
  // same dialog session, the freshly-reloaded movement history has the true current value; the
  // list row behind the dialog updates separately via onAdjusted's list.reload().
  const currentStock = movements.data[0]?.quantityAfter ?? item?.stock ?? 0;

  return (
    <EntityDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t("title", { name: item ? getLocalizedField(item.nameI18n, locale) : "" })}
      contentClassName="sm:max-w-xl"
    >
      <div className="flex flex-col gap-6">
        <p className="text-sm text-muted-foreground">
          {t("currentStock")}: <span className="font-medium text-foreground">{currentStock}</span>
        </p>

        <form onSubmit={form.submit} className="flex flex-col gap-4">
          <div className="flex gap-2">
            <Button
              type="button"
              variant={form.direction === "in" ? "default" : "outline"}
              className="flex-1"
              onClick={() => form.setDirection("in")}
            >
              <Plus />
              {t("directionIn")}
            </Button>
            <Button
              type="button"
              variant={form.direction === "out" ? "default" : "outline"}
              className="flex-1"
              onClick={() => form.setDirection("out")}
            >
              <Minus />
              {t("directionOut")}
            </Button>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="adjust-quantity">{t("quantityLabel")}</Label>
            <Input
              id="adjust-quantity"
              type="number"
              min={1}
              value={form.quantity}
              onChange={(e) => form.setQuantity(e.target.value)}
              required
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="adjust-reason">{t("reasonLabel")}</Label>
            <Textarea
              id="adjust-reason"
              value={form.reason}
              onChange={(e) => form.setReason(e.target.value)}
              placeholder={t("reasonPlaceholder")}
              required
            />
          </div>

          {form.submitError && <p className="text-sm text-destructive">{form.submitError}</p>}
          <Button type="submit" disabled={form.isSubmitting} className="w-fit">
            {form.isSubmitting ? t("submitting") : t("submit")}
          </Button>
        </form>

        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium">{t("historyTitle")}</p>
          {/* overflow-x-auto (not overflow-hidden) below — this table is the one thing in the
              dialog that can legitimately be wider than the dialog itself (5 columns of Thai
              text in a sm:max-w-xl box), so it scrolls on its own instead of clipping columns. */}
          {movements.isLoading ? (
            <p className="text-sm text-muted-foreground">{t("loading")}</p>
          ) : movements.data.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("historyEmpty")}</p>
          ) : (
            <div className="overflow-x-auto rounded-lg ring-1 ring-foreground/10">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("historyColumns.date")}</TableHead>
                    <TableHead>{t("historyColumns.type")}</TableHead>
                    <TableHead>{t("historyColumns.delta")}</TableHead>
                    <TableHead>{t("historyColumns.after")}</TableHead>
                    <TableHead>{t("historyColumns.note")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {movements.data.map((movement) => (
                    <TableRow key={movement.id}>
                      <TableCell className="text-sm whitespace-nowrap text-muted-foreground">
                        {new Date(movement.createdAt).toLocaleString(locale, { dateStyle: "short", timeStyle: "short" })}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <Badge variant="outline">{t(`historyType.${movement.type}`)}</Badge>
                      </TableCell>
                      <TableCell className={`whitespace-nowrap ${movement.delta >= 0 ? "text-emerald-600" : "text-destructive"}`}>
                        {movement.delta >= 0 ? `+${movement.delta}` : movement.delta}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">{movement.quantityAfter}</TableCell>
                      <TableCell className="min-w-40 text-sm text-muted-foreground">
                        {movement.note ?? "-"}
                        {movement.createdBy?.name ? ` (${movement.createdBy.name})` : ""}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </div>
    </EntityDialog>
  );
}
