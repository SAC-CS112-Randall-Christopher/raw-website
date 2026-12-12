import { acquisitionCampaigns, contactLinkService, marketingAcquisition, marketingCampaign, marketingChannel, marketingChannels, publicMarketingPath, publicMarketingService, type MarketingContext, type MarketingEvent } from "./marketing-events";
import { googleAnalyticsPreference } from "./analytics-preference";
import { vendorDemoId, type VendorDemoId } from "./vendor-demos";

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
  try {
    const saved = JSON.parse(sessionStorage.getItem(contextKey) ?? "null");
    const previousLanding = typeof saved?.landing === "string" ? publicMarketingPath(saved.landing) : null;
    const previousChannel = marketingChannels.find(channel => channel === saved?.channel);
    const incomingCampaign = marketingAcquisition(query);
    const firstCampaign = incomingCampaign ?? acquisitionCampaigns.find(campaign => campaign.name === saved?.acquisitionCampaign);
    // Some apps omit the referrer. Accept only the fixed source hint on an untagged first visit.
    const channel = !document.referrer && query.get("utm_source") === "chatgpt.com"
      ? "ai_assistant" : marketingChannel(document.referrer);
    const context: MarketingContext = {
      landing: incomingCampaign ? landing : previousLanding ?? landing,
      channel: firstCampaign?.channel ?? previousChannel ?? channel,
      test: testChoice === "1" || (testChoice !== "0" && saved?.test === true),
      service: service ?? (incomingCampaign ? null : publicMarketingService(saved?.service)) ?? "none",
      acquisitionCampaign: firstCampaign?.name ?? null,
    };
    sessionStorage.setItem(contextKey, JSON.stringify(context));
    return context;
  } catch {
    // Skip measurement when the test flag cannot safely follow navigation.
    return null;
  }
}

function postMarketingEvent(body: object): void {
  void fetch("/api/marketing-events", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body), keepalive: true, credentials: "omit", referrerPolicy: "no-referrer",
  }).catch(() => {});
}

export function demoPlayAllowed(): boolean {
  return measurementAllowed() && publicMarketingPath(window.location.pathname) === "/demos"
    && googleAnalyticsPreference() === "allowed";
}

export function recordDemoPlay(demoId: VendorDemoId): boolean {
  try {
    if (!demoPlayAllowed() || !vendorDemoId(demoId)) return false;
    const context = marketingContext();
    if (!context) return false;
    // Demo reports use only the selected video and the QA/production split.
    postMarketingEvent({
      event: "demo_play", page: "/demos", landing: "/demos", channel: "direct",
      campaign: "none", test: context.test, service: demoId,
    });
    return true;
  } catch { return false; }
}

export function recordMarketingEvent(event: Exclude<MarketingEvent, "demo_play">, linkedService?: string | null): void {
  try {
    const context = marketingContext();
    const page = publicMarketingPath(window.location.pathname);
    if (!context || !page) return;
    const compactTouch = window.matchMedia?.("(pointer: coarse) and (max-width: 1024px)");
    const device = compactTouch ? (compactTouch.matches ? "mobile" : "desktop") : "unknown";
    const campaign = marketingCampaign(window.location.search);
    postMarketingEvent({
      event, page, landing: context.landing, channel: context.channel, test: context.test,
      service: linkedService === null ? "none" : publicMarketingService(linkedService) ?? context.service, device,
      campaign: event === "inquiry_success" && context.acquisitionCampaign
        ? context.acquisitionCampaign : campaign === "none" ? context.acquisitionCampaign ?? "none" : campaign,
    });
  } catch { /* Measurement must never block an inquiry or navigation. */ }
}
