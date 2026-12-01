"use client";

import Image from "next/image";
import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import type { HeroAccordionContent } from "./landing-sections";
import styles from "./hero-accordion.module.css";

/**
 * The landing hero: five image panels, exactly one open (Change Proposal §03).
 *
 * - Opens on click / tap / keyboard, and on mouse hover after `hoverDelayMs` (touch and pen never use hover).
 * - Horizontal on wide screens, stacked headers on phones (CSS only). The row follows the document direction, so it
 *   mirrors in RTL with no extra code.
 * - Autoplay is optional (`content.autoplay`), shows a progress bar, can be paused, pauses while the pointer or focus is
 *   inside, and never starts when the visitor prefers reduced motion.
 * - Content comes entirely from `content`, so the admin can edit the image, title, text and link of every panel.
 */
export function HeroAccordion({ content, priorityImage = false }: { content: HeroAccordionContent; priorityImage?: boolean }) {
  const uid = useId();
  const panels = content.panels;
  const [active, setActive] = useState(0);
  const [playing, setPlaying] = useState(content.autoplay);
  const [reduced, setReduced] = useState(false);
  const [engaged, setEngaged] = useState(false);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const headers = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  const running = playing && !reduced && !engaged && panels.length > 1;
  useEffect(() => {
    if (!running) return;
    const timer = setTimeout(() => setActive((i) => (i + 1) % panels.length), content.autoplayMs);
    return () => clearTimeout(timer);
  }, [running, active, panels.length, content.autoplayMs]);

  useEffect(() => () => { if (hoverTimer.current) clearTimeout(hoverTimer.current); }, []);

  const clearHover = useCallback(() => {
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    hoverTimer.current = null;
  }, []);

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = panels.length - 1;
    const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
    const horizontal = window.matchMedia("(min-width: 701px)").matches;
    let next = -1;
    if (event.key === "Home") next = 0;
    else if (event.key === "End") next = last;
    else if (event.key === "ArrowDown" || (horizontal && event.key === (rtl ? "ArrowLeft" : "ArrowRight"))) next = index === last ? 0 : index + 1;
    else if (event.key === "ArrowUp" || (horizontal && event.key === (rtl ? "ArrowRight" : "ArrowLeft"))) next = index === 0 ? last : index - 1;
    if (next < 0) return;
    event.preventDefault();
    setActive(next);
    headers.current[next]?.focus();
  };

  return (
    <div
      className={styles.root}
      role="group"
      aria-roledescription="carousel"
      aria-label={content.label}
      onPointerEnter={() => setEngaged(true)}
      onPointerLeave={() => setEngaged(false)}
      onFocusCapture={() => setEngaged(true)}
      onBlurCapture={() => setEngaged(false)}
    >
      <ul className={styles.track}>
        {panels.map((panel, index) => {
          const open = index === active;
          const buttonId = `${uid}-h${index}`;
          const regionId = `${uid}-r${index}`;
          return (
            <li key={panel.id} className={styles.panel} data-open={open || undefined}>
              <Image src={panel.image.src} alt={open ? panel.image.alt : ""} fill sizes="(max-width: 700px) 100vw, 60vw" className={styles.img} priority={priorityImage && index === 0} />
              <div className={styles.dock}>
                <button
                  type="button"
                  id={buttonId}
                  ref={(node) => { headers.current[index] = node; }}
                  className={styles.header}
                  aria-expanded={open}
                  aria-controls={regionId}
                  onClick={() => { clearHover(); setActive(index); }}
                  onKeyDown={(event) => onKeyDown(event, index)}
                  onPointerEnter={(event) => {
                    if (event.pointerType !== "mouse" || open) return;
                    clearHover();
                    hoverTimer.current = setTimeout(() => setActive(index), content.hoverDelayMs);
                  }}
                  onPointerLeave={clearHover}
                >
                  <b aria-hidden="true">{String(index + 1).padStart(2, "0")}</b>
                  <span>{panel.title}</span>
                </button>
                <div id={regionId} role="region" aria-labelledby={buttonId} className={styles.body} inert={!open}>
                  <h2>{panel.headline}</h2>
                  <p>{panel.body}</p>
                  <a className={styles.cta} href={panel.cta.href} tabIndex={open ? 0 : -1}>{panel.cta.label}</a>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
      {content.autoplay ? (
        <div className={styles.controls}>
          <button type="button" className={styles.toggle} aria-pressed={playing} onClick={() => setPlaying((p) => !p)} disabled={reduced}>
            {playing ? content.pause : content.play}
          </button>
          <span className={styles.progress} aria-hidden="true">
            {running ? <i key={active} style={{ animationDuration: `${content.autoplayMs}ms` }} /> : null}
          </span>
        </div>
      ) : null}
    </div>
  );
}
