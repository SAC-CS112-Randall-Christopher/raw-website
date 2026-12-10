import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";
import { analyticsPeriod, loadOwnerAnalytics, ownerSites } from "./owner-analytics-data";
import { ownerAnalyticsPage } from "./owner-analytics-page";
import { loadOwnerGa4 } from "./owner-ga4";

export type OwnerAnalyticsEnv = {
  MARKETING_METRICS?: D1Database;
  CONNECTED_FRONTIERS_METRICS?: D1Database;
  ANALYTICS_ACCESS_ISSUER?: string;
  ANALYTICS_ACCESS_AUDIENCE?: string;
  ANALYTICS_OWNER_EMAIL?: string;
  GA4_REPORTING_WIF_PROVIDER?: string;
};

const productionOrigin = "https://randallautomationworks.com";
const privateHeaders = {
  "Cache-Control": "private, no-store, no-transform",
  "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "X-Frame-Options": "DENY",
};

let remoteKeys: { issuer: string; key: JWTVerifyGetKey } | undefined;
function signingKey(issuer: string): JWTVerifyGetKey {
  if (remoteKeys?.issuer !== issuer) {
    remoteKeys = { issuer, key: createRemoteJWKSet(new URL(issuer + "/cdn-cgi/access/certs"), { timeoutDuration: 3000 }) };
  }
  return remoteKeys.key;
}

export async function hasOwnerAnalyticsAccess(request: Request, env: OwnerAnalyticsEnv): Promise<boolean> {
  const token = request.headers.get("Cf-Access-Jwt-Assertion");
  const issuer = env.ANALYTICS_ACCESS_ISSUER;
  const audience = env.ANALYTICS_ACCESS_AUDIENCE;
  const email = env.ANALYTICS_OWNER_EMAIL?.toLowerCase();
  if (!token || !email || !issuer || !/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer) || !audience) return false;
  try {
    const { payload } = await jwtVerify(token, signingKey(issuer), {
      algorithms: ["RS256"], issuer, audience, requiredClaims: ["exp", "iat", "sub"],
    });
    return payload.type === "app" && typeof payload.sub === "string" && payload.sub.length > 0
      && typeof payload.email === "string" && payload.email.toLowerCase() === email;
  } catch {
    return false;
  }
}

export async function ownerAnalytics(
  request: Request,
  env: OwnerAnalyticsEnv,
  moveToPortal = false,
): Promise<Response> {
  const url = new URL(request.url);
  const reply = (body: string | null, status: number, headers: Record<string, string> = {}) =>
    new Response(request.method === "HEAD" ? null : body, { status, headers: { ...privateHeaders, ...headers } });

  if (url.origin !== productionOrigin || !await hasOwnerAnalyticsAccess(request, env)) return reply("Not found", 404);
  if (request.method !== "GET" && request.method !== "HEAD") return reply("Method not allowed", 405, { Allow: "GET, HEAD" });
  if (moveToPortal) return reply(null, 302, { Location: "/portal/analytics?days=" + analyticsPeriod(url).days });
  const html = { "Content-Type": "text/html; charset=utf-8" };
  if (request.method === "HEAD") return reply(null, 200, html);
  const period = analyticsPeriod(url);
  const [{ raw, cf }, ga4] = await Promise.all([
    loadOwnerAnalyticsPair(url, env, period),
    loadOwnerGa4(env.GA4_REPORTING_WIF_PROVIDER, request.headers.get("Cf-Access-Jwt-Assertion"), period.days),
  ]);
  return reply(ownerAnalyticsPage(period, raw, cf, ga4), raw || cf || ga4.live || ga4.history ? 200 : 503, html);
}

export async function loadOwnerAnalyticsPair(url: URL, env: OwnerAnalyticsEnv, period = analyticsPeriod(url)) {
  const [raw, cf] = await Promise.allSettled([
    env.MARKETING_METRICS ? loadOwnerAnalytics(env.MARKETING_METRICS, ownerSites.raw, period) : null,
    env.CONNECTED_FRONTIERS_METRICS ? loadOwnerAnalytics(env.CONNECTED_FRONTIERS_METRICS, ownerSites.cf, period) : null,
  ]);
  return { period, raw: raw.status === "fulfilled" ? raw.value : null, cf: cf.status === "fulfilled" ? cf.value : null };
}
