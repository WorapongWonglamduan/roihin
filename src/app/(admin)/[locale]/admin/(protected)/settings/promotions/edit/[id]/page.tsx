import { PromotionForm } from "@/components/pages/settings/promotions/form";

export default async function EditPromotionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PromotionForm promotionId={id} />;
}
