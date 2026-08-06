import { useEffect } from "react";
import type { FieldValues } from "react-hook-form";
import type { ZodType } from "zod";
import { useEntityForm } from "./useEntityForm";

interface UseEntityFormDialogOptions<T extends { id: string }, TForm extends FieldValues> {
  open: boolean;
  // null = create mode (POST to baseEndpoint); non-null = edit mode (PATCH baseEndpoint/{id}).
  editing: T | null;
  schema: ZodType<TForm>;
  defaultValues: TForm;
  baseEndpoint: string;
  toFormValues: (editing: T) => TForm;
  // Merged into the submitted body on create only (e.g. attaching a parent id the entity's own
  // fields don't carry) — matches useEntityForm's transformBody, just scoped to create.
  transformCreateBody?: (values: TForm) => unknown;
  // Passed through from useEntityForm's onSuccess — most callers ignore the response, but e.g.
  // Products' create dialog needs the new row's id to navigate to its manage page.
  onSuccess?: (data: unknown) => void;
}

// Wraps the existing useEntityForm (unchanged) to fit the create-XOR-edit-in-one-dialog shape:
// resolves endpoint/method from a nullable `editing` item, and resets the form whenever the
// dialog opens or which item it's editing changes — the one thing the original hand-rolled
// option-dialog.tsx/option-group-dialog.tsx got wrong was duplicating useEntityForm's submit
// logic instead of reusing it.
export function useEntityFormDialog<T extends { id: string }, TForm extends FieldValues>({
  open,
  editing,
  schema,
  defaultValues,
  baseEndpoint,
  toFormValues,
  transformCreateBody,
  onSuccess,
}: UseEntityFormDialogOptions<T, TForm>) {
  const { form, submit, isSubmitting, submitError } = useEntityForm<TForm>({
    schema,
    defaultValues,
    endpoint: editing ? `${baseEndpoint}/${editing.id}` : baseEndpoint,
    method: editing ? "PATCH" : "POST",
    transformBody: editing ? undefined : transformCreateBody,
    onSuccess,
  });

  useEffect(() => {
    if (!open) return;
    form.reset(editing ? toFormValues(editing) : defaultValues);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editing]);

  return { control: form.control, submit, isSubmitting, submitError };
}
