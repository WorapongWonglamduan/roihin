import { ProductConfigurator } from "@/components/pages/configurator";

export default async function CustomizeProductPage({
  params,
}: {
  params: Promise<{ productSlug: string }>;
}) {
  const { productSlug } = await params;
  return <ProductConfigurator slug={productSlug} />;
}
