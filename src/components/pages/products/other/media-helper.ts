"use client";

import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { ProductMediaKind } from "@/generated/prisma/enums";

export interface ProductMediaItem {
  id: string;
  kind: ProductMediaKind;
  url: string;
  isPrimary: boolean;
  sortOrder: number;
}

// baseUrl is the parent entity's own resource URL, e.g. `/api/products/${productId}` or
// `/api/options/${optionId}` — both expose an identical `<baseUrl>/media` sub-resource (list/
// create) and `<baseUrl>/media/<mediaId>` (set-primary/delete), so this one hook covers both
// entities' real, server-backed media gallery.
export function useEntityMedia(baseUrl: string) {
  const tCommon = useTranslations("common");
  const [media, setMedia] = useState<ProductMediaItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const reload = useCallback(() => {
    setIsLoading(true);
    fetch(`${baseUrl}/media`)
      .then((res) => res.json())
      .then((body) => setMedia(body.data))
      .finally(() => setIsLoading(false));
  }, [baseUrl]);

  useEffect(() => {
    reload();
  }, [reload]);

  async function upload(kind: ProductMediaKind, file: File) {
    setIsUploading(true);
    setUploadError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const uploadRes = await fetch("/api/media/upload", {
        method: "POST",
        body: formData,
      });
      if (!uploadRes.ok) {
        const body = await uploadRes.json().catch(() => ({}));
        throw new Error(body.message ?? `Upload failed (${uploadRes.status})`);
      }
      const { url } = await uploadRes.json();

      const createRes = await fetch(`${baseUrl}/media`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, url }),
      });
      if (!createRes.ok) {
        const body = await createRes.json().catch(() => ({}));
        throw new Error(body.message ?? `Failed (${createRes.status})`);
      }

      reload();
      toast.success(tCommon("toast.uploaded"));
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setIsUploading(false);
    }
  }

  async function remove(mediaId: string) {
    const res = await fetch(`${baseUrl}/media/${mediaId}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setUploadError(body.message ?? `Failed to delete (${res.status})`);
      return;
    }
    reload();
    toast.success(tCommon("toast.deleted"));
  }

  async function setPrimary(mediaId: string) {
    const res = await fetch(`${baseUrl}/media/${mediaId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isPrimary: true }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setUploadError(body.message ?? `Failed (${res.status})`);
      return;
    }
    reload();
  }

  return {
    images: media.filter((item) => item.kind === ProductMediaKind.IMAGE),
    models: media.filter((item) => item.kind === ProductMediaKind.MODEL),
    isLoading,
    isUploading,
    uploadError,
    upload,
    remove,
    setPrimary,
  };
}
