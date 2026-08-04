import { getLocale, getTranslations } from "next-intl/server";
import { ArrowRight, Gem, Palette, Sparkles, Truck } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";
import { getLocalizedField } from "@/lib/i18n/content";

export default async function Home() {
  const t = await getTranslations("shop");
  const locale = await getLocale();
  const year = new Date().getFullYear();
  const products = await prisma.product.findMany({
    where: { isActive: true },
    orderBy: { createdAt: "desc" },
    take: 6,
    include: { media: { where: { isPrimary: true, kind: "IMAGE" } } },
  });
  const featuredProduct = products[0];

  const features = [
    { icon: Palette, title: t("landing.feature1Title"), description: t("landing.feature1Description") },
    { icon: Gem, title: t("landing.feature2Title"), description: t("landing.feature2Description") },
    { icon: Truck, title: t("landing.feature3Title"), description: t("landing.feature3Description") },
  ];

  return (
    <div className="flex flex-1 flex-col">
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-24 -left-24 size-80 rounded-full bg-primary/25 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 top-10 size-96 rounded-full bg-primary/15 blur-3xl"
        />

        <div className="relative mx-auto flex max-w-3xl flex-col items-center gap-6 px-6 py-24 text-center sm:py-32">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-4 py-1.5 text-xs font-medium text-primary">
            <Sparkles className="size-3.5" />
            {t("landing.eyebrow")}
          </span>

          <h1 className="text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
            {t("landing.title")}
          </h1>
          <p className="max-w-xl text-lg text-muted-foreground text-balance">{t("landing.subtitle")}</p>

          <div className="mt-2 flex flex-col gap-3 sm:flex-row">
            <Button
              size="lg"
              className="rounded-full px-8 shadow-lg shadow-primary/20"
              disabled={!featuredProduct}
              nativeButton={!featuredProduct}
              render={featuredProduct ? <Link href={`/customize/${featuredProduct.slug}`} /> : undefined}
            >
              {t("landing.cta")}
              <ArrowRight className="size-4" />
            </Button>
            {products.length > 0 && (
              <Button
                size="lg"
                variant="outline"
                className="rounded-full px-8"
                nativeButton={false}
                render={<Link href="#products" />}
              >
                {t("landing.secondaryCta")}
              </Button>
            )}
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-5xl px-6 py-16">
        <h2 className="mb-10 text-center text-2xl font-semibold tracking-tight">{t("landing.whyTitle")}</h2>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          {features.map((feature) => (
            <div
              key={feature.title}
              className="flex flex-col items-center gap-3 rounded-2xl bg-card px-6 py-8 text-center ring-1 ring-foreground/10 transition-shadow hover:shadow-lg"
            >
              <div className="flex size-12 items-center justify-center rounded-full bg-primary/10">
                <feature.icon className="size-5 text-primary" />
              </div>
              <h3 className="font-medium">{feature.title}</h3>
              <p className="text-sm text-muted-foreground">{feature.description}</p>
            </div>
          ))}
        </div>
      </section>

      {products.length > 0 && (
        <section id="products" className="mx-auto w-full max-w-5xl scroll-mt-20 px-6 py-16">
          <h2 className="mb-6 text-2xl font-semibold tracking-tight">{t("landing.featuredTitle")}</h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => (
              <Link key={product.id} href={`/customize/${product.slug}`} className="group">
                <Card
                  className="h-full overflow-hidden ring-foreground/10 transition-all group-hover:-translate-y-1 group-hover:shadow-xl group-hover:ring-primary/30"
                  size="sm"
                >
                  <div className="relative aspect-square w-full overflow-hidden bg-muted">
                    {product.media[0] && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={product.media[0].url}
                        alt={getLocalizedField(product.nameI18n as Record<string, string>, locale)}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    )}
                    <span className="absolute top-2 left-2 rounded-full bg-background/90 px-2.5 py-1 text-[11px] font-medium text-foreground shadow-sm">
                      {t("landing.customizeBadge")}
                    </span>
                  </div>
                  <CardContent className="flex flex-col gap-1">
                    <span className="font-medium">
                      {getLocalizedField(product.nameI18n as Record<string, string>, locale)}
                    </span>
                    <span className="flex items-center gap-1 text-sm text-muted-foreground">
                      {t("landing.priceFrom", { price: Number(product.basePrice).toLocaleString() })}
                      <ArrowRight className="size-3.5 text-primary opacity-0 transition-opacity group-hover:opacity-100" />
                    </span>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="px-6 py-16">
        <div className="mx-auto flex max-w-4xl flex-col items-center gap-6 rounded-3xl bg-primary/10 px-8 py-16 text-center ring-1 ring-primary/20">
          <h2 className="max-w-lg text-2xl font-semibold tracking-tight text-balance sm:text-3xl">
            {t("landing.closingTitle")}
          </h2>
          <Button
            size="lg"
            className="rounded-full px-8 shadow-lg shadow-primary/20"
            disabled={!featuredProduct}
            nativeButton={!featuredProduct}
            render={featuredProduct ? <Link href={`/customize/${featuredProduct.slug}`} /> : undefined}
          >
            {t("landing.closingCta")}
            <ArrowRight className="size-4" />
          </Button>
        </div>
      </section>

      <footer className="border-t border-border px-6 py-8">
        <div className="mx-auto flex max-w-5xl flex-col items-center gap-1 text-center text-sm text-muted-foreground">
          <span className="flex items-center gap-1.5 font-medium text-foreground">
            <Gem className="size-4 text-primary" />
            Roihin
          </span>
          <p>{t("landing.footerTagline")}</p>
          <p>&copy; {year} Roihin</p>
        </div>
      </footer>
    </div>
  );
}
