"use client";

import { useEffect, useState } from "react";
import { useConfiguratorStore } from "@/stores/useConfiguratorStore";
import { calculatePrice } from "@/lib/pricing/calculate-price";
import { stringToColor } from "@/lib/color";
import { OptionGroupKind, ProductMediaKind } from "@/generated/prisma/enums";

interface ProductMediaItem {
  kind: ProductMediaKind;
  url: string;
  isPrimary: boolean;
}

interface OptionItem {
  id: string;
  labelI18n: Record<string, string>;
  priceDelta: string;
  meshRef: string | null;
  beadCount: number | null;
  media: ProductMediaItem[];
}

// Options only ever need the one model actually rendered in the 3D scene — the primary MODEL
// item, or the first if none is marked primary yet (mirrors createOptionMedia's "first upload
// becomes primary" default).
function primaryModelUrl(media: ProductMediaItem[]): string | null {
  const models = media.filter((item) => item.kind === ProductMediaKind.MODEL);
  return (models.find((item) => item.isPrimary) ?? models[0])?.url ?? null;
}

interface OptionGroupItem {
  id: string;
  kind: OptionGroupKind;
  nameI18n: Record<string, string>;
  sortOrder: number;
  options: OptionItem[];
}

interface ProductDetail {
  id: string;
  slug: string;
  nameI18n: Record<string, string>;
  descriptionI18n: Record<string, string>;
  basePrice: string;
  requiresModel: boolean;
  media: ProductMediaItem[];
  optionGroups: OptionGroupItem[];
}

export function useConfigurator(slug: string) {
  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const sizeOptionId = useConfiguratorStore((state) => state.sizeOptionId);
  const wholePiece = useConfiguratorStore((state) => state.wholePiece);
  const beads = useConfiguratorStore((state) => state.beads);
  const selectedBeadIndex = useConfiguratorStore(
    (state) => state.selectedBeadIndex,
  );
  const storeSelectSize = useConfiguratorStore((state) => state.selectSize);
  const selectWholePieceOption = useConfiguratorStore(
    (state) => state.selectWholePieceOption,
  );
  const assignBead = useConfiguratorStore((state) => state.assignBead);
  const setAllBeads = useConfiguratorStore((state) => state.setAllBeads);
  const selectBeadForEditing = useConfiguratorStore(
    (state) => state.selectBeadForEditing,
  );
  const reset = useConfiguratorStore((state) => state.reset);

  useEffect(() => {
    const controller = new AbortController();
    reset();
    setIsLoading(true);
    setNotFound(false);

    fetch(`/api/shop/products/${slug}`, { signal: controller.signal })
      .then(async (res) => {
        if (res.status === 404) {
          setNotFound(true);
          return null;
        }
        return (await res.json()) as ProductDetail;
      })
      .then((data) => {
        if (!data) return;
        setProduct(data);

        const sizeGroup = data.optionGroups.find(
          (group) => group.kind === OptionGroupKind.SIZE,
        );
        const beadPool = data.optionGroups
          .filter((group) => group.kind === OptionGroupKind.BEAD_CATALOG)
          .flatMap((group) => group.options);

        const firstSizeOption = sizeGroup?.options[0];
        if (firstSizeOption?.beadCount != null) {
          const defaultBeadOptionId = beadPool[0]?.id ?? "";
          storeSelectSize(
            firstSizeOption.id,
            firstSizeOption.beadCount,
            defaultBeadOptionId,
          );
        }

        data.optionGroups
          .filter((group) => group.kind === OptionGroupKind.WHOLE_PIECE)
          .forEach((group) => {
            if (group.options[0])
              selectWholePieceOption(group.id, group.options[0].id);
          });
      })
      .catch(() => {
        // Aborted (slug changed/unmounted) or a network error — either way there's nothing more
        // to do here than let the finally below settle the loading state for the live request.
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  const sizeGroup =
    product?.optionGroups.find(
      (group) => group.kind === OptionGroupKind.SIZE,
    ) ?? null;
  const wholePieceGroups =
    product?.optionGroups.filter(
      (group) => group.kind === OptionGroupKind.WHOLE_PIECE,
    ) ?? [];
  const beadCatalog =
    product?.optionGroups.filter(
      (group) => group.kind === OptionGroupKind.BEAD_CATALOG,
    ) ?? [];
  const beadPool = beadCatalog.flatMap((group) => group.options);
  const beadPoolById = new Map(beadPool.map((option) => [option.id, option]));

  const sizeOption =
    sizeGroup?.options.find((option) => option.id === sizeOptionId) ?? null;
  const wholePieceOptions = wholePieceGroups
    .map((group) => ({
      group,
      option: group.options.find(
        (option) => option.id === wholePiece[group.id],
      ),
    }))
    .filter((entry): entry is { group: OptionGroupItem; option: OptionItem } =>
      Boolean(entry.option),
    );
  const beadOptions = beads
    .map((optionId) => beadPoolById.get(optionId))
    .filter((option): option is OptionItem => Boolean(option));

  const totalPrice = product
    ? calculatePrice(Number(product.basePrice), [
        ...(sizeOption ? [{ priceDelta: Number(sizeOption.priceDelta) }] : []),
        ...wholePieceOptions.map(({ option }) => ({
          priceDelta: Number(option.priceDelta),
        })),
        ...beadOptions.map((option) => ({
          priceDelta: Number(option.priceDelta),
        })),
      ])
    : 0;

  function selectSize(nextSizeOptionId: string) {
    const nextSizeOption = sizeGroup?.options.find(
      (option) => option.id === nextSizeOptionId,
    );
    if (!nextSizeOption || nextSizeOption.beadCount == null) return;
    const defaultBeadOptionId = beadPool[0]?.id ?? "";
    storeSelectSize(
      nextSizeOption.id,
      nextSizeOption.beadCount,
      defaultBeadOptionId,
    );
  }

  return {
    productQuery: { product, isLoading, notFound },
    configurator: {
      sizeGroup,
      sizeOptionId,
      selectSize,
      wholePieceGroups,
      wholePiece,
      selectWholePieceOption,
      beadCatalog,
      beadPool,
      beads,
      selectedBeadIndex,
      assignBead,
      setAllBeads,
      selectBeadForEditing,
    },
    pricing: { sizeOption, wholePieceOptions, beadOptions, totalPrice },
    scene: {
      beads: beadOptions.map((option) => ({
        id: option.id,
        color: stringToColor(option.meshRef ?? option.id),
        modelUrl: primaryModelUrl(option.media),
      })),
      cords: wholePieceOptions.map(({ option }) => ({
        id: option.id,
        color: stringToColor(option.meshRef ?? option.id),
        modelUrl: primaryModelUrl(option.media),
      })),
      selectedBeadIndex,
    },
  };
}
