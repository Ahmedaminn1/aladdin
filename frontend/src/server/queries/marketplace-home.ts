import "server-only";
import type { HomeRow, MarketplaceHomeProps } from "@/features/marketplace-home/marketplace-home";
import { DEFAULT_MARKETPLACE_HOME, type MarketplaceHomeContent } from "@/features/marketplace-home/marketplace-sections";
import type { Facets, PublicCard } from "@/features/marketplace/live/public-contract";
import { loadPublicCatalogPage } from "./marketplace-public";

const ROWS = 3;
const ROW_SIZE = 8;

/** Published home content. The admin builder (`lib/site-content`) will supply this; until then the defaults apply. */
export async function loadMarketplaceHomeContent(): Promise<MarketplaceHomeContent> {
  return DEFAULT_MARKETPLACE_HOME;
}

export type MarketplaceHomeData = Omit<MarketplaceHomeProps, "locale"> & { cards: PublicCard[] };

/** Everything on the home that comes from the real catalog; every read degrades to an empty section. */
export async function loadMarketplaceHomeData(facets: Facets, newest: PublicCard[]): Promise<MarketplaceHomeData> {
  const content = await loadMarketplaceHomeContent();
  const top = facets.categories.filter((c) => c.count > 0).slice(0, ROWS);
  const flashKey = content.flash?.categoryKey;
  const [rowPages, flashPage] = await Promise.all([
    Promise.all(top.map((c) => loadPublicCatalogPage({ category: c.key, sort: "newest", page: 1, limit: ROW_SIZE }))),
    flashKey ? loadPublicCatalogPage({ category: flashKey, sort: "newest", page: 1, limit: ROW_SIZE }) : Promise.resolve(null),
  ]);
  const rows: HomeRow[] = top.flatMap((c, i) => {
    const items = rowPages[i]?.items ?? [];
    return items.length > 0 ? [{ category: { key: c.key, name_ar: c.name_ar, name_en: c.name_en }, items }] : [];
  });
  const flashItems = flashPage?.items ?? [];
  const cards = [...newest, ...rows.flatMap((r) => r.items), ...flashItems];
  const seen = new Map<string, string>();
  for (const card of cards) if (card.seller_official && card.seller_slug && !seen.has(card.seller_slug)) seen.set(card.seller_slug, card.seller_name);
  return { content, categories: facets.categories, newest, rows, flashItems, showrooms: [...seen].slice(0, 12).map(([slug, name]) => ({ slug, name })), cards };
}
