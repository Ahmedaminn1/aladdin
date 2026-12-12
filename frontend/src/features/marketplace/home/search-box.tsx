"use client";

import { MagnifyingGlassIcon, XIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import type { Locale } from "../marketplace-types";
import styles from "./market-frame.module.css";

type Suggestion = { slug: string; name_ar: string; name_en: string; image: string | null; href: string };

/**
 * The header's search box with suggestions, the way Noon's drops down as you type: after a short pause it asks
 * `/market/suggest` for products that match and lists them with their picture; the first row is the search itself.
 * It stays a plain GET form (Enter, or the button, goes to the results), so it still works without JavaScript.
 */
export function SearchBox({ q, locale, placeholder, buttonLabel, clearLabel }: { q: string; locale: Locale; placeholder: string; buttonLabel: string; clearLabel: string }) {
  const [value, setValue] = useState(q);
  const [items, setItems] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const box = useRef<HTMLFormElement>(null);
  const listId = useId();
  // the box follows the address when it changes (a filter, back and forward)
  const [seen, setSeen] = useState(q);
  if (seen !== q) {
    setSeen(q);
    setValue(q);
  }

  useEffect(() => {
    const term = value.trim();
    if (term.length < 2) return;
    const controller = new AbortController();
    const id = window.setTimeout(() => {
      fetch(`/market/suggest?q=${encodeURIComponent(term)}`, { signal: controller.signal })
        .then((r) => (r.ok ? r.json() : { items: [] }))
        .then((d: { items?: Suggestion[] }) => setItems(d.items ?? []))
        .catch(() => undefined);
    }, 220);
    return () => {
      window.clearTimeout(id);
      controller.abort();
    };
  }, [value]);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const term = value.trim();
  const shown = term.length >= 2 ? items : [];
  const name = (s: Suggestion) => (locale === "ar" ? s.name_ar : s.name_en) || s.name_ar || s.name_en;
  const panelOpen = open && term.length >= 2;
  const rows = [{ key: "q", href: `/market?q=${encodeURIComponent(term)}`, label: term, image: null as string | null }, ...shown.map((s) => ({ key: s.slug, href: s.href, label: name(s), image: s.image }))];

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") setOpen(false);
    else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!panelOpen) return;
      e.preventDefault();
      setActive((a) => (e.key === "ArrowDown" ? (a + 1) % rows.length : (a - 1 + rows.length) % rows.length));
    } else if (e.key === "Enter" && active >= 0 && panelOpen) {
      e.preventDefault();
      window.location.assign(rows[active]!.href);
    }
  };

  return (
    <form ref={box} className={styles.search} role="search" action="/market" onKeyDown={onKey}>
      <MagnifyingGlassIcon size={20} aria-hidden="true" />
      <input
        type="search"
        name="q"
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => setOpen(true)}
        maxLength={100}
        placeholder={placeholder}
        aria-label={placeholder}
        autoComplete="off"
        role="combobox"
        aria-expanded={panelOpen}
        aria-controls={listId}
        aria-autocomplete="list"
        required
      />
      {value ? (
        <button type="button" className={styles.searchClear} aria-label={clearLabel} onClick={() => { setValue(""); setOpen(false); }}>
          <XIcon size={16} aria-hidden="true" />
        </button>
      ) : null}
      <button type="submit">{buttonLabel}</button>
      {panelOpen ? (
        <ul id={listId} className={styles.suggest} role="listbox">
          {rows.map((r, i) => (
            <li key={r.key} role="option" aria-selected={i === active}>
              <Link href={r.href} className={i === active ? styles.suggestActive : undefined} onClick={() => setOpen(false)}>
                {r.image ? <img src={r.image} alt="" width={32} height={32} loading="lazy" decoding="async" /> : <span className={styles.suggestIcon}><MagnifyingGlassIcon size={18} aria-hidden="true" /></span>}
                <span>{r.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </form>
  );
}
