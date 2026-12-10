/** Cloudflare Worker entry point for the vinext-starter template. */
import { handleImageOptimization, DEFAULT_DEVICE_SIZES, DEFAULT_IMAGE_SIZES } from "vinext/server/image-optimization";
import handler from "vinext/server/app-router-entry";
import { handleContactInquiry } from "../lib/contact-inquiry";
import { affiliateApplicationPath } from "../lib/affiliate-program";
import { handleAffiliateApplication } from "../lib/affiliate-application";
import { collectMarketingEvent } from "../lib/marketing-collector";
import { publicMarketingPath } from "../lib/marketing-events";
import { canonicalRedirect } from "../lib/canonical-redirect";
import { legacyProductRedirect } from "../lib/legacy-product-redirect";
import { studioGateway } from "../lib/dmph-gateway.mjs";
import { publicDemoVideo } from "../lib/public-demo-video.mjs";
import { ownerAnalytics } from "../lib/owner-analytics";
import { analyticsPeriod } from "../lib/owner-analytics-data";
import { privateResponse } from "../lib/portal-auth";
import { deliverPortalMail, type PortalMailEnv } from "../lib/portal-mail";
import { handlePortal, portalConfig, portalOwnerSetup, publicPortalEnabled, type PortalEnv } from "../lib/portal";
import { durableWebsiteIntake } from "../lib/portal-public-intake";

interface Env extends PortalEnv, PortalMailEnv {
  DMPH_STUDIO_ORIGIN?: string;
  DMPH_GATEWAY_TOKEN?: string;
  ASSETS: Fetcher;
  DB: D1Database;
  IMAGES: {
    input(stream: ReadableStream): {
      transform(options: Record<string, unknown>): {
        output(options: { format: string; quality: number }): Promise<{ response(): Response }>;
      };
    };
  };
}

interface ExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

// Keep Google Analytics and Cloudflare Web Analytics reachable without
// allowing advertising beacons from the Google tag.
const publicMeasurementPolicy = [
  "connect-src 'self' https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com https://cloudflareinsights.com",
  "img-src 'self' data: blob: https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com",
].join("; ");

// Image security config. SVG sources with .svg extension auto-skip the
// optimization endpoint on the client side (served directly, no proxy).
// To route SVGs through the optimizer (with security headers), set
// dangerouslyAllowSVG: true in next.config.js and uncomment below:
// const imageConfig: ImageConfig = { dangerouslyAllowSVG: true };

const worker = {
  async scheduled(_event: unknown, env: Env) {
    await deliverPortalMail(env);
  },
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const redirect = canonicalRedirect(request);
    if (redirect) return redirect;

    const legacy = legacyProductRedirect(request);
    if (legacy) return legacy;

    const url = new URL(request.url);
    if (url.pathname === "/owner/analytics" || url.pathname === "/owner/analytics/") {
      const hasPortalOwner = Boolean(portalConfig(env, url)?.ownerSubject);
      if (hasPortalOwner && env.GA4_PORTAL_WIF_PROVIDER && env.GA4_PORTAL_WIF_PRIVATE_KEY) {
        if (request.method !== "GET" && request.method !== "HEAD") {
          return privateResponse(null, 405, { Allow: "GET, HEAD" });
        }
        if (url.searchParams.get("portal_setup") === "1") {
          return privateResponse(request.method === "HEAD" ? null : "Not found", 404);
        }
        return privateResponse(null, 302, { Location: "/portal/analytics?days=" + analyticsPeriod(url).days });
      }
      if (url.searchParams.get("portal_setup") === "1") return portalOwnerSetup(request, env);
      return ownerAnalytics(request, env, hasPortalOwner && Boolean(env.GA4_REPORTING_WIF_PROVIDER));
    }
    const portal = await handlePortal(request, env);
    if (portal) {
      if (portal.status === 303 && request.method === "POST" &&
        ["/portal/action/apply", "/portal/action/participation", "/portal/action/question", "/portal/action/reply"].includes(url.pathname)) {
        ctx.waitUntil(deliverPortalMail(env));
      }
      return portal;
    }
    const portalPublic = publicPortalEnabled(env, url);
    if (url.pathname === "/api/affiliate-portal/status") {
      if (request.method !== "GET") return new Response(null, { status: 405, headers: { Allow: "GET" } });
      return Response.json({ enabled: portalPublic }, { headers: { "Cache-Control": "no-store" } });
    }
    if (url.pathname === "/api/contact") {
      return handleContactInquiry(request, portalPublic && env.RAW_AFFILIATE_PORTAL ? durableWebsiteIntake(env.RAW_AFFILIATE_PORTAL) : undefined);
    }
    if (url.pathname === affiliateApplicationPath) {
      if (portalPublic && request.method === "POST") {
        return Response.json({
          error: "Applications now use Google sign-in. Reload the Affiliate Program page and choose Apply to join.",
        }, { status: 409, headers: { "Cache-Control": "no-store" } });
      }
      return handleAffiliateApplication(request);
    }
    if (url.pathname === "/api/marketing-events") return collectMarketingEvent(request, env.MARKETING_METRICS);

    const studio = await studioGateway(request, env);
    if (studio) return studio;
    const video = await publicDemoVideo(request);
    if (video) return video;

    if (url.pathname === "/_vinext/image") {
      const allowedWidths = [...DEFAULT_DEVICE_SIZES, ...DEFAULT_IMAGE_SIZES];
      return handleImageOptimization(request, {
        fetchAsset: (path) => env.ASSETS.fetch(new Request(new URL(path, request.url))),
        transformImage: async (body, { width, format, quality }) => {
          const result = await env.IMAGES.input(body).transform(width > 0 ? { width } : {}).output({ format, quality });
          return result.response();
        },
      }, allowedWidths);
    }

    const response = await handler.fetch(request, env, ctx);
    const publicPath = publicMarketingPath(url.pathname);
    if (!publicPath || !response.headers.get("Content-Type")?.startsWith("text/html")) {
      return response;
    }
    const headers = new Headers(response.headers);
    const policy = publicPath === "/demos"
      ? publicMeasurementPolicy + "; frame-src https://www.youtube-nocookie.com"
      : publicMeasurementPolicy;
    headers.append("Content-Security-Policy", policy);
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  },
};

export default worker;
