"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { EntityDialog } from "@/components/ui/entity-dialog";
import { Button } from "@/components/ui/button";
import { DynamicFormFields } from "@/components/form/dynamic-form-fields";
import { OptionGroupKind } from "@/generated/prisma/enums";
import {
  optionGroupFields,
  optionGroupSchema,
  optionGroupDefaultValues,
  getOptionGroupCreateFields,
  optionGroupCreateSchema,
  optionGroupCreateDefaultValues,
  type OptionGroupFormValues,
  type OptionGroupCreateFormValues,
} from "./config";
import type { OptionGroupItem } from "./helper";

interface OptionGroupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  productId: string;
  group: OptionGroupItem | null;
  onSaved: () => void;
}

export function OptionGroupDialog({ open, onOpenChange, productId, group, onSaved }: OptionGroupDialogProps) {
  const t = useTranslations("admin.products.optionGroups");
  const tCommon = useTranslations("common");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const isCreate = !group;
  const fields = useMemo(
    () =>
      isCreate
        ? getOptionGroupCreateFields(
            Object.values(OptionGroupKind).map((value) => ({ value, label: t(`kind.${value}`) })),
          )
        : optionGroupFields,
    [isCreate, t],
  );

  const form = useForm<OptionGroupFormValues | OptionGroupCreateFormValues>({
    resolver: zodResolver((isCreate ? optionGroupCreateSchema : optionGroupSchema) as never),
    defaultValues: isCreate ? optionGroupCreateDefaultValues : optionGroupDefaultValues,
  });

  useEffect(() => {
    if (!open) return;
    form.reset(group ? { nameI18n: group.nameI18n, sortOrder: group.sortOrder } : optionGroupCreateDefaultValues);
    setSubmitError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, group]);

  const submit = form.handleSubmit(async (values) => {
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch(group ? `/api/option-groups/${group.id}` : "/api/option-groups", {
        method: group ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(group ? values : { ...values, productId }),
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
      title={group ? t("editTitle") : t("addTitle")}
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
