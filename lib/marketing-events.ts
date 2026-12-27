import { publicServices } from "./discovery";

import { offers, packageHref } from "./service-catalog";

// Only these public pages and fixed categories may enter marketing measurement.
export const marketingPaths = [
  "/", "/personal-family", "/service-area", "/build-your-plan", ...offers.map(packageHref), "/pricing", "/services", "/it-services", "/ai-services", "/cloud-backups", "/business-software", "/website-design", "/cybersecurity",
  "/small-businesses", "/utilities-and-special-districts", "/microsoft-365-google-workspace",
  "/gis-and-field-operations", "/gis-modernization", "/responsible-ai-and-security",
  "/local-ai-deployments", "/hosted-ai-deployments", "/workflow-automation-examples",
  "/how-engagements-work", "/about", "/partners", "/demos", "/affiliate-program", "/contact", "/frequently-asked-questions",
  "/privacy", "/privacy/california", "/privacy/eu", "/terms", "/insights", "/insights/small-business-it-support-plans", "/insights/backup-recovery-checks", "/insights/business-email-domain-handoff-checklist", "/insights/microsoft-365-employee-offboarding-checklist", "/insights/external-file-sharing-checklist", "/insights/business-guest-wifi-checklist", "/insights/offline-field-inspection-sync-checklist", "/insights/quote-to-job-handoff-checklist", "/insights/ai-assistant-action-approval", "/insights/ai-assistant-pilot-acceptance-tests",
  "/insights/ai-integration-readiness-checklist", "/insights/local-vs-hosted-ai-assistants",
  "/insights/prepare-sops-for-ai-assistant", "/insights/route-first-reason-when-needed",
  "/insights/ai-automation-consultant-small-business", "/insights/workflow-automation-audit-small-business",
  "/insights/ai-automation-for-small-business", "/insights/first-ai-automation-project",
] as const;

export const marketingEvents = ["page_view", "inquiry_success", "booking_click", "connected_frontiers_click", "contact_click", "phone_click", "email_click", "demo_play"] as const;
export const marketingDevices = ["unknown", "mobile", "desktop"] as const;
const additionalServiceLinks = [
  { contact: "gis", href: "/gis-and-field-operations" },
  { contact: "automation", href: "/workflow-automation-examples" },
] as const;
const serviceLinks = [...publicServices, ...additionalServiceLinks];

export function publicMarketingService(path: unknown): string | null {
  return serviceLinks.find(service => service.href === path)?.href ?? null;
}

export function contactLinkService(search: string): string | null {
  return contactMarketingService(new URLSearchParams(search).get("service"));
}

export function contactMarketingService(code: unknown): string | null {
  return serviceLinks.find(service => service.contact === code)?.href ?? null;
}
export const contactLinkSources = ["google", "linkedin", "group", "alignable", "nextdoor", "local", "clutch", "other"] as const;
export const aiReferralOrigins = [
  "https://chatgpt.com", "https://chat.openai.com", "https://claude.ai",
  "https://perplexity.ai", "https://www.perplexity.ai", "https://gemini.google.com",
  "https://copilot.microsoft.com", "https://grok.com",
];
export const marketingChannels = ["google", "bing", "other_search", "ai_assistant", "connected_frontiers", "social", "referral", "direct"] as const;
export const acquisitionCampaigns = [
  { source: "google", medium: "organic", name: "business-profile", channel: "google", intakeChannel: "google_profile" },
  { source: "business-card", medium: "qr", name: "raw-business-card", channel: "direct", intakeChannel: "business_card" },
  { source: "partner", medium: "referral", name: "raw-partner-referral", channel: "referral", intakeChannel: "partner_link" },
] as const;
const internalCampaigns = ["none", "gis-field", "small-business", "small-business-guide", "website-design"] as const;
export const marketingCampaigns = [...internalCampaigns, ...acquisitionCampaigns.map(campaign => campaign.name)] as const;
export type MarketingEvent = typeof marketingEvents[number];
export type MarketingContext = {
  landing: string; channel: typeof marketingChannels[number]; test: boolean; service: string;
  acquisitionCampaign: typeof acquisitionCampaigns[number]["name"] | null;
};

export function marketingAcquisition(query: URLSearchParams) {
  return acquisitionCampaigns.find(campaign => campaign.source === query.get("utm_source")
    && campaign.medium === query.get("utm_medium") && campaign.name === query.get("utm_campaign"));
}

export function publicMarketingPath(path: string): string | null {
  const clean = path === "/" ? path : path.replace(/\/+$/, "");
  return (marketingPaths as readonly string[]).includes(clean) ? clean : null;
}

export function marketingChannel(referrer: string): MarketingContext["channel"] {
  try {
    const { origin, hostname: host } = new URL(referrer);
    if (aiReferralOrigins.includes(origin)) return "ai_assistant";
    if (/^(www\.)?google\.(com|ca|co\.uk)$/.test(host)) return "google";
    if (/^(www\.)?bing\.com$/.test(host)) return "bing";
    if (/(^|\.)(duckduckgo\.com|search\.yahoo\.com|search\.brave\.com)$/.test(host)) return "other_search";
    if (/(^|\.)connectedfrontiers\.com$/.test(host)) return "connected_frontiers";
    if (/(^|\.)(linkedin\.com|facebook\.com|instagram\.com|t\.co|x\.com)$/.test(host)) return "social";
    if (host === "randallautomationworks.com" || host === "www.randallautomationworks.com") return "direct";
    return "referral";
  } catch { return "direct"; }
}

export function marketingCampaign(search: string): typeof internalCampaigns[number] {
  const value = new URLSearchParams(search).get("from");
  return internalCampaigns.find(item => item === value) ?? "none";
}
