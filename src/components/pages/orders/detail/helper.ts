"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import type { ProductCustomization } from "@/lib/customization/types";
import type { OptionGroupKind } from "@/generated/prisma/enums";

export interface OrderDetail {
  id: string;
  status: string;
  totalPrice: string;
  shippingAddress: Record<string, string>;
  createdAt: string;
  customer: { id: string; name: string | null; email: string | null; phone: string | null };
  items: {
    id: string;
    quantity: number;
    unitPrice: string;
    customization: ProductCustomization;
    snapshotUrl: string | null;
    product: {
      id: string;
      nameI18n: Record<string, string>;
      slug: string;
      optionGroups: {
        id: string;
        kind: OptionGroupKind;
        nameI18n: Record<string, string>;
        options: { id: string; labelI18n: Record<string, string>; priceDelta: string; meshRef: string | null; beadCount: number | null }[];
      }[];
    };
  }[];
  shipment: { courier: string | null; trackingNumber: string | null; status: string } | null;
  paymentSlipUrl: string | null;
  paymentApprovedAt: string | null;
  paymentRejectedReason: string | null;
}

export function useOrderDetailPage(orderId: string) {
  const tCommon = useTranslations("common");
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [status, setStatus] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  function load() {
    setIsLoading(true);
    fetch(`/api/orders/${orderId}`)
      .then((res) => res.json())
      .then((data: OrderDetail) => {
        setOrder(data);
        setStatus(data.status);
      })
      .finally(() => setIsLoading(false));
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId]);

  async function saveStatus() {
    setIsSaving(true);
    setSaveError(null);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message ?? `Failed (${res.status})`);
      }
      load();
      toast.success(tCommon("toast.saved"));
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setIsSaving(false);
    }
  }

  const [isApproving, setIsApproving] = useState(false);
  const [isRejecting, setIsRejecting] = useState(false);
  const [paymentActionError, setPaymentActionError] = useState<string | null>(null);

  async function approvePayment() {
    setIsApproving(true);
    setPaymentActionError(null);
    try {
      const res = await fetch(`/api/orders/${orderId}/approve-payment`, { method: "POST" });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message ?? `Failed (${res.status})`);
      }
      load();
      toast.success(tCommon("toast.saved"));
    } catch (err) {
      setPaymentActionError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setIsApproving(false);
    }
  }

  async function rejectPayment(reason: string) {
    setIsRejecting(true);
    setPaymentActionError(null);
    try {
      const res = await fetch(`/api/orders/${orderId}/reject-payment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message ?? `Failed (${res.status})`);
      }
      load();
      toast.success(tCommon("toast.saved"));
    } catch (err) {
      setPaymentActionError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setIsRejecting(false);
    }
  }

  return {
    query: { order, isLoading },
    statusForm: { status, setStatus, isSaving, saveError, save: saveStatus },
    paymentActions: { isApproving, isRejecting, error: paymentActionError, approve: approvePayment, reject: rejectPayment },
  };
}
