"use client";

import { TermLink } from "./term-link";

export function MobileNav({ items, bookingLink }: {
  items: { href: string; label: string; fullDocument?: boolean }[];
  bookingLink: string;
}) {
  return (
    <details className="mobile-nav"
      onClick={(event) => {
        if ((event.target as HTMLElement).closest("a")) event.currentTarget.open = false;
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.currentTarget.open = false;
          event.currentTarget.querySelector("summary")?.focus();
        }
      }}>
      <summary>Menu</summary>
      <nav aria-label="Mobile navigation">
        {items.map((item) => item.fullDocument
          ? <a key={item.href} href={item.href}>{item.label}</a>
          : <TermLink key={item.href} href={item.href}>{item.label}</TermLink>
        )}
        <a href={bookingLink} target="_blank" rel="noreferrer">Book a free 30-minute consultation</a>
        <TermLink href="/contact">Send a message</TermLink>
      </nav>
    </details>
  );
}
