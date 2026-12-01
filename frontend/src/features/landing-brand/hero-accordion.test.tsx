import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { HeroAccordion } from "./hero-accordion";
import { HERO_ACCORDION } from "./landing-sections";

vi.mock("next/image", () => ({ default: (props: { alt: string; src: string }) => <span role="img" aria-label={props.alt} data-src={props.src} /> }));

describe("hero accordion", () => {
  it("keeps exactly one panel open and switches on click", () => {
    render(<HeroAccordion content={HERO_ACCORDION} />);
    const headers = screen.getAllByRole("button");
    expect(headers).toHaveLength(5);
    expect(headers.filter((h) => h.getAttribute("aria-expanded") === "true")).toHaveLength(1);
    fireEvent.click(headers[3]!);
    expect(headers[3]).toHaveAttribute("aria-expanded", "true");
    expect(headers.filter((h) => h.getAttribute("aria-expanded") === "true")).toHaveLength(1);
  });

  it("moves between panels with the arrow keys", () => {
    render(<HeroAccordion content={HERO_ACCORDION} />);
    const headers = screen.getAllByRole("button");
    fireEvent.keyDown(headers[0]!, { key: "ArrowDown" });
    expect(headers[1]).toHaveAttribute("aria-expanded", "true");
    fireEvent.keyDown(headers[1]!, { key: "End" });
    expect(headers[4]).toHaveAttribute("aria-expanded", "true");
  });
});
