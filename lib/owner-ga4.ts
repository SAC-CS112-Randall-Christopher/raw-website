import { importPKCS8, SignJWT } from "jose";
import { contactServiceLabel, contactServiceOptions } from "./contact-services";
import { publicMarketingPath } from "./marketing-events";

const stsUrl = "https://sts.googleapis.com/v1/token";
const serviceAccount = "raw-ga4-reader@raw-affiliate-portal.iam.gserviceaccount.com";
const impersonationUrl = `https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/${serviceAccount}:generateAccessToken`;
const dataApi = "https://analyticsdata.googleapis.com/v1beta/properties/567636124";
const readScope = "https://www.googleapis.com/auth/analytics.readonly";
const streamId = "16491927591";

export const ga4ContactEvents = {
  generate_lead: "Form success events",
  phone_click: "Phone clicks",
  email_click: "Email clicks",
  booking_click: "Booking-link clicks",
} as const;

type ContactEvent = keyof typeof ga4ContactEvents;
type CountRow = { label: string; count: number };
type ContactCounts = Record<ContactEvent, number>;

type Report = {
  rows?: Array<{ dimensionValues?: Array<{ value?: string }>; metricValues?: Array<{ value?: string }> }>;
  metadata?: { timeZone?: string; subjectToThresholding?: boolean; dataLossFromOtherRow?: boolean };
};

export type Ga4LiveReport = {
  fetchedAt: number;
  activeUsers: number;
  views: number;
  pages: CountRow[];
  events: ContactCounts;
};

export type Ga4HistoryReport = {
  fetchedAt: number;
  timeZone?: string;
  sessions: number;
  channels: CountRow[];
  landingPages: CountRow[];
  leadLandings: CountRow[];
  leadAttribution: Array<{ service: string; source: string; campaign: string; count: number }> | null;
  events: ContactCounts;
  limited: boolean;
};

export type OwnerGa4Report = {
  configured: boolean;
  live: Ga4LiveReport | null;
  history: Ga4HistoryReport | null;
  accessIssue?: "federation" | "exchange" | "impersonation" | "property";
  accessStatus?: number;
};

type ReportingCache = {
  provider: string;
  token?: { value: string; expiresAt: number };
  live?: Ga4LiveReport;
  history: Partial<Record<7 | 28, Ga4HistoryReport>>;
};

// Store settled values only. The Worker can serve concurrent owner requests
// without sharing pending network work between request contexts.
let currentCache: ReportingCache | undefined;

type GoogleRequest = "exchange" | "impersonation" | "report";

class GoogleResponseError extends Error {
  constructor(readonly step: GoogleRequest, readonly status: number) { super("Google Analytics request failed"); }
}

async function requestJson<T>(step: GoogleRequest, url: string, init: RequestInit, signal: AbortSignal): Promise<T> {
  // The deployed Worker compatibility date predates redirect: "error".
  const response = await fetch(url, { ...init, signal, redirect: "manual" });
  if (!response.ok) throw new GoogleResponseError(step, response.status);
  return response.json() as Promise<T>;
}

async function getToken(cache: ReportingCache, ownerAssertion: string, signal: AbortSignal) {
  if (cache.token && cache.token.expiresAt > Date.now() + 60_000) return cache.token.value;
  const federation = await requestJson<{ access_token?: string }>("exchange", stsUrl, {
    method: "POST",
    body: new URLSearchParams({
      audience: cache.provider,
      grant_type: "urn:ietf:params:oauth:grant-type:token-exchange",
      requested_token_type: "urn:ietf:params:oauth:token-type:access_token",
      scope: "https://www.googleapis.com/auth/cloud-platform",
      subject_token_type: "urn:ietf:params:oauth:token-type:jwt",
      subject_token: ownerAssertion,
    }),
  }, signal);
  if (!federation.access_token) throw new Error("Missing federated token");
  const token = await requestJson<{ accessToken?: string; expireTime?: string }>("impersonation", impersonationUrl, {
    method: "POST",
    headers: { Authorization: `Bearer ${federation.access_token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ scope: [readScope], lifetime: "600s" }),
  }, signal);
  const expiresAt = Date.parse(token.expireTime ?? "");
  if (!token.accessToken || !Number.isFinite(expiresAt)) throw new Error("Missing reporting access token");
  cache.token = { value: token.accessToken, expiresAt };
  return cache.token.value;
}

const streamFilter = { filter: { fieldName: "streamId", stringFilter: { matchType: "EXACT", value: streamId } } };
const eventFilter = {
  filter: { fieldName: "eventName", inListFilter: { values: Object.keys(ga4ContactEvents), caseSensitive: true } },
};
const leadsFilter = { filter: { fieldName: "eventName", stringFilter: { matchType: "EXACT", value: "generate_lead", caseSensitive: true } } };
const byMetric = (metricName: string) => [{ metric: { metricName }, desc: true }];
const named = (name: string) => ({ name });

function reportRequest<T>(method: "runRealtimeReport" | "batchRunReports" | "runReport", body: unknown, token: string, signal: AbortSignal) {
  return requestJson<T>("report", `${dataApi}:${method}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }, signal);
}

function count(value?: string) {
  const number = Number(value);
  return Number.isSafeInteger(number) && number >= 0 ? number : 0;
}

function reportRows(report: Report): CountRow[] {
  return (report.rows ?? []).flatMap(row => {
    const label = row.dimensionValues?.[0]?.value;
    return typeof label === "string" && label.trim() ? [{
      label: label.trim().slice(0, 160),
      count: count(row.metricValues?.[0]?.value),
    }] : [];
  });
}

function contactCounts(report: Report): ContactCounts {
  const values: ContactCounts = { generate_lead: 0, phone_click: 0, email_click: 0, booking_click: 0 };
  for (const row of reportRows(report)) {
    if (Object.hasOwn(values, row.label)) values[row.label as ContactEvent] = row.count;
  }
  return values;
}

function landingRows(report: Report): CountRow[] {
  return reportRows(report).filter(row => row.label === "(not set)" || publicMarketingPath(row.label));
}

async function loadLive(token: string, signal: AbortSignal): Promise<Ga4LiveReport> {
  const realtime = (body: object) => reportRequest<Report>("runRealtimeReport", {
    dimensionFilter: streamFilter,
    ...body,
  }, token, signal);
  const [totals, pages, events] = await Promise.all([
    realtime({ metrics: ["activeUsers", "screenPageViews"].map(named) }),
    realtime({
      dimensions: [named("unifiedScreenName")],
      metrics: [named("screenPageViews")],
      orderBys: byMetric("screenPageViews"),
      limit: "5",
    }),
    realtime({
      dimensions: [named("eventName")],
      metrics: [named("eventCount")],
      dimensionFilter: { andGroup: { expressions: [streamFilter, eventFilter] } },
      limit: "4",
    }),
  ]);
  return {
    fetchedAt: Date.now(),
    activeUsers: count(totals.rows?.[0]?.metricValues?.[0]?.value),
    views: count(totals.rows?.[0]?.metricValues?.[1]?.value),
    pages: reportRows(pages),
    events: contactCounts(events),
  };
}

async function loadHistory(token: string, days: 7 | 28, signal: AbortSignal): Promise<Ga4HistoryReport> {
  const dateRanges = [{ startDate: `${days - 1}daysAgo`, endDate: "today" }];
  const request = (metric: string, dimension?: string, filter?: typeof eventFilter | typeof leadsFilter, limit = 8) => ({
    dateRanges,
    metrics: [named(metric)],
    dimensionFilter: filter ? { andGroup: { expressions: [streamFilter, filter] } } : streamFilter,
    ...(dimension ? { dimensions: [named(dimension)], orderBys: byMetric(metric), limit: String(limit) } : {}),
  });
  const [{ reports }, attribution] = await Promise.all([
    reportRequest<{ reports?: Report[] }>("batchRunReports", { requests: [
      request("sessions"),
      request("sessions", "sessionDefaultChannelGroup", undefined, 10),
      request("sessions", "landingPage"),
      request("eventCount", "landingPage", leadsFilter),
      request("eventCount", "eventName", eventFilter, 4),
    ] }, token, signal),
    // The established reports also work before the new custom dimension becomes queryable.
    reportRequest<Report>("runReport", {
      ...request("eventCount", "customEvent:service", leadsFilter, 12),
      dimensions: ["customEvent:service", "sessionSourceMedium", "sessionCampaignName"].map(named),
    }, token, signal).catch(() => null),
  ]);
  if (reports?.length !== 5) throw new Error("Incomplete Google Analytics history");
  const [totals, channels, landingPages, leads, events] = reports;
  return {
    fetchedAt: Date.now(),
    timeZone: totals.metadata?.timeZone,
    sessions: count(totals.rows?.[0]?.metricValues?.[0]?.value),
    channels: reportRows(channels),
    landingPages: landingRows(landingPages),
    leadLandings: landingRows(leads),
    leadAttribution: attribution ? (attribution.rows ?? []).map(row => {
      const [service = "", source = "", campaign = ""] = row.dimensionValues?.map(value => value.value ?? "") ?? [];
      return {
        service: contactServiceOptions.some(option => option.value === service) ? contactServiceLabel(service)
          : service === "none" ? "General inquiry" : "Unknown service",
        source: source && source !== "(not set)" ? source.slice(0, 80) : "Unknown source",
        campaign: campaign && !["(not set)", "(direct)", "(organic)", "(referral)"].includes(campaign)
          ? campaign.slice(0, 60) : "—",
        count: count(row.metricValues?.[0]?.value),
      };
    }) : null,
    events: contactCounts(events),
    limited: [...reports, ...(attribution ? [attribution] : [])]
      .some(report => report.metadata?.subjectToThresholding || report.metadata?.dataLossFromOtherRow),
  };
}

const portalIssuer = "https://randallautomationworks.com";
const portalSubject = "raw-portal-owner";
const portalAssertionKeyId = "raw-portal-ga4-v1";

// Only call this from the production route after the portal has verified the
// pinned Google subject and owner role. The assertion never reaches the browser.
export async function loadPortalGa4(provider: string, privateKey: string, days: 7 | 28): Promise<OwnerGa4Report> {
  try {
    if (!/^\/\/iam\.googleapis\.com\/projects\/\d+\/locations\/global\/workloadIdentityPools\/[a-z0-9-]+\/providers\/[a-z0-9-]+$/.test(provider)) {
      throw new Error("Invalid portal reporting provider");
    }
    const key = await importPKCS8(privateKey.trim(), "RS256");
    const assertion = await new SignJWT({})
      .setProtectedHeader({ alg: "RS256", kid: portalAssertionKeyId })
      .setIssuer(portalIssuer).setSubject(portalSubject).setAudience("https:" + provider)
      .setIssuedAt().setExpirationTime("2m").sign(key);
    return loadOwnerGa4(provider, assertion, days);
  } catch {
    return { configured: true, live: null, history: null, accessIssue: "federation" };
  }
}

export async function loadOwnerGa4(provider: string | undefined, ownerAssertion: string | null, days: 7 | 28): Promise<OwnerGa4Report> {
  if (!provider || !ownerAssertion) return { configured: false, live: null, history: null };
  if (currentCache?.provider !== provider) currentCache = { provider, history: {} };
  const cache = currentCache;
  const now = Date.now();
  const cachedLive = cache.live && now - cache.live.fetchedAt < 30_000 ? cache.live : null;
  const historical = cache.history[days];
  const cachedHistory = historical && now - historical.fetchedAt < 5 * 60_000 ? historical : null;

  if (cachedLive && cachedHistory) return { configured: true, live: cachedLive, history: cachedHistory };
  try {
    const signal = AbortSignal.timeout(5_000);
    const token = await getToken(cache, ownerAssertion, signal);
    const [live, history] = await Promise.allSettled([
      cachedLive ?? loadLive(token, signal),
      cachedHistory ?? loadHistory(token, days, signal),
    ]);
    if (live.status === "fulfilled") cache.live = live.value;
    if (history.status === "fulfilled") cache.history[days] = history.value;
    const propertyDenied = [live, history].some(result => result.status === "rejected" &&
      result.reason instanceof GoogleResponseError && result.reason.status === 403);
    return {
      configured: true,
      live: live.status === "fulfilled" ? live.value : null,
      history: history.status === "fulfilled" ? history.value : null,
      accessIssue: propertyDenied ? "property" : undefined,
    };
  } catch (error) {
    const failedRequest = error instanceof GoogleResponseError && error.step !== "report" ? error : null;
    return {
      configured: true, live: cachedLive, history: cachedHistory,
      accessIssue: failedRequest?.step === "exchange" ? "exchange" : failedRequest ? "impersonation" : "federation",
      accessStatus: failedRequest?.status,
    };
  }
}
