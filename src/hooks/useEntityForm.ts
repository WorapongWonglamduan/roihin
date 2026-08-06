import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm, type FieldValues, type Resolver } from "react-hook-form";
import type { ZodType } from "zod";

interface UseEntityFormOptions<T extends FieldValues> {
  schema: ZodType<T>;
  defaultValues: T;
  endpoint: string;
  method?: "POST" | "PATCH" | "PUT";
  onSuccess?: (data: unknown) => void;
  // Applied to the validated form values right before JSON.stringify — an escape hatch for
  // merging in data that isn't a real form field (e.g. products/form/helper.ts merging pending
  // media into the create payload). Defaults to identity so every other caller is unaffected.
  transformBody?: (values: T) => unknown;
}

export function useEntityForm<T extends FieldValues>({
  schema,
  defaultValues,
  endpoint,
  method = "POST",
  onSuccess,
  transformBody,
}: UseEntityFormOptions<T>) {
  const form = useForm<T>({
    // zodResolver's overloads are tied to concrete Zod schema types and don't line up with an
    // abstract `T extends FieldValues` generic here — safe to assert since `schema` is typed as
    // `ZodType<T>` at the call boundary above.
    resolver: zodResolver(schema as never) as Resolver<T>,
    defaultValues: defaultValues as never,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const submit = form.handleSubmit(async (values) => {
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(transformBody ? transformBody(values) : values),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message ?? `Failed to save (${res.status})`);
      }
      onSuccess?.(await res.json());
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setIsSubmitting(false);
    }
  });

  return { form, submit, isSubmitting, submitError };
}
