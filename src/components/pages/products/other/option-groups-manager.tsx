"use client";

import { useTranslations, useLocale } from "next-intl";
import { Circle, Gem, Layers, Plus, Ruler } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { getLocalizedField } from "@/lib/i18n/content";
import { formatCurrency } from "@/lib/format-currency";
import { stringToColor } from "@/lib/color";
import { OptionGroupKind, ProductMediaKind } from "@/generated/prisma/enums";
import { EntityDialog } from "@/components/ui/entity-dialog";
import type { ProductTypeValue } from "@/constants/product-types";
import { useProductOptionGroups } from "./helper";
import { OptionGroupDialog } from "./option-group-dialog";
import { OptionDialog } from "./option-dialog";

const KIND_ICON: Record<OptionGroupKind, typeof Circle> = {
  WHOLE_PIECE: Circle,
  BEAD_CATALOG: Gem,
  SIZE: Ruler,
};

export function OptionGroupsManager({
  productId,
  productType,
}: {
  productId: string;
  productType: ProductTypeValue;
}) {
  const t = useTranslations("admin.products.optionGroups");
  const tOption = useTranslations("admin.products.options");
  const locale = useLocale();
  const {
    list,
    groupActions,
    groupDialog,
    optionActions,
    optionDialog,
    deleteConfirmDialog,
  } = useProductOptionGroups(productId);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
            <Layers className="size-4.5 text-primary" />
          </div>
          <CardTitle>{t("title")}</CardTitle>
        </div>
        <CardAction>
          <Button size="sm" onClick={groupActions.openAdd}>
            <Plus />
            {t("addButton")}
          </Button>
        </CardAction>
      </CardHeader>

      <CardContent className="flex flex-col gap-3">
        {list.isLoading && (
          <p className="text-sm text-muted-foreground">{t("loading")}</p>
        )}

        {list.groups.map((group) => {
          const KindIcon = KIND_ICON[group.kind];
          return (
            <div
              key={group.id}
              className="flex flex-col gap-3 rounded-lg bg-muted/40 p-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-medium">
                    {getLocalizedField(group.nameI18n, locale)}
                  </span>
                  <Badge variant="outline">
                    <KindIcon className="size-3" />
                    {t(`kind.${group.kind}`)}
                  </Badge>
                  <Badge variant="secondary">#{group.sortOrder}</Badge>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => groupActions.openEdit(group)}
                  >
                    {t("edit")}
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => groupActions.delete(group)}
                  >
                    {t("delete")}
                  </Button>
                </div>
              </div>

              <div className="flex flex-col gap-1 rounded-md bg-background">
                {group.options.map((option) => {
                  const primaryImage =
                    option.media.find(
                      (item) =>
                        item.kind === ProductMediaKind.IMAGE && item.isPrimary,
                    ) ??
                    option.media.find(
                      (item) => item.kind === ProductMediaKind.IMAGE,
                    );
                  const hasModel = option.media.some(
                    (item) => item.kind === ProductMediaKind.MODEL,
                  );
                  return (
                    <div
                      key={option.id}
                      className="flex items-center justify-between border-b border-border/60 px-3 py-2 text-sm last:border-b-0"
                    >
                      <span className="flex items-center gap-2">
                        {primaryImage ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={primaryImage.url}
                            alt=""
                            className="size-6 shrink-0 rounded-full object-cover ring-1 ring-foreground/10"
                          />
                        ) : (
                          group.kind === OptionGroupKind.BEAD_CATALOG && (
                            <span
                              className="size-3 shrink-0 rounded-full ring-1 ring-foreground/10"
                              style={{
                                backgroundColor: stringToColor(
                                  option.meshRef ?? option.id,
                                ),
                              }}
                            />
                          )
                        )}
                        {getLocalizedField(option.labelI18n, locale)}
                        <span className="text-muted-foreground">
                          +{formatCurrency(option.priceDelta)}
                          {option.meshRef ? ` · ${option.meshRef}` : ""}
                          {group.kind === OptionGroupKind.SIZE &&
                          option.beadCount
                            ? ` · ${tOption("beadCountLabel", { count: option.beadCount })}`
                            : ""}
                          {option.inventoryItem
                            ? ` · ${tOption("stockLabel", { stock: option.inventoryItem.stock })}`
                            : ""}
                        </span>
                        {hasModel && (
                          <Badge variant="outline">
                            {tOption("hasModelBadge")}
                          </Badge>
                        )}
                      </span>
                      <div className="flex gap-2">
                        <Button
                          variant="ghost"
                          size="xs"
                          onClick={() =>
                            optionActions.openEdit(group.id, group.kind, option)
                          }
                        >
                          {tOption("edit")}
                        </Button>
                        <Button
                          variant="ghost"
                          size="xs"
                          className="text-destructive hover:text-destructive"
                          onClick={() => optionActions.delete(option)}
                        >
                          {tOption("delete")}
                        </Button>
                      </div>
                    </div>
                  );
                })}
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-fit m-1"
                  onClick={() => optionActions.openAdd(group.id, group.kind)}
                >
                  <Plus />
                  {tOption("addButton")}
                </Button>
              </div>
            </div>
          );
        })}
      </CardContent>

      <OptionGroupDialog
        open={groupDialog.open}
        onOpenChange={(open) => {
          if (!open) groupDialog.onClose();
        }}
        productId={productId}
        productType={productType}
        group={groupDialog.editing}
        onSaved={list.reload}
      />
      {optionDialog.editing && (
        <OptionDialog
          open={optionDialog.open}
          onOpenChange={(open) => {
            if (!open) optionDialog.onClose();
          }}
          groupId={optionDialog.editing.groupId}
          groupKind={optionDialog.editing.groupKind}
          productType={productType}
          option={optionDialog.editing.option}
          onSaved={list.reload}
        />
      )}

      <EntityDialog
        open={deleteConfirmDialog.open}
        onOpenChange={(open) => {
          if (!open) deleteConfirmDialog.onClose();
        }}
        title={t("confirmDeleteTitle")}
        description={
          deleteConfirmDialog.deleteError ??
          (deleteConfirmDialog.pendingDelete
            ? t("confirmDeleteDescription", {
                name: deleteConfirmDialog.pendingDelete.label,
              })
            : undefined)
        }
        footer={
          <>
            <Button variant="outline" onClick={deleteConfirmDialog.onClose}>
              {t("cancel")}
            </Button>
            <Button
              variant="destructive"
              onClick={deleteConfirmDialog.onConfirm}
            >
              {t("delete")}
            </Button>
          </>
        }
      />
    </Card>
  );
}
