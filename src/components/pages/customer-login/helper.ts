"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { signIn } from "next-auth/react";
import { useRouter } from "@/i18n/navigation";
import { CUSTOMER_CREDENTIALS_PROVIDER_ID } from "@/constants/auth-providers";
import { loginSchema, loginDefaultValues, type LoginFormValues } from "./config";

export function useCustomerLoginForm() {
  const router = useRouter();
  const [submitError, setSubmitError] = useState(false);

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema as never),
    defaultValues: loginDefaultValues,
  });

  const submit = form.handleSubmit(async (values) => {
    setSubmitError(false);

    const result = await signIn(CUSTOMER_CREDENTIALS_PROVIDER_ID, { ...values, redirect: false });

    if (result?.error) {
      setSubmitError(true);
      return;
    }

    router.push("/");
    router.refresh();
  });

  return { control: form.control, submit, isSubmitting: form.formState.isSubmitting, submitError };
}
