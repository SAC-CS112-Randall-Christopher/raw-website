"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { contactLinkService } from "../lib/marketing-events";
import { recordMarketingEvent } from "../lib/marketing-client";
import { crossesGoogleAnalyticsBoundary, recordGoogleEvent } from "../lib/google-analytics";

export function MarketingMeasurement() {
  const pathname = usePathname();
  const lastPath = useRef<string | null>(null);
  useEffect(() => {
    if (lastPath.current !== pathname) {
      lastPath.current = pathname;
      recordMarketingEvent("page_view");
    }
  }, [pathname]);
  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (!(event.target instanceof Element)) return;
      const anchor = event.target.closest("a[href]");
      if (!(anchor instanceof HTMLAnchorElement)) return;
      const url = new URL(anchor.href, window.location.href);
      if (!event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey
        && (!anchor.target || anchor.target === "_self") && !anchor.hasAttribute("download") && crossesGoogleAnalyticsBoundary(url)) {
        // Prevent the client router from keeping GTM alive in a review document.
        event.preventDefault();
        window.location.assign(url.href);
        return;
      }
      if (url.href === "https://calendar.app.google/Qwnjw6tS5TdDo5Hh7") {
        recordMarketingEvent("booking_click");
        recordGoogleEvent("booking_click");
      }
      if (url.hostname === "connectedfrontiers.com") {
        recordMarketingEvent("connected_frontiers_click");
        recordGoogleEvent("connected_frontiers_click");
      }
      if (url.origin === window.location.origin && /^\/contact\/?$/.test(url.pathname)) {
        recordMarketingEvent("contact_click", contactLinkService(url.search));
      }
      if (url.protocol === "tel:") {
        recordMarketingEvent("phone_click");
        recordGoogleEvent("phone_click");
      }
      if (url.protocol === "mailto:" && !anchor.hasAttribute("data-feedback-link")) {
        recordMarketingEvent("email_click");
        recordGoogleEvent("email_click");
      }
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);
  return null;
}
