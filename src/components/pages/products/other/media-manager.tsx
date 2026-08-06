"use client";

import { useId, useState } from "react";
import { useTranslations } from "next-intl";
import { Images, Star, Trash2, Upload } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EntityDialog } from "@/components/ui/entity-dialog";
import { ProductMediaKind } from "@/generated/prisma/enums";
import type { ProductMediaItem } from "./media-helper";

export interface MediaController {
  images: ProductMediaItem[];
  models: ProductMediaItem[];
  isLoading: boolean;
  isUploading: boolean;
  uploadError: string | null;
  upload: (kind: ProductMediaKind, file: File) => Promise<void>;
  remove: (mediaId: string) => void;
  setPrimary: (mediaId: string) => void;
}

function MediaSection({
  title,
  items,
  kind,
  accept,
  isUploading,
  onUpload,
  onRemove,
  onSetPrimary,
}: {
  title: string;
  items: ProductMediaItem[];
  kind: ProductMediaKind;
  accept: string;
  isUploading: boolean;
  onUpload: (kind: ProductMediaKind, file: File) => Promise<void>;
  onRemove: (mediaId: string) => void;
  onSetPrimary: (mediaId: string) => void;
}) {
  const t = useTranslations("admin.products.media");
  const tCommon = useTranslations("common");
  const inputId = useId();

  return (
    <div className="flex flex-col gap-3">
      <span className="text-sm font-medium">{title}</span>

      {items.length === 0 && (
        <p className="text-sm text-muted-foreground">{t("empty")}</p>
      )}

      <div className="flex flex-wrap gap-3">
        {items.map((item) =>
          kind === ProductMediaKind.IMAGE ? (
            <div
              key={item.id}
              className="relative flex flex-col items-center gap-1.5"
            >
              <div className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.url}
                  alt=""
                  className={`size-20 rounded-lg border object-cover ${item.isPrimary ? "ring-2 ring-primary" : ""}`}
                />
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
              {item.isPrimary ? (
                <Badge variant="secondary" className="gap-1">
                  <Star className="size-3" />
                  {t("primaryBadge")}
                </Badge>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onSetPrimary(item.id)}
                >
                  {t("setPrimary")}
                </Button>
              )}
            </div>
          ) : (
            <div
              key={item.id}
              className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm"
            >
              <a
                href={item.url}
                target="_blank"
                rel="noreferrer"
                className="max-w-48 truncate underline"
              >
                {item.url}
              </a>
              {item.isPrimary ? (
                <Badge variant="secondary" className="gap-1">
                  <Star className="size-3" />
                  {t("primaryBadge")}
                </Badge>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onSetPrimary(item.id)}
                >
                  {t("setPrimary")}
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() => onRemove(item.id)}
              >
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
        className={buttonVariants({
          variant: "outline",
          size: "sm",
          className: "w-fit cursor-pointer",
        })}
        aria-disabled={isUploading}
      >
        <Upload />
        {isUploading ? tCommon("uploading") : tCommon("upload")}
      </label>
      <input
        id={inputId}
        type="file"
        accept={accept}
        multiple
        disabled={isUploading}
        className="sr-only"
        onChange={async (event) => {
          const files = Array.from(event.target.files ?? []);
          event.target.value = "";
          // Sequential, not Promise.all — each upload appends to the same list and the first of
          // a kind is auto-marked primary (see usePendingMedia/POST .../media), so uploads
          // racing in parallel could both see "empty so far" and both claim primary.
          for (const file of files) {
            await onUpload(kind, file);
          }
        }}
      />
    </div>
  );
}

export function MediaManager({
  media,
  sections = ["images", "models"],
}: {
  media: MediaController;
  // Which section(s) to render — Product always wants both; Option only ever has one kind of
  // media depending on the parent product's type (photos for VARIANT, models for CONFIGURATOR).
  sections?: ("images" | "models")[];
}) {
  const t = useTranslations("admin.products.media");
  const {
    images,
    models,
    isLoading,
    isUploading,
    uploadError,
    upload,
    remove,
    setPrimary,
  } = media;
  const [pendingRemoveId, setPendingRemoveId] = useState<string | null>(null);

  function confirmRemove() {
    if (!pendingRemoveId) return;
    remove(pendingRemoveId);
    setPendingRemoveId(null);
  }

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
        {isLoading && (
          <p className="text-sm text-muted-foreground">{t("loading")}</p>
        )}

        {!isLoading && (
          <>
            {sections.includes("images") && (
              <MediaSection
                title={t("imagesTitle")}
                items={images}
                kind={ProductMediaKind.IMAGE}
                accept="image/*"
                isUploading={isUploading}
                onUpload={upload}
                onRemove={setPendingRemoveId}
                onSetPrimary={setPrimary}
              />
            )}
            {sections.includes("models") && (
              <MediaSection
                title={t("modelsTitle")}
                items={models}
                kind={ProductMediaKind.MODEL}
                accept=".glb"
                isUploading={isUploading}
                onUpload={upload}
                onRemove={setPendingRemoveId}
                onSetPrimary={setPrimary}
              />
            )}
          </>
        )}

        {uploadError && (
          <p className="text-sm text-destructive">{uploadError}</p>
        )}
      </CardContent>

      <EntityDialog
        open={pendingRemoveId !== null}
        onOpenChange={(open) => {
          if (!open) setPendingRemoveId(null);
        }}
        title={t("confirmDeleteTitle")}
        description={t("confirmDeleteDescription")}
        footer={
          <>
            <Button variant="outline" onClick={() => setPendingRemoveId(null)}>
              {t("cancel")}
            </Button>
            <Button variant="destructive" onClick={confirmRemove}>
              {t("delete")}
            </Button>
          </>
        }
      />
    </Card>
  );
}
