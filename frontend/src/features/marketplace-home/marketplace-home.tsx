"use client";

import Image from "next/image";
import Link from "next/link";
import { useNow } from "./use-now";
import { ProductCard } from "../marketplace/live/product-card";
import type { PublicCard } from "../marketplace/live/public-contract";
import type { Locale } from "../marketplace/marketplace-types";
import { Rail } from "./rail";
import { RecentlyViewedRail } from "./recently-viewed";
import { isActive, remaining, type MarketplaceHomeContent } from "./marketplace-sections";
import styles from "./marketplace-home.module.css";

export type HomeRow = { category: { key: string; name_ar: string; name_en: string }; items: PublicCard[] };

export type MarketplaceHomeProps = {
  locale: Locale;
  content: MarketplaceHomeContent;
  newest: PublicCard[];
  rows: HomeRow[];
  flashItems: PublicCard[];
  showrooms: { slug: string; name: string }[];
};

const copy = {
  ar: { prev: "السابق", next: "التالي", newest: "وصل حديثًا", showrooms: "معارض موثّقة", more: "عرض المزيد", ends: "ينتهي خلال", d: "يوم", h: "ساعة", m: "دقيقة", s: "ثانية", ended: "انتهى العرض", count: (n: number) => `${n} منتج`, all: "كل المنتجات", shortcuts: "اختصارات" },
  en: { prev: "Previous", next: "Next", newest: "New arrivals", showrooms: "Verified showrooms", more: "See more", ends: "Ends in", d: "d", h: "h", m: "m", s: "s", ended: "Offer ended", count: (n: number) => `${n} products`, all: "All products", shortcuts: "Shortcuts" },
} as const;

const label = (o: { ar: string; en: string }, locale: Locale) => o[locale] || o.ar;
const name = (o: { name_ar: string; name_en: string }, locale: Locale) => (locale === "ar" ? o.name_ar : o.name_en) || o.name_ar || o.name_en;

function Countdown({ endsAt, locale }: { endsAt: string; locale: Locale }) {
  const t = copy[locale];
  const now = useNow();
  if (!now) return null;
  const r = remaining(endsAt, now);
  if (r.done) return <p className={styles.countdown}>{t.ended}</p>;
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    <p className={styles.countdown} role="timer" aria-label={`${t.ends} ${r.days} ${t.d} ${r.hours} ${t.h} ${r.minutes} ${t.m}`}>
      <span>{t.ends}</span>
      <b>{r.days > 0 ? `${r.days}${t.d} ` : ""}{pad(r.hours)}:{pad(r.minutes)}:{pad(r.seconds)}</b>
    </p>
  );
}

/**
 * Marketplace home — Concept B (larger product cards, campaign surfaces) with Concept A's material rows and verified
 * showrooms (Change Proposal §11). Catalog sections use real data; campaign sections appear only while their scheduled
 * window is open. Sections with nothing to show are omitted rather than faked.
 */
export function MarketplaceHome({ locale, content, newest, rows, flashItems, showrooms }: MarketplaceHomeProps) {
  const t = copy[locale];
  const now = useNow();
  // Campaign surfaces depend on the clock, so they appear after hydration (never a server/client mismatch).
  const live = (s: { startsAt?: string; endsAt?: string } | null) => (s && now && isActive(s, now) ? s : null);
  const bar = live(content.dealsBar) ? content.dealsBar : null;
  const hero = live(content.campaignHero) ? content.campaignHero : null;
  const banner = live(content.collectionBanner) ? content.collectionBanner : null;
  const flash = content.flash && now && isActive({ startsAt: content.flash.startsAt, endsAt: content.flash.endsAt }, now) ? content.flash : null;
  const dir = locale === "ar" ? "rtl" : "ltr";
  const rail = (items: PublicCard[], label: string) => (
    <Rail label={label} prev={t.prev} next={t.next} dir={dir}>
      {items.map((item) => <li key={item.slug}><ProductCard item={item} locale={locale} /></li>)}
    </Rail>
  );

  return (
    <div className={styles.home}>
      {bar ? <Link href={bar.href} className={styles.dealsBar}>{label(bar.text, locale)}</Link> : null}

      {hero ? (
        <section className={styles.hero} aria-label={label(hero.title, locale)}>
          <div className={styles.heroCopy}>
            <p>{label(hero.eyebrow, locale)}</p>
            <h2>{label(hero.title, locale)}</h2>
            <p>{label(hero.body, locale)}</p>
            <Link href={hero.href} className={styles.cta}>{label(hero.cta, locale)}</Link>
          </div>
          <div className={styles.heroImg}><Image src={hero.image.src} alt={label(hero.image.alt, locale)} fill sizes="(max-width: 800px) 100vw, 50vw" /></div>
        </section>
      ) : null}

      {content.shortcuts.length > 0 ? (
        <nav aria-label={t.shortcuts} className={styles.shortcuts}>
          <ul>{content.shortcuts.map((s) => <li key={s.id}><Link href={s.href}>{label(s.label, locale)}</Link></li>)}</ul>
        </nav>
      ) : null}

      <RecentlyViewedRail locale={locale} />

      {flash && flashItems.length > 0 ? (
        <section className={`${styles.block} ${styles.flash}`} aria-labelledby="mh-flash">
          <div className={styles.head}><h2 id="mh-flash">{label(flash.title, locale)}</h2><Countdown endsAt={flash.endsAt} locale={locale} /></div>
          {rail(flashItems, label(flash.title, locale))}
        </section>
      ) : null}

      {banner ? (
        <section className={styles.banner} aria-label={label(banner.title, locale)}>
          <div className={styles.bannerImg}><Image src={banner.image.src} alt={label(banner.image.alt, locale)} fill sizes="(max-width: 800px) 100vw, 40vw" /></div>
          <div>
            <h2>{label(banner.title, locale)}</h2>
            <p>{label(banner.body, locale)}</p>
            <Link href={banner.href} className={styles.cta}>{label(banner.cta, locale)}</Link>
          </div>
        </section>
      ) : null}

      {newest.length > 0 ? (
        <section className={styles.block} aria-labelledby="mh-new">
          <div className={styles.head}><h2 id="mh-new">{t.newest}</h2><Link href="/market?sort=newest#catalog" className={styles.seeAll}>{t.more}</Link></div>
          {rail(newest, t.newest)}
        </section>
      ) : null}

      {rows.map((row) => (
        <section key={row.category.key} className={styles.block} aria-label={name(row.category, locale)}>
          <div className={styles.head}><h2>{name(row.category, locale)}</h2><Link href={`/market?category=${row.category.key}#catalog`} className={styles.seeAll}>{t.more}</Link></div>
          {rail(row.items, name(row.category, locale))}
        </section>
      ))}

      {showrooms.length > 0 ? (
        <section className={styles.block} aria-labelledby="mh-showrooms">
          <h2 id="mh-showrooms">{t.showrooms}</h2>
          <ul className={styles.chips}>{showrooms.map((s) => <li key={s.slug}><Link href={`/market/sellers/${s.slug}`}>{s.name}</Link></li>)}</ul>
        </section>
      ) : null}
    </div>
  );
}
