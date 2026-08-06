"use client";

import { useTranslations, useLocale } from "next-intl";
import { Boxes, MoreHorizontal, PackageOpen, Pencil, Plus, Scale, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LOW_STOCK_THRESHOLD } from "@/constants/inventory";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EntityDialog } from "@/components/ui/entity-dialog";
import { getLocalizedField } from "@/lib/i18n/content";
import { InventoryFormDialog } from "../other/inventory-form-dialog";
import { StockAdjustDialog } from "../other/stock-adjust-dialog";
import { useInventoryListPage } from "./helper";

export function InventoryList() {
  const t = useTranslations("admin.inventory");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const { table, pagination, actions, dialog, formDialog, adjustDialog } = useInventoryListPage();

  return (
    <div className="flex flex-col gap-4 p-8">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
              <Boxes className="size-4.5 text-primary" />
            </div>
            <div>
              <CardTitle>{t("title")}</CardTitle>
              <CardDescription>{t("itemCount", { count: pagination.total })}</CardDescription>
            </div>
          </div>
          <CardAction>
            <Button onClick={actions.openCreate}>
              <Plus />
              {t("addButton")}
            </Button>
          </CardAction>
        </CardHeader>

        <CardContent className="flex flex-col gap-4">
          <div className="overflow-hidden rounded-lg ring-1 ring-foreground/10">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("columns.name")}</TableHead>
                  <TableHead>{t("columns.stock")}</TableHead>
                  <TableHead>{t("columns.linkedOption")}</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {table.isLoading &&
                  Array.from({ length: 3 }).map((_, index) => (
                    <TableRow key={index}>
                      {Array.from({ length: 4 }).map((__, cellIndex) => (
                        <TableCell key={cellIndex}>
                          <Skeleton className="h-4 w-full max-w-32" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}

                {!table.isLoading &&
                  table.items.map((inventoryItem) => (
                    <TableRow key={inventoryItem.id}>
                      <TableCell className="font-medium">
                        {getLocalizedField(inventoryItem.nameI18n, locale)}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span>{inventoryItem.stock}</span>
                          {inventoryItem.stock < (inventoryItem.lowStockThreshold ?? LOW_STOCK_THRESHOLD) && (
                            <Badge variant="destructive">{t("lowStockBadge")}</Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {inventoryItem.product
                          ? getLocalizedField(inventoryItem.product.nameI18n, locale)
                          : inventoryItem.option
                            ? `${getLocalizedField(inventoryItem.option.optionGroup.product.nameI18n, locale)} → ${getLocalizedField(inventoryItem.option.labelI18n, locale)}`
                            : t("unlinked")}
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-end">
                          <DropdownMenu>
                            <DropdownMenuTrigger
                              render={<Button variant="ghost" size="icon-sm" />}
                            >
                              <MoreHorizontal />
                              <span className="sr-only">{tCommon("actions")}</span>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => actions.openEdit(inventoryItem)}>
                                <Pencil />
                                {t("edit")}
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => actions.openAdjust(inventoryItem)}>
                                <Scale />
                                {t("adjustStock")}
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                variant="destructive"
                                onClick={() => actions.requestDelete(inventoryItem)}
                              >
                                <Trash2 />
                                {t("delete")}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>

            {!table.isLoading && table.items.length === 0 && (
              <div className="flex flex-col items-center gap-2 py-12 text-center text-sm text-muted-foreground">
                <PackageOpen className="size-8 text-muted-foreground/50" />
                {t("empty")}
              </div>
            )}
          </div>

          {table.error && <p className="text-sm text-destructive">{table.error}</p>}

          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>{t("itemCount", { count: pagination.total })}</span>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={pagination.page <= 1}
                onClick={() => pagination.setPage(pagination.page - 1)}
              >
                {tCommon("pagination.previous")}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={pagination.page * pagination.limit >= pagination.total}
                onClick={() => pagination.setPage(pagination.page + 1)}
              >
                {tCommon("pagination.next")}
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <EntityDialog
        open={dialog.open}
        onOpenChange={(open) => {
          if (!open) dialog.onClose();
        }}
        title={t("confirmDeleteTitle")}
        description={
          dialog.deleteError ??
          (dialog.pendingDelete
            ? t("confirmDeleteDescription", { name: getLocalizedField(dialog.pendingDelete.nameI18n, locale) })
            : undefined)
        }
        footer={
          <>
            <Button variant="outline" onClick={dialog.onClose}>
              {t("cancel")}
            </Button>
            <Button variant="destructive" onClick={dialog.onConfirm}>
              {t("delete")}
            </Button>
          </>
        }
      />

      <InventoryFormDialog
        open={formDialog.open}
        onOpenChange={(open) => {
          if (!open) formDialog.onClose();
        }}
        editing={formDialog.editing}
        onSaved={formDialog.onSaved}
      />

      <StockAdjustDialog
        open={adjustDialog.open}
        onOpenChange={(open) => {
          if (!open) adjustDialog.onClose();
        }}
        item={adjustDialog.adjusting}
        onAdjusted={adjustDialog.onAdjusted}
      />
    </div>
  );
}
