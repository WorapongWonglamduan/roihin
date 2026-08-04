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

// productId is optional only so this can be called unconditionally alongside useLocalProductMedia
// in products/form/index.tsx (rules of hooks) when the Add page renders — it's a no-op until a
// real id exists, since the caller only wires up whichever controller matches the current mode.
export function useProductMedia(productId?: string) {
  const tCommon = useTranslations("common");
  const [media, setMedia] = useState<ProductMediaItem[]>([]);
  const [isLoading, setIsLoading] = useState(Boolean(productId));
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const reload = useCallback(() => {
    if (!productId) return;
    setIsLoading(true);
    fetch(`/api/products/${productId}/media`)
      .then((res) => res.json())
      .then((body) => setMedia(body.data))
      .finally(() => setIsLoading(false));
  }, [productId]);

  useEffect(() => {
    reload();
  }, [reload]);

  async function upload(kind: ProductMediaKind, file: File) {
    if (!productId) return;
    setIsUploading(true);
    setUploadError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const uploadRes = await fetch("/api/media/upload", { method: "POST", body: formData });
      if (!uploadRes.ok) {
        const body = await uploadRes.json().catch(() => ({}));
        throw new Error(body.message ?? `Upload failed (${uploadRes.status})`);
      }
      const { url } = await uploadRes.json();

      const createRes = await fetch(`/api/products/${productId}/media`, {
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
    if (!productId) return;
    const res = await fetch(`/api/products/${productId}/media/${mediaId}`, { method: "DELETE" });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setUploadError(body.message ?? `Failed to delete (${res.status})`);
      return;
    }
    reload();
    toast.success(tCommon("toast.deleted"));
  }

  async function setPrimary(mediaId: string) {
    if (!productId) return;
    const res = await fetch(`/api/products/${productId}/media/${mediaId}`, {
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

// Same return shape as useProductMedia, for the Add page — no productId exists yet to attach
// ProductMedia rows to, so uploaded files are only stored (via the productId-agnostic
// /api/media/upload endpoint) and tracked in local state; the caller submits this list alongside
// the rest of the product fields, and the server creates the ProductMedia rows in one transaction
// with the product itself (see POST /api/products).
export function useLocalProductMedia() {
  const [media, setMedia] = useState<ProductMediaItem[]>([]);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  async function upload(kind: ProductMediaKind, file: File) {
    setIsUploading(true);
    setUploadError(null);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const uploadRes = await fetch("/api/media/upload", { method: "POST", body: formData });
      if (!uploadRes.ok) {
        const body = await uploadRes.json().catch(() => ({}));
        throw new Error(body.message ?? `Upload failed (${uploadRes.status})`);
      }
      const { url } = await uploadRes.json();

      setMedia((current) => [
        ...current,
        {
          id: crypto.randomUUID(),
          kind,
          url,
          isPrimary: current.every((item) => item.kind !== kind),
          sortOrder: current.filter((item) => item.kind === kind).length,
        },
      ]);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setIsUploading(false);
    }
  }

  function remove(mediaId: string) {
    setMedia((current) => {
      const removed = current.find((item) => item.id === mediaId);
      const next = current.filter((item) => item.id !== mediaId);
      if (!removed?.isPrimary) return next;

      const promoteId = next.find((item) => item.kind === removed.kind)?.id;
      return next.map((item) => (item.id === promoteId ? { ...item, isPrimary: true } : item));
    });
  }

  function setPrimary(mediaId: string) {
    setMedia((current) => {
      const target = current.find((item) => item.id === mediaId);
      if (!target) return current;
      return current.map((item) =>
        item.kind === target.kind ? { ...item, isPrimary: item.id === mediaId } : item,
      );
    });
  }

  return {
    images: media.filter((item) => item.kind === ProductMediaKind.IMAGE),
    models: media.filter((item) => item.kind === ProductMediaKind.MODEL),
    isLoading: false,
    isUploading,
    uploadError,
    upload,
    remove,
    setPrimary,
    // Only useLocalProductMedia exposes this — products/form/helper.ts reads it to submit the
    // pending list alongside the rest of the product fields on create.
    media,
  };
}
