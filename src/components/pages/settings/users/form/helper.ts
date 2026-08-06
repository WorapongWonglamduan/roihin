"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useRouter } from "@/i18n/navigation";
import { useEntityForm } from "@/hooks/useEntityForm";
import { getUserSchema, userDefaultValues } from "./config";

interface RoleOption {
  id: string;
  name: string;
}

export function useUserFormPage(userId?: string) {
  const router = useRouter();
  const tCommon = useTranslations("common");
  const isEdit = Boolean(userId);
  const [isLoadingInitial, setIsLoadingInitial] = useState(isEdit);
  const [roles, setRoles] = useState<RoleOption[]>([]);

  const schema = useMemo(() => getUserSchema(isEdit), [isEdit]);

  const { form, submit, isSubmitting, submitError } = useEntityForm({
    schema,
    defaultValues: userDefaultValues,
    endpoint: userId ? `/api/staff-users/${userId}` : "/api/staff-users",
    method: userId ? "PATCH" : "POST",
    onSuccess: () => {
      toast.success(tCommon("toast.saved"));
      router.push("/admin/settings/users");
    },
  });

  useEffect(() => {
    fetch("/api/roles?limit=100")
      .then((res) => res.json())
      .then((body) => setRoles(body.data ?? []));
  }, []);

  useEffect(() => {
    if (!userId) return;

    fetch(`/api/staff-users/${userId}`)
      .then((res) => res.json())
      .then((user) => {
        form.reset({
          email: user.email,
          name: user.name,
          password: "",
          isActive: user.isActive,
          roleIds: (user.roles ?? []).map((r: { roleId: string }) => r.roleId),
        });
      })
      .finally(() => setIsLoadingInitial(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  return {
    form: { control: form.control, submit, isSubmitting, submitError, isLoadingInitial },
    roles,
    isEdit,
  };
}
