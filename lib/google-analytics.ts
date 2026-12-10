import { publicServices } from "./discovery";
import { contactServiceOptions } from "./contact-services";
import { marketingContext, marketingTestSession, measurementAllowed } from "./marketing-client";
import { acquisitionCampaigns, marketingCampaign, publicMarketingPath } from "./marketing-events";

const containerId = "GTM-KGVBPGTB";
const measurementId = "G-SDD366LEYM";
const legacyDisableKey = "ga-disable-G-RM5TK39Z4D";
const enabled = process.env.NEXT_PUBLIC_RAW_GOOGLE_ANALYTICS_ENABLED === "true";
const preferenceKey = "raw-google-analytics-v1";
const preferenceEvent = "raw-google-analytics-preference";
const disableKey = `ga-disable-${measurementId}` as const;
const googleWindow = () => window as Window & { dataLayer?: unknown[]; [disableKey]?: boolean; [legacyDisableKey]?: boolean };

const referralOrigins = [
  "https://www.google.com", "https://google.com", "https://www.bing.com", "https://bing.com",
  "https://duckduckgo.com", "https://search.yahoo.com", "https://search.brave.com",
  "https://connectedfrontiers.com", "https://www.linkedin.com", "https://www.facebook.com",
  "https://www.instagram.com", "https://x.com", "https://t.co",
];

export type GoogleEvent = "page_view" | "service_page_view" | "generate_lead" | "booking_click"
  | "phone_click" | "email_click" | "connected_frontiers_click";

type Preference = "allowed" | "declined" | "unselected";
let temporaryPreference: Preference | undefined;
let started = false;
let lastPage: string | undefined;
let pageReferrer = "";
let documentIsPublic: boolean | undefined;
let acquisitionCampaign: typeof acquisitionCampaigns[number] | undefined;

export function googleAnalyticsAvailable() {
  return enabled && measurementAllowed() && !!publicMarketingPath(window.location.pathname)
    && !marketingTestSession();
}

export function crossesGoogleAnalyticsBoundary(target: URL): boolean {
  return enabled && window.location.hostname === "randallautomationworks.com"
    && target.origin === window.location.origin
    && !!publicMarketingPath(window.location.pathname) !== !!publicMarketingPath(target.pathname);
}

export function googleAnalyticsPreference(): Preference {
  if (temporaryPreference) return temporaryPreference;
  try {
    const value = localStorage.getItem(preferenceKey);
    if (value === "allowed" || value === "declined") return value;
  } catch { /* Keep the default when browser storage is unavailable. */ }
  return "unselected";
}

export function subscribeToGoogleAnalyticsPreference(onChange: () => void) {
  function onStorage(event: StorageEvent) {
    if (event.key !== preferenceKey && event.key !== null) return;
    // Re-check even if the page does not currently show the preference control.
    if (googleAnalyticsPreference() !== "allowed") stopGoogleAnalytics();
    onChange();
  }
  window.addEventListener("storage", onStorage);
  window.addEventListener(preferenceEvent, onChange);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(preferenceEvent, onChange);
  };
}

export function chooseGoogleAnalytics(preference: "allowed" | "declined") {
  temporaryPreference = undefined;
  try {
    localStorage.setItem(preferenceKey, preference);
  } catch {
    temporaryPreference = preference;
  }
  if (preference === "declined") {
    stopGoogleAnalytics();
    try {
      for (const cookie of document.cookie.split(";")) {
        const name = cookie.split("=", 1)[0].trim();
        if (!/^_ga(?:_[A-Z0-9]+)?$/i.test(name)) continue;
        document.cookie = `${name}=; Max-Age=0; Path=/`;
        document.cookie = `${name}=; Max-Age=0; Path=/; Domain=${window.location.hostname}`;
      }
    } catch { /* A blocked cookie store does not prevent revocation. */ }
  }
  window.dispatchEvent(new Event(preferenceEvent));
}

function googleCommand(command: string, key: string, value: unknown): void;
function googleCommand() {
  // Google queues gtag commands as Arguments objects alongside GTM event objects.
  // eslint-disable-next-line prefer-rest-params
  googleWindow().dataLayer?.push(arguments);
}

function initialReferrer() {
  try {
    const { origin } = new URL(document.referrer);
    if (referralOrigins.includes(origin)) return `${origin}/`;
  } catch { /* A direct visit has no referrer. */ }
  return "";
}

export function updateGoogleAnalytics() {
  const path = publicMarketingPath(window.location.pathname);
  documentIsPublic ??= !!path;
  if (!path || !googleAnalyticsAvailable() || googleAnalyticsPreference() !== "allowed") {
    stopGoogleAnalytics();
    if (!path && started) window.location.reload();
    return;
  }
  const target = googleWindow();
  if (!documentIsPublic || target[disableKey]) {
    // Restart from a clean document after revocation or crossing a private route.
    window.location.reload();
    return;
  }
  if (path === lastPage) return;
  const firstPage = !started;
  pageReferrer = lastPage ? `${window.location.origin}${lastPage}` : initialReferrer();
  if (firstPage) {
    started = true;
    // Keep the former destination disabled even if a cached container still references it.
    target[legacyDisableKey] = true;
    target.dataLayer ??= [];
    // The container's Consent Initialization template reads this before any tag fires.
    target.dataLayer.push({ raw_analytics_allowed: true });
    googleCommand("set", "allow_google_signals", false);
    googleCommand("set", "allow_ad_personalization_signals", false);
    const campaignName = marketingContext()?.acquisitionCampaign;
    acquisitionCampaign = acquisitionCampaigns.find(campaign => campaign.name === campaignName);
    if (acquisitionCampaign) {
      googleCommand("set", "campaign_source", acquisitionCampaign.source);
      googleCommand("set", "campaign_medium", acquisitionCampaign.medium);
      googleCommand("set", "campaign_name", acquisitionCampaign.name);
    }
  }
  googleCommand("set", "page_location", `${window.location.origin}${path}`);
  googleCommand("set", "page_referrer", pageReferrer);
  if (firstPage) {
    target.dataLayer?.push({ "gtm.start": Date.now(), event: "gtm.js" });
    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtm.js?id=${containerId}`;
    script.referrerPolicy = "no-referrer";
    document.head.appendChild(script);
  }
  lastPage = path;
  recordGoogleEvent("page_view");
  if (publicServices.some(service => service.href === path)) recordGoogleEvent("service_page_view");
}

function stopGoogleAnalytics() {
  if (started) googleWindow()[disableKey] = true;
}

export function recordGoogleEvent(event: GoogleEvent, selectedService?: unknown) {
  try {
    if (!started || !googleAnalyticsAvailable() || googleAnalyticsPreference() !== "allowed") return;
    const target = googleWindow();
    const page = publicMarketingPath(window.location.pathname);
    if (!page || page !== lastPage || target[disableKey]) return;
    target.dataLayer?.push({
      event: "raw_analytics",
      raw_event_name: event,
      raw_page_location: `${window.location.origin}${page}`,
      raw_page_referrer: pageReferrer,
      raw_traffic_channel: acquisitionCampaign?.channel ?? marketingContext()?.channel ?? "direct",
      raw_service_link: marketingCampaign(window.location.search),
      raw_service: (event === "generate_lead"
        ? contactServiceOptions.find(option => option.value === selectedService)?.value
        : publicServices.find(service => service.href === page)?.contact) ?? "none",
    });
  } catch { /* Measurement must never block an inquiry or navigation. */ }
}
