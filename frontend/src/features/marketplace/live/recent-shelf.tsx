"use client";

import { useRecentlyViewed } from "../home/recently-viewed";
import { HomeProductCard } from "../home/home-card";
import type { Locale } from "../marketplace-types";
import { productPagePath } from "@/lib/marketplace/product-link";
import { Shelf } from "./product-shelf";

/**
 * "Previously browsed products" (Noon): the products this browser opened before, newest first, without the one on the
 * page. The list lives in this browser only (localStorage), so there is nothing to load and nothing is sent anywhere;
 * until the browser has opened another product the shelf is not drawn.
 */
export function RecentShelf({ currentSlug, title, locale }: { currentSlug: string; title: string; locale: Locale }) {
  const viewed = useRecentlyViewed().filter((i) => i.slug !== currentSlug);
  return (
    <Shelf
      id="pdp-recent"
      title={title}
      locale={locale}
      dir={locale === "ar" ? "rtl" : "ltr"}
      items={viewed.map((i) => ({
        key: i.slug,
        node: <HomeProductCard locale={locale} card={{ key: i.slug, href: productPagePath(i.slug), title: { ar: i.name, en: i.name }, imageId: i.imageId, priceEgp: i.priceEgp ?? null }} />,
      }))}
    />
  );
}
