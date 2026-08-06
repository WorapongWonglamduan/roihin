"use client";

import { useTranslations, useLocale } from "next-intl";
import { MoreHorizontal, Package, PackageOpen, Pencil, Plus, Trash2 } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
import { formatCurrency } from "@/lib/format-currency";
import { ProductFormDialog } from "../other/product-form-dialog";
import { useProductsListPage } from "./helper";

export function ProductsList() {
  const t = useTranslations("admin.products");
  const tCommon = useTranslations("common");
  const locale = useLocale();
  const { table, filters, pagination, actions, dialog, createDialog } = useProductsListPage();

  return (
    <div className="flex flex-col gap-4 p-8">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
              <Package className="size-4.5 text-primary" />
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
          <Input
            placeholder={t("searchPlaceholder")}
            value={filters.search}
            onChange={(e) => filters.setSearch(e.target.value)}
            className="max-w-xs"
          />

          <div className="overflow-hidden rounded-lg ring-1 ring-foreground/10">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("columns.name")}</TableHead>
                  <TableHead>{t("columns.slug")}</TableHead>
                  <TableHead>{t("columns.price")}</TableHead>
                  <TableHead>{t("columns.status")}</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {table.isLoading &&
                  Array.from({ length: 3 }).map((_, index) => (
                    <TableRow key={index}>
                      {Array.from({ length: 5 }).map((__, cellIndex) => (
                        <TableCell key={cellIndex}>
                          <Skeleton className="h-4 w-full max-w-32" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}

                {!table.isLoading &&
                  table.items.map((product) => (
                    <TableRow key={product.id}>
                      <TableCell className="font-medium">
                        {getLocalizedField(product.nameI18n, locale)}
                      </TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">
                        {product.slug}
                      </TableCell>
                      <TableCell>{formatCurrency(product.basePrice)}</TableCell>
                      <TableCell>
                        <Badge variant={product.isActive ? "default" : "secondary"}>
                          {product.isActive ? t("active") : t("inactive")}
                        </Badge>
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
                              <DropdownMenuItem
                                render={<Link href={`/admin/products/edit/${product.id}`} />}
                              >
                                <Pencil />
                                {t("edit")}
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                variant="destructive"
                                onClick={() => actions.requestDelete(product)}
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

      <ProductFormDialog
        open={createDialog.open}
        onOpenChange={(open) => {
          if (!open) createDialog.onClose();
        }}
        editing={null}
        onCreated={createDialog.onCreated}
        onSaved={() => {}}
      />
    </div>
  );
}
