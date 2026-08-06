import { StockAdjust } from "@/components/pages/inventory/other/stock-adjust";

export default async function AdjustInventoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <StockAdjust inventoryItemId={id} />;
}
