"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useCartStore } from "@/stores/useCartStore";
import {
  shippingAddressSchema,
  shippingAddressDefaultValues,
  paymentSlipSchema,
  paymentSlipDefaultValues,
  type ShippingAddressValues,
  type PaymentSlipValues,
} from "./config";

export function useCheckoutPage() {
  const { data: session, status } = useSession();
  const [hasHydrated, setHasHydrated] = useState(false);
  const items = useCartStore((state) => state.items);
  const clearCart = useCartStore((state) => state.clear);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [orderId, setOrderId] = useState<string | null>(null);

  const [isSlipSubmitting, setIsSlipSubmitting] = useState(false);
  const [slipSubmitError, setSlipSubmitError] = useState<string | null>(null);
  const [slipSubmitted, setSlipSubmitted] = useState(false);

  const form = useForm<ShippingAddressValues>({
    resolver: zodResolver(shippingAddressSchema as never),
    defaultValues: shippingAddressDefaultValues,
  });

  const slipForm = useForm<PaymentSlipValues>({
    resolver: zodResolver(paymentSlipSchema as never),
    defaultValues: paymentSlipDefaultValues,
  });

  const submitSlip = slipForm.handleSubmit(async (values) => {
    if (!orderId) return;
    setIsSlipSubmitting(true);
    setSlipSubmitError(null);
    try {
      const res = await fetch(`/api/orders/${orderId}/payment-slip`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message ?? `Failed (${res.status})`);
      }
      setSlipSubmitted(true);
    } catch (err) {
      setSlipSubmitError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setIsSlipSubmitting(false);
    }
  });

  useEffect(() => {
    useCartStore.persist.rehydrate();
    setHasHydrated(true);
  }, []);

  const total = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

  const submit = form.handleSubmit(async (values) => {
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shippingAddress: values,
          items: items.map((item) => ({
            productId: item.productId,
            customization: {
              sizeOptionId: item.selections.size?.optionId ?? null,
              wholePiece: Object.fromEntries(
                item.selections.wholePiece.map((entry) => [entry.groupId, entry.optionId]),
              ),
              beads: item.selections.beads.map((bead) => bead.optionId),
            },
            snapshotUrl: item.snapshotUrl,
            quantity: item.quantity,
          })),
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message ?? `Failed (${res.status})`);
      }
      const order = await res.json();
      clearCart();
      setOrderId(order.id);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setIsSubmitting(false);
    }
  });

  return {
    query: { hasHydrated, sessionStatus: status },
    session: { principal: session?.user?.principal },
    cart: { items, total },
    form: { control: form.control, submit, isSubmitting, submitError },
    result: { orderId },
    slipForm: {
      control: slipForm.control,
      submit: submitSlip,
      isSubmitting: isSlipSubmitting,
      submitError: slipSubmitError,
      submitted: slipSubmitted,
    },
  };
}
