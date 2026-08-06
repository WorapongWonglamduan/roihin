"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useRouter } from "@/i18n/navigation";
import { useEntityForm } from "@/hooks/useEntityForm";
import { roleSchema, roleDefaultValues } from "./config";

export function useRoleFormPage(roleId?: string) {
  const router = useRouter();
  const tCommon = useTranslations("common");
  const [isLoadingInitial, setIsLoadingInitial] = useState(Boolean(roleId));

  const { form, submit, isSubmitting, submitError } = useEntityForm({
    schema: roleSchema,
    defaultValues: roleDefaultValues,
    endpoint: roleId ? `/api/roles/${roleId}` : "/api/roles",
    method: roleId ? "PATCH" : "POST",
    onSuccess: () => {
      toast.success(tCommon("toast.saved"));
      router.push("/admin/settings/roles");
    },
  });

  useEffect(() => {
    if (!roleId) return;

    fetch(`/api/roles/${roleId}`)
      .then((res) => res.json())
      .then((role) => {
        form.reset({ name: role.name, permissions: role.permissions ?? [] });
      })
      .finally(() => setIsLoadingInitial(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roleId]);

  return {
    form: { control: form.control, submit, isSubmitting, submitError, isLoadingInitial },
  };
}
