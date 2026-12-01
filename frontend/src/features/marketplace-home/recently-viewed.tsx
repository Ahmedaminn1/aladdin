"use client";

import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";
import type { Locale } from "../marketplace/marketplace-types";
import styles from "./marketplace-home.module.css";

/**
 * Recently viewed products, kept in this browser only (localStorage). Nothing is sent anywhere. The product page calls
 * `RecentlyViewedTracker`; the home reads the list with `RecentlyViewedRail`.
 */
const KEY = "aladdin.market.recent.v1";
const MAX = 8;

export type RecentItem = { slug: string; name: string };

export function parseRecent(raw: string | null): RecentItem[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return value
      .filter((v): v is RecentItem => typeof v === "object" && v !== null && typeof (v as RecentItem).slug === "string" && typeof (v as RecentItem).name === "string" && /^[a-z0-9-]{1,120}$/.test((v as RecentItem).slug))
      .slice(0, MAX);
  } catch {
    return [];
  }
}

export function pushRecent(list: RecentItem[], item: RecentItem): RecentItem[] {
  return [item, ...list.filter((i) => i.slug !== item.slug)].slice(0, MAX);
}

export function RecentlyViewedTracker({ slug, name }: { slug: string; name: string }) {
  useEffect(() => {
    try {
      window.localStorage.setItem(KEY, JSON.stringify(pushRecent(parseRecent(window.localStorage.getItem(KEY)), { slug, name })));
    } catch {
      /* storage unavailable (private mode): the list is a convenience, not a requirement */
    }
  }, [slug, name]);
  return null;
}

const subscribeStorage = (notify: () => void) => {
  window.addEventListener("storage", notify);
  return () => window.removeEventListener("storage", notify);
};
const readRaw = () => {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
};

export function RecentlyViewedRail({ locale }: { locale: Locale }) {
  // `null` on the server and while hydrating, so the rail only ever appears from this browser's own list.
  const raw = useSyncExternalStore(subscribeStorage, readRaw, () => null);
  const items = parseRecent(raw);
  if (items.length === 0) return null;
  return (
    <section className={styles.block} aria-labelledby="mh-recent">
      <h2 id="mh-recent">{locale === "ar" ? "شاهدتها مؤخرًا" : "Recently viewed"}</h2>
      <ul className={styles.chips}>
        {items.map((i) => <li key={i.slug}><Link href={`/market/products/${i.slug}`}>{i.name}</Link></li>)}
      </ul>
    </section>
  );
}
