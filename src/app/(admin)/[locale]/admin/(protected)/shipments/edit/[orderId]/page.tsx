import { ShipmentForm } from "@/components/pages/shipments/form";

export default async function EditShipmentPage({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params;
  return <ShipmentForm orderId={orderId} />;
}
