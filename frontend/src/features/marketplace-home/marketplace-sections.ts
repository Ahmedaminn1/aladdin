/**
 * CONTENT MODEL for the Marketplace home (Change Proposal §11, §13).
 *
 * Campaign surfaces (deals bar, campaign hero, flash-deal window, collection banner) are DATA with an explicit schedule
 * (`startsAt` / `endsAt`, ISO instants). Nothing here carries a fixed campaign date: a surface renders only while "now"
 * is inside its window, and the countdown reads `endsAt`. With no published content every campaign surface is absent, so
 * the page never shows a placeholder offer. The catalog-driven sections (categories, new arrivals, rows, verified
 * showrooms) come from the real Marketplace RPCs and need no content.
 *
 * The admin builder stores a published override of `MarketplaceHomeContent` (see `lib/site-content`); until it is wired
 * the defaults below are used.
 */
export type Schedule = { startsAt?: string; endsAt?: string };

export type Localized = { ar: string; en: string };

export type DealsBar = Schedule & { text: Localized; href: string };
export type CampaignHero = Schedule & { eyebrow: Localized; title: Localized; body: Localized; cta: Localized; href: string; image: { src: string; alt: Localized } };
export type Shortcut = { id: string; label: Localized; href: string };
/** A time-boxed featured rail: real catalog products of one category, with a countdown to `endsAt`. */
export type FlashWindow = { title: Localized; categoryKey: string; endsAt: string; startsAt?: string };
export type CollectionBanner = Schedule & { title: Localized; body: Localized; cta: Localized; href: string; image: { src: string; alt: Localized } };

export type MarketplaceHomeContent = {
  dealsBar: DealsBar | null;
  campaignHero: CampaignHero | null;
  shortcuts: Shortcut[];
  flash: FlashWindow | null;
  collectionBanner: CollectionBanner | null;
};

export const DEFAULT_MARKETPLACE_HOME: MarketplaceHomeContent = {
  dealsBar: null,
  campaignHero: null,
  shortcuts: [
    { id: "all", label: { ar: "كل المنتجات", en: "All products" }, href: "/market#catalog" },
    { id: "cart", label: { ar: "السلة", en: "Cart" }, href: "/market/cart" },
    { id: "orders", label: { ar: "طلباتي", en: "My orders" }, href: "/market/orders" },
    { id: "returns", label: { ar: "المرتجعات", en: "Returns" }, href: "/market/returns" },
  ],
  flash: null,
  collectionBanner: null,
};

/** True while `now` is inside the (open-ended) window. Invalid dates never activate a surface. */
export function isActive(schedule: Schedule, now: Date): boolean {
  const t = now.getTime();
  const start = schedule.startsAt ? Date.parse(schedule.startsAt) : Number.NEGATIVE_INFINITY;
  const end = schedule.endsAt ? Date.parse(schedule.endsAt) : Number.POSITIVE_INFINITY;
  if (Number.isNaN(start) || Number.isNaN(end)) return false;
  return t >= start && t < end;
}

export type Remaining = { done: boolean; days: number; hours: number; minutes: number; seconds: number };

export function remaining(endsAt: string, now: Date): Remaining {
  const end = Date.parse(endsAt);
  const ms = Number.isNaN(end) ? 0 : Math.max(0, end - now.getTime());
  const total = Math.floor(ms / 1000);
  return { done: ms <= 0, days: Math.floor(total / 86400), hours: Math.floor((total % 86400) / 3600), minutes: Math.floor((total % 3600) / 60), seconds: total % 60 };
}
