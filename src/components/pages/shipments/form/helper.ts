"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { useRouter } from "@/i18n/navigation";
import { useEntityForm } from "@/hooks/useEntityForm";
import { shipmentSchema, shipmentDefaultValues } from "./config";

export interface ShipmentOrderInfo {
  id: string;
  status: string;
  customer: { name: string | null; email: string | null };
}

export function useShipmentFormPage(orderId: string) {
  const router = useRouter();
  const tCommon = useTranslations("common");
  const [isLoadingInitial, setIsLoadingInitial] = useState(true);
  const [order, setOrder] = useState<ShipmentOrderInfo | null>(null);

  const { form, submit, isSubmitting, submitError } = useEntityForm({
    schema: shipmentSchema,
    defaultValues: shipmentDefaultValues,
    endpoint: `/api/shipments/${orderId}`,
    method: "PUT",
    onSuccess: () => {
      toast.success(tCommon("toast.saved"));
      router.push("/admin/shipments");
    },
  });

  useEffect(() => {
    fetch(`/api/shipments/${orderId}`)
      .then((res) => res.json())
      .then((data) => {
        setOrder({ id: data.id, status: data.status, customer: data.customer });
        if (data.shipment) {
          form.reset({
            courier: data.shipment.courier ?? "",
            trackingNumber: data.shipment.trackingNumber ?? "",
            status: data.shipment.status,
          });
        }
      })
      .finally(() => setIsLoadingInitial(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderId]);

  return {
    order,
    form: { control: form.control, submit, isSubmitting, submitError, isLoadingInitial },
  };
}
