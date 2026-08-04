"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { ConfiguratorCanvas } from "@/components/three/configurator-canvas";
import { SizeSlider } from "@/components/three/controls/size-slider";
import { BeadSelector } from "@/components/three/controls/bead-selector";
import { ColorSwatchPicker } from "@/components/three/controls/color-swatch-picker";
import { useCartStore } from "@/stores/useCartStore";
import { useRouter } from "@/i18n/navigation";
import { getLocalizedField } from "@/lib/i18n/content";
import { stringToColor } from "@/lib/color";
import type { StockShortage } from "@/lib/inventory/stock";
import { ProductMediaKind } from "@/generated/prisma/enums";
import { useConfigurator } from "./helper";

export function ProductConfigurator({ slug }: { slug: string }) {
  const t = useTranslations("configurator");
  const locale = useLocale();
  const router = useRouter();
  const addItem = useCartStore((state) => state.addItem);
  const { productQuery, configurator, pricing, scene } = useConfigurator(slug);
  const [canvasEl, setCanvasEl] = useState<HTMLCanvasElement | null>(null);
  const [stockShortages, setStockShortages] = useState<StockShortage[] | null>(null);
  const [isCheckingStock, setIsCheckingStock] = useState(false);
  const [addToCartError, setAddToCartError] = useState<string | null>(null);

  if (productQuery.isLoading) return <p className="p-8 text-sm text-muted-foreground">{t("loading")}</p>;
  if (productQuery.notFound || !productQuery.product) {
    return <p className="p-8 text-sm text-destructive">{t("notFound")}</p>;
  }

  const product = productQuery.product;
  const primaryImageUrl = product.media.find(
    (item) => item.kind === ProductMediaKind.IMAGE && item.isPrimary,
  )?.url;
  const currentBeadOptionId =
    configurator.selectedBeadIndex !== null ? (configurator.beads[configurator.selectedBeadIndex] ?? null) : null;

  function resolveOptionLabel(optionId: string): string {
    if (pricing.sizeOption?.id === optionId) return getLocalizedField(pricing.sizeOption.labelI18n, locale);
    const wholePieceMatch = pricing.wholePieceOptions.find(({ option }) => option.id === optionId);
    if (wholePieceMatch) return getLocalizedField(wholePieceMatch.option.labelI18n, locale);
    const beadMatch = pricing.beadOptions.find((option) => option.id === optionId);
    if (beadMatch) return getLocalizedField(beadMatch.labelI18n, locale);
    return optionId;
  }

  async function handleAddToCart() {
    setStockShortages(null);
    setAddToCartError(null);
    setIsCheckingStock(true);
    try {
      const customization = {
        sizeOptionId: pricing.sizeOption?.id ?? null,
        wholePiece: Object.fromEntries(pricing.wholePieceOptions.map(({ group, option }) => [group.id, option.id])),
        beads: pricing.beadOptions.map((option) => option.id),
      };

      const res = await fetch(`/api/shop/products/${product.slug}/check-stock`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ customization, quantity: 1 }),
      });
      if (!res.ok) throw new Error(`Failed (${res.status})`);
      const result = await res.json();

      if (!result.ok) {
        setStockShortages(result.shortages ?? []);
        return;
      }

      addItem({
        productId: product.id,
        productSlug: product.slug,
        productName: getLocalizedField(product.nameI18n, locale),
        selections: {
          size: pricing.sizeOption
            ? {
                optionId: pricing.sizeOption.id,
                label: getLocalizedField(pricing.sizeOption.labelI18n, locale),
                beadCount: pricing.sizeOption.beadCount ?? 0,
              }
            : null,
          wholePiece: pricing.wholePieceOptions.map(({ group, option }) => ({
            groupId: group.id,
            groupLabel: getLocalizedField(group.nameI18n, locale),
            optionId: option.id,
            label: getLocalizedField(option.labelI18n, locale),
          })),
          beads: pricing.beadOptions.map((option) => ({
            optionId: option.id,
            label: getLocalizedField(option.labelI18n, locale),
            color: stringToColor(option.meshRef ?? option.id),
          })),
        },
        unitPrice: pricing.totalPrice,
        quantity: 1,
        snapshotUrl: canvasEl?.toDataURL("image/png"),
      });

      router.push("/cart");
    } catch {
      setAddToCartError(t("addToCartError"));
    } finally {
      setIsCheckingStock(false);
    }
  }

  return (
    <div className="flex flex-1 flex-col gap-6 p-8 lg:flex-row">
      <div className="h-80 w-full rounded-lg border lg:h-auto lg:flex-1">
        <ConfiguratorCanvas
          beads={scene.beads}
          cords={scene.cords}
          selectedBeadIndex={scene.selectedBeadIndex}
          onSelectBead={configurator.selectBeadForEditing}
          onCanvasReady={setCanvasEl}
          fallbackImageUrl={primaryImageUrl}
          fallbackImageAlt={getLocalizedField(product.nameI18n, locale)}
          forceFallback={!product.requiresModel}
        />
      </div>

      <div className="flex w-full flex-col gap-6 lg:w-80">
        <h1 className="text-2xl font-semibold">{getLocalizedField(product.nameI18n, locale)}</h1>

        {configurator.sizeGroup && (
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium">{getLocalizedField(configurator.sizeGroup.nameI18n, locale)}</span>
            <SizeSlider
              options={configurator.sizeGroup.options}
              selectedId={configurator.sizeOptionId}
              onSelect={configurator.selectSize}
            />
          </div>
        )}

        {configurator.wholePieceGroups.map((group) => (
          <div key={group.id} className="flex flex-col gap-2">
            <span className="text-sm font-medium">{getLocalizedField(group.nameI18n, locale)}</span>
            <div className="flex flex-wrap gap-2">
              {group.options.map((option) => (
                <Button
                  key={option.id}
                  variant={configurator.wholePiece[group.id] === option.id ? "default" : "outline"}
                  size="sm"
                  onClick={() => configurator.selectWholePieceOption(group.id, option.id)}
                >
                  {getLocalizedField(option.labelI18n, locale)}
                  {Number(option.priceDelta) > 0 ? ` (+${option.priceDelta})` : ""}
                </Button>
              ))}
            </div>
          </div>
        ))}

        {configurator.beads.length > 0 && (
          <div className="flex flex-col gap-3">
            <BeadSelector
              beads={scene.beads}
              selectedIndex={configurator.selectedBeadIndex}
              onSelect={configurator.selectBeadForEditing}
            />
            <ColorSwatchPicker
              options={configurator.beadPool}
              selectedBeadIndex={configurator.selectedBeadIndex}
              currentOptionId={currentBeadOptionId}
              onAssign={(optionId) => {
                if (configurator.selectedBeadIndex !== null) configurator.assignBead(configurator.selectedBeadIndex, optionId);
              }}
              onApplyToAll={configurator.setAllBeads}
            />
          </div>
        )}

        <div className="mt-auto flex flex-col gap-3 border-t pt-4">
          <p className="text-lg font-semibold">
            {t("total")}: {pricing.totalPrice.toLocaleString()}
          </p>
          {stockShortages && stockShortages.length > 0 && (
            <div className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
              <p className="font-medium">{t("stockShortageTitle")}</p>
              <ul className="mt-1 list-disc pl-4">
                {stockShortages.map((shortage) => (
                  <li key={shortage.optionId}>
                    {t("stockShortageLine", {
                      label: resolveOptionLabel(shortage.optionId),
                      available: shortage.available,
                      requested: shortage.requested,
                    })}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {addToCartError && <p className="text-sm text-destructive">{addToCartError}</p>}
          <Button onClick={handleAddToCart} disabled={isCheckingStock}>
            {isCheckingStock ? t("addingToCart") : t("addToCart")}
          </Button>
        </div>
      </div>
    </div>
  );
}
