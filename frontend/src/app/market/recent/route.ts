import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabase/server";
import { clientRateLimit } from "@/server/auth/client-rate-limit";
import { marketplacePublicImageUrls } from "@/server/media/marketplace-public-images";
import { loadPublicCatalogPage, type PublicCard } from "@/server/queries/marketplace-public";
import { isMarketplacePreviewEnabled } from "@/lib/env";

export const dynamic = "force-dynamic";

const SLUG = /^[a-z0-9-]{1,120}$/;

/**
 * `/market/recent?s=<slug>&n=<name>&s=...` — the full cards of the products this browser opened before, for the
 * "Previously browsed products" shelf. The browser only remembers a slug and a name, so each card is found through
 * the same public catalogue read as every other card (a product that is no longer published simply is not returned).
 * At most eight, in the order asked; nothing is stored.
 */
export async function GET(request: Request) {
  const headers = { "cache-control": "private, max-age=60" } as const;
  if (!isMarketplacePreviewEnabled()) return NextResponse.json({ items: [], images: {} }, { headers });
  const params = new URL(request.url).searchParams;
  const slugs = params.getAll("s");
  const names = params.getAll("n");
  const asked = slugs.slice(0, 8).map((slug, i) => ({ slug, name: (names[i] ?? "").trim().slice(0, 100) })).filter((a) => SLUG.test(a.slug) && a.name.length > 0);
  if (asked.length === 0) return NextResponse.json({ items: [], images: {} }, { headers });
  const limited = await clientRateLimit("market-suggest", request.headers);
  if (limited.outcome === "limited") return NextResponse.json({ items: [], images: {} }, { status: 429, headers: { "retry-after": String(limited.retryAfterSeconds ?? 60) } });
  const found = await Promise.all(
    asked.map(async ({ slug, name }): Promise<PublicCard | null> => {
      const page = await loadPublicCatalogPage({ query: name, sort: "newest", page: 1, limit: 24 });
      return page?.items.find((item) => item.slug === slug) ?? null;
    }),
  );
  const items = found.filter((c): c is PublicCard => c !== null);
  const images = await marketplacePublicImageUrls(await getServerSupabase(), items.flatMap((i) => [i.image_id, ...(i.image_ids ?? [])]));
  return NextResponse.json({ items, images }, { headers });
}
