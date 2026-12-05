import { contactLinkService, marketingCampaign, marketingChannel, marketingChannels, publicMarketingPath, publicMarketingService, type MarketingContext, type MarketingEvent } from "./marketing-events";

const contextKey = "raw-marketing-context-v1";

export function measurementAllowed(): boolean {
  return typeof window !== "undefined" && window.location.hostname === "randallautomationworks.com"
    && navigator.doNotTrack !== "1" && navigator.doNotTrack !== "yes"
    && !(navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl;
}

export function marketingTestSession(): boolean {
  // Optional analytics also stays off when the QA flag cannot survive navigation.
  return marketingContext()?.test !== false;
}

export function marketingContext(): MarketingContext | null {
  if (!measurementAllowed()) return null;
  const landing = publicMarketingPath(window.location.pathname);
  if (!landing) return null;
  const query = new URLSearchParams(window.location.search);
  const testChoice = query.get("measurement_test");
  const service = landing === "/contact" ? contactLinkService(window.location.search) : publicMarketingService(landing);
  const businessProfile = query.get("utm_source") === "google" && query.get("utm_medium") === "organic"
    && query.get("utm_campaign") === "business-profile";
  try {
    const saved = JSON.parse(sessionStorage.getItem(contextKey) ?? "null");
    const previousLanding = typeof saved?.landing === "string" ? publicMarketingPath(saved.landing) : null;
    const previousChannel = marketingChannels.find(channel => channel === saved?.channel);
    const context = {
      landing: previousLanding ?? landing,
      channel: previousChannel ?? (businessProfile ? "google" : marketingChannel(document.referrer)),
      test: testChoice === "1" || (testChoice !== "0" && saved?.test === true),
      service: service ?? publicMarketingService(saved?.service) ?? "none",
    };
    sessionStorage.setItem(contextKey, JSON.stringify(context));
    return context;
  } catch {
    // Skip measurement when the test flag cannot safely follow navigation.
    return null;
  }
}

export function recordMarketingEvent(event: MarketingEvent, linkedService?: string | null): void {
  try {
    const context = marketingContext();
    const page = publicMarketingPath(window.location.pathname);
    if (!context || !page) return;
    const compactTouch = window.matchMedia?.("(pointer: coarse) and (max-width: 1024px)");
    const device = compactTouch ? (compactTouch.matches ? "mobile" : "desktop") : "unknown";
    const body = { event, page, ...context, service: publicMarketingService(linkedService) ?? context.service, device, campaign: marketingCampaign(window.location.search) };
    void fetch("/api/marketing-events", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body), keepalive: true, credentials: "omit", referrerPolicy: "no-referrer",
    }).catch(() => {});
  } catch { /* Measurement must never block an inquiry or navigation. */ }
}
