"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { EntityDialog } from "@/components/ui/entity-dialog";
import { Button } from "@/components/ui/button";
import { DynamicFormFields } from "@/components/form/dynamic-form-fields";
import { OptionGroupKind } from "@/generated/prisma/enums";
import {
  optionFields,
  optionSchema,
  optionDefaultValues,
  sizeOptionFields,
  sizeOptionSchema,
  sizeOptionDefaultValues,
  type OptionFormValues,
  type SizeOptionFormValues,
} from "./config";
import type { OptionItem } from "./helper";

interface OptionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  groupId: string;
  groupKind: OptionGroupKind;
  option: OptionItem | null;
  onSaved: () => void;
}

export function OptionDialog({ open, onOpenChange, groupId, groupKind, option, onSaved }: OptionDialogProps) {
  const t = useTranslations("admin.products.options");
  const tCommon = useTranslations("common");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const isSize = groupKind === OptionGroupKind.SIZE;
  const fields = isSize ? sizeOptionFields : optionFields;

  const form = useForm<OptionFormValues | SizeOptionFormValues>({
    resolver: zodResolver((isSize ? sizeOptionSchema : optionSchema) as never),
    defaultValues: isSize ? sizeOptionDefaultValues : optionDefaultValues,
  });

  useEffect(() => {
    if (!open) return;
    form.reset(
      option
        ? {
            labelI18n: option.labelI18n,
            priceDelta: Number(option.priceDelta),
            meshRef: option.meshRef ?? "",
            stockQuantity: option.inventoryItem?.stock ?? 0,
            ...(isSize ? { beadCount: option.beadCount ?? 1 } : {}),
          }
        : isSize
          ? sizeOptionDefaultValues
          : optionDefaultValues,
    );
    setSubmitError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, option, isSize]);

  const submit = form.handleSubmit(async (values) => {
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch(option ? `/api/options/${option.id}` : "/api/options", {
        method: option ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(option ? values : { ...values, optionGroupId: groupId }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message ?? `Failed (${res.status})`);
      }
      onOpenChange(false);
      onSaved();
      toast.success(tCommon("toast.saved"));
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setIsSubmitting(false);
    }
  });

  return (
    <EntityDialog
      open={open}
      onOpenChange={onOpenChange}
      title={option ? t("editTitle") : t("addTitle")}
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t("cancel")}
          </Button>
          <Button onClick={submit} disabled={isSubmitting}>
            {isSubmitting ? t("saving") : t("save")}
          </Button>
        </>
      }
    >
      <DynamicFormFields fields={fields} control={form.control} />
      {submitError && <p className="text-sm text-destructive">{submitError}</p>}
    </EntityDialog>
  );
}
