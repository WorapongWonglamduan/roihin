import type { ReactNode } from "react";
import type { Control } from "react-hook-form";
import { EntityDialog } from "@/components/ui/entity-dialog";
import { Button } from "@/components/ui/button";
import { DynamicFormFields } from "@/components/form/dynamic-form-fields";
import type { FieldConfig } from "@/components/form/field-config";

interface EntityFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  fields: FieldConfig[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  control: Control<any>;
  isSubmitting: boolean;
  submitError: string | null;
  onSubmit: () => void;
  saveLabel: string;
  savingLabel: string;
  cancelLabel: string;
  // Extra content rendered below the DynamicFormFields, e.g. a hand-built checkbox grid that
  // isn't a plain FieldConfig (PermissionCheckboxGrid, RoleCheckboxList).
  children?: ReactNode;
  contentClassName?: string;
}

// Composes EntityDialog + DynamicFormFields + a standard Cancel/Save footer — every entity's
// create/edit dialog needs only this plus its own FieldConfig[], not repeated dialog JSX. Proven
// against products/other/option-dialog.tsx and option-group-dialog.tsx before being reused
// app-wide.
export function EntityFormDialog({
  open,
  onOpenChange,
  title,
  fields,
  control,
  isSubmitting,
  submitError,
  onSubmit,
  saveLabel,
  savingLabel,
  cancelLabel,
  children,
  contentClassName,
}: EntityFormDialogProps) {
  return (
    <EntityDialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      contentClassName={contentClassName}
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {cancelLabel}
          </Button>
          <Button onClick={onSubmit} disabled={isSubmitting}>
            {isSubmitting ? savingLabel : saveLabel}
          </Button>
        </>
      }
    >
      <DynamicFormFields fields={fields} control={control} />
      {children}
      {submitError && <p className="text-sm text-destructive">{submitError}</p>}
    </EntityDialog>
  );
}
