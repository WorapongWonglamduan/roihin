import { InventoryForm } from "@/components/pages/inventory/form";

export default async function EditInventoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <InventoryForm inventoryId={id} />;
}
