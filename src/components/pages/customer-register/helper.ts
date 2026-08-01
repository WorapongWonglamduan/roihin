"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signIn } from "next-auth/react";
import { useRouter } from "@/i18n/navigation";
import { CUSTOMER_CREDENTIALS_PROVIDER_ID } from "@/constants/auth-providers";
import { registerSchema, registerDefaultValues, type RegisterFormValues } from "./config";

export function useCustomerRegisterForm() {
  const router = useRouter();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const form = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema as never),
    defaultValues: registerDefaultValues,
  });

  const submit = form.handleSubmit(async (values) => {
    setSubmitError(null);

    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(values),
    });

    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setSubmitError(typeof body.message === "string" ? body.message : "INVALID_INPUT");
      return;
    }

    const result = await signIn(CUSTOMER_CREDENTIALS_PROVIDER_ID, {
      email: values.email,
      password: values.password,
      redirect: false,
    });

    if (result?.error) {
      setSubmitError("INVALID_INPUT");
      return;
    }

    router.push("/");
    router.refresh();
  });

  return { control: form.control, submit, isSubmitting: form.formState.isSubmitting, submitError };
}
