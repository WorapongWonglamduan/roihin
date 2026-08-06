"use client";

import { useId, useState } from "react";
import { Controller, type Control } from "react-hook-form";
import { useTranslations } from "next-intl";
import { Upload } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Button, buttonVariants } from "@/components/ui/button";
import type { FileFieldConfig } from "@/components/form/field-config";
import { resolveFieldErrorMessage } from "@/components/form/field-error-message";
import { UPLOAD_PURPOSE } from "@/constants/upload-purpose";

export function FileField({
  config,
  control,
}: {
  config: FileFieldConfig;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  control: Control<any>;
}) {
  const t = useTranslations();
  const inputId = useId();
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  return (
    <Controller
      name={config.name}
      control={control}
      render={({ field, fieldState }) => (
        <div className="flex flex-col gap-1.5">
          <Label>{t(config.labelKey)}</Label>

          {field.value && config.type === "image" && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={field.value} alt="" className="h-24 w-24 rounded-lg border object-cover" />
          )}
          {field.value && config.type === "file" && (
            <a href={field.value} target="_blank" rel="noreferrer" className="text-sm underline break-all">
              {field.value}
            </a>
          )}

          {/* A <label> associated with the input triggers the native file dialog via the
              browser's own label-for-input behavior — reliable across browsers, unlike proxying
              a click via a separate button's onClick handler (which some browsers/environments
              block). */}
          <label
            htmlFor={inputId}
            className={buttonVariants({ variant: "outline", size: "sm", className: "w-fit cursor-pointer" })}
            aria-disabled={isUploading}
          >
            <Upload />
            {isUploading ? t("common.uploading") : t("common.upload")}
          </label>
          <input
            id={inputId}
            type="file"
            accept={config.accept}
            disabled={isUploading}
            className="sr-only"
            aria-invalid={Boolean(fieldState.error) || Boolean(uploadError)}
            aria-describedby={
              [uploadError && `${config.name}-upload-error`, fieldState.error && `${config.name}-error`]
                .filter(Boolean)
                .join(" ") || undefined
            }
            onChange={async (event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (!file) return;

              setIsUploading(true);
              setUploadError(null);
              try {
                const formData = new FormData();
                formData.append("file", file);
                formData.append("purpose", config.purpose ?? UPLOAD_PURPOSE.MEDIA);
                const res = await fetch("/api/media/upload", { method: "POST", body: formData });
                if (!res.ok) {
                  const body = await res.json().catch(() => ({}));
                  throw new Error(body.message ?? `Upload failed (${res.status})`);
                }
                const body = await res.json();
                field.onChange(body.url);
              } catch (err) {
                setUploadError(err instanceof Error ? err.message : "Upload failed");
              } finally {
                setIsUploading(false);
              }
            }}
          />

          {uploadError && (
            <p id={`${config.name}-upload-error`} className="text-sm text-destructive">
              {uploadError}
            </p>
          )}
          {fieldState.error && (
            <p id={`${config.name}-error`} className="text-sm text-destructive">
              {resolveFieldErrorMessage(fieldState.error, config, t)}
            </p>
          )}

          {field.value && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-fit"
              onClick={() => field.onChange("")}
            >
              Remove
            </Button>
          )}
        </div>
      )}
    />
  );
}
