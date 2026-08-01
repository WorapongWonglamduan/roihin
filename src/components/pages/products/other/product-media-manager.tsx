"use client";

import { useId } from "react";
import { useTranslations } from "next-intl";
import { Images, Trash2, Upload } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ProductMediaKind } from "@/generated/prisma/enums";
import { useProductMedia, type ProductMediaItem } from "./media-helper";

function MediaSection({
  title,
  items,
  kind,
  accept,
  isUploading,
  onUpload,
  onRemove,
}: {
  title: string;
  items: ProductMediaItem[];
  kind: ProductMediaKind;
  accept: string;
  isUploading: boolean;
  onUpload: (kind: ProductMediaKind, file: File) => void;
  onRemove: (mediaId: string) => void;
}) {
  const t = useTranslations("admin.products.media");
  const tCommon = useTranslations("common");
  const inputId = useId();

  return (
    <div className="flex flex-col gap-3">
      <span className="text-sm font-medium">{title}</span>

      {items.length === 0 && <p className="text-sm text-muted-foreground">{t("empty")}</p>}

      <div className="flex flex-wrap gap-3">
        {items.map((item) =>
          kind === ProductMediaKind.IMAGE ? (
            <div key={item.id} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.url} alt="" className="size-20 rounded-lg border object-cover" />
              <Button
                type="button"
                variant="destructive"
                size="icon-xs"
                className="absolute -top-1.5 -right-1.5"
                onClick={() => onRemove(item.id)}
              >
                <Trash2 />
              </Button>
            </div>
          ) : (
            <div key={item.id} className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm">
              <a href={item.url} target="_blank" rel="noreferrer" className="max-w-48 truncate underline">
                {item.url}
              </a>
              <Button type="button" variant="ghost" size="icon-xs" onClick={() => onRemove(item.id)}>
                <Trash2 />
              </Button>
            </div>
          ),
        )}
      </div>

      {/* A <label> associated with the input triggers the native file dialog via the browser's
          own label-for-input behavior — reliable across browsers, unlike proxying a click via a
          separate button's onClick handler (which some browsers/environments block). */}
      <label
        htmlFor={inputId}
        className={buttonVariants({ variant: "outline", size: "sm", className: "w-fit cursor-pointer" })}
        aria-disabled={isUploading}
      >
        <Upload />
        {isUploading ? tCommon("uploading") : tCommon("upload")}
      </label>
      <input
        id={inputId}
        type="file"
        accept={accept}
        disabled={isUploading}
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) onUpload(kind, file);
        }}
      />
    </div>
  );
}

export function ProductMediaManager({ productId }: { productId: string }) {
  const t = useTranslations("admin.products.media");
  const { images, models, isLoading, isUploading, uploadError, upload, remove } = useProductMedia(productId);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10">
            <Images className="size-4.5 text-primary" />
          </div>
          <CardTitle>{t("title")}</CardTitle>
        </div>
      </CardHeader>

      <CardContent className="flex flex-col gap-6">
        {isLoading && <p className="text-sm text-muted-foreground">{t("loading")}</p>}

        {!isLoading && (
          <>
            <MediaSection
              title={t("imagesTitle")}
              items={images}
              kind={ProductMediaKind.IMAGE}
              accept="image/*"
              isUploading={isUploading}
              onUpload={upload}
              onRemove={remove}
            />
            <MediaSection
              title={t("modelsTitle")}
              items={models}
              kind={ProductMediaKind.MODEL}
              accept=".glb"
              isUploading={isUploading}
              onUpload={upload}
              onRemove={remove}
            />
          </>
        )}

        {uploadError && <p className="text-sm text-destructive">{uploadError}</p>}
      </CardContent>
    </Card>
  );
}
