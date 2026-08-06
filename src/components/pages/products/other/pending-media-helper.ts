"use client";

import { useState } from "react";
import { ProductMediaKind } from "@/generated/prisma/enums";

export interface PendingMediaItem {
  id: string;
  kind: ProductMediaKind;
  url: string;
  isPrimary: boolean;
  sortOrder: number;
}

// Same MediaController shape as useEntityMedia (media-helper.ts) — lets MediaManager render
// identically before the owning row (Product or Option) exists, so admins can start uploading
// photos/models right on the create form instead of waiting for a save. Files upload to storage
// immediately (same POST /api/media/upload as the real hook), just not yet linked to any
// Product/Option row; the caller submits this list as part of the create payload, and the
// corresponding POST route creates the matching *Media rows in the same transaction as the
// parent itself. Removing an item here only drops it from this local list — same trade-off
// FileField's own "Remove" button already has elsewhere (an already-uploaded file can be
// orphaned in storage if the admin changes their mind before saving). No Product/Option-specific
// logic here at all, so this one hook serves both entities' create-time gallery.
export function usePendingMedia() {
  const [media, setMedia] = useState<PendingMediaItem[]>([]);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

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
      setMedia((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          kind,
          url,
          isPrimary: prev.every((item) => item.kind !== kind),
          sortOrder: prev.filter((item) => item.kind === kind).length,
        },
      ]);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setIsUploading(false);
    }
  }

  function remove(mediaId: string) {
    setMedia((prev) => {
      const removed = prev.find((item) => item.id === mediaId);
      const rest = prev.filter((item) => item.id !== mediaId);
      if (!removed?.isPrimary) return rest;
      // Promote the next item of the same kind to primary, mirroring the server-side
      // "at most one primary per kind" invariant (src/lib/products/media.ts, src/lib/options/media.ts).
      const nextIndex = rest.findIndex((item) => item.kind === removed.kind);
      if (nextIndex === -1) return rest;
      return rest.map((item, index) =>
        index === nextIndex ? { ...item, isPrimary: true } : item,
      );
    });
  }

  function setPrimary(mediaId: string) {
    setMedia((prev) => {
      const target = prev.find((item) => item.id === mediaId);
      if (!target) return prev;
      return prev.map((item) =>
        item.kind === target.kind
          ? { ...item, isPrimary: item.id === mediaId }
          : item,
      );
    });
  }

  // The dialog that owns this hook (ProductManageDialog/OptionDialog) stays mounted across
  // open/close cycles — only its `open` prop toggles — so this hook's local state would
  // otherwise leak a previous create session's uploaded files into the next one. Callers must
  // invoke this whenever the dialog opens fresh for a new create.
  function reset() {
    setMedia([]);
    setUploadError(null);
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
    // Not part of MediaController — the caller (ProductManageDialog/OptionDialog) reads this
    // separately to include in the create payload.
    pendingItems: media,
    reset,
  };
}
