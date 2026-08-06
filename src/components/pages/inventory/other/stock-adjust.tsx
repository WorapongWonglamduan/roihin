"use client";

import { useLocale, useTranslations } from "next-intl";
import { ArrowLeft, Minus, Plus } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getLocalizedField } from "@/lib/i18n/content";
import { useStockAdjustPage } from "./stock-adjust-helper";

export function StockAdjust({ inventoryItemId }: { inventoryItemId: string }) {
  const t = useTranslations("admin.inventory.adjust");
  const locale = useLocale();
  const { item, movements, form } = useStockAdjustPage(inventoryItemId);

  if (item.isLoading) {
    return <p className="p-8 text-sm text-muted-foreground">{t("loading")}</p>;
  }

  return (
    <div className="flex max-w-xl flex-col gap-6 p-8">
      <Button variant="ghost" size="sm" className="-ml-2 w-fit" nativeButton={false} render={<Link href="/admin/inventory" />}>
        <ArrowLeft />
        {t("backToList")}
      </Button>

      <Card>
        <CardHeader>
          <CardTitle>{t("title", { name: item.data ? getLocalizedField(item.data.nameI18n, locale) : "" })}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <p className="text-sm text-muted-foreground">
            {t("currentStock")}: <span className="font-medium text-foreground">{item.data?.stock ?? 0}</span>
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
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">{t("historyTitle")}</CardTitle>
        </CardHeader>
        <CardContent>
          {movements.isLoading ? (
            <p className="text-sm text-muted-foreground">{t("loading")}</p>
          ) : movements.data.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("historyEmpty")}</p>
          ) : (
            <div className="overflow-hidden rounded-lg ring-1 ring-foreground/10">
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
                      <TableCell className="text-sm text-muted-foreground">
                        {new Date(movement.createdAt).toLocaleString(locale)}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{t(`historyType.${movement.type}`)}</Badge>
                      </TableCell>
                      <TableCell className={movement.delta >= 0 ? "text-emerald-600" : "text-destructive"}>
                        {movement.delta >= 0 ? `+${movement.delta}` : movement.delta}
                      </TableCell>
                      <TableCell>{movement.quantityAfter}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {movement.note ?? "-"}
                        {movement.createdBy?.name ? ` (${movement.createdBy.name})` : ""}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
