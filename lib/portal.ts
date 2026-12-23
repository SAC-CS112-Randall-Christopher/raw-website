import { affiliateProgramPath } from "./affiliate-program";
import { hasOwnerAnalyticsAccess, loadOwnerAnalyticsPair, type OwnerAnalyticsEnv } from "./owner-analytics";
import { analyticsPeriod } from "./owner-analytics-data";
import { ownerAnalyticsReport } from "./owner-analytics-page";
import { loadOwnerGa4, loadPortalGa4 } from "./owner-ga4";
import { beginLogin, canShowReceipt, clearReceipt, endSession, finishLogin, googleCallback, portalActor, portalPath,
  portalRedirect, portalRoot, privateResponse, receiptRedirect, sameOriginPost, type Actor, type PortalConfig } from "./portal-auth";
import { addQuestion, applyForAffiliate, correctCredit, idPattern, PortalProblem, recordEffort, recordPayment, recordPayout,
  reconcileInquiryDelivery, resolvePayment, reviewAffiliate, reviewIntake, setAffiliateAccess, submitReferral, updateDueDate } from "./portal-store";
import { affiliateView, commissionsView, h, layout, measurementView, overview, questionsView, referralView,
  partnerFaqView, referralConversionView, resourcesView, signInPage } from "./portal-views";
import { readSubmissionText } from "./website-submission";
import { partnerResources } from "./portal-resources";
import { affiliateTaxView, ownerTaxView } from "./portal-tax-views";
import { downloadTaxDocument, resumeTaxSetup, reviewTaxSetup, submitTaxSetup, taxAffiliateId, taxSetupPath, type PortalTaxFiles } from "./portal-tax";

export type PortalEnv = OwnerAnalyticsEnv & {
  RAW_AFFILIATE_PORTAL?: D1Database;
  RAW_PORTAL_ORIGIN?: string;
  RAW_PORTAL_GOOGLE_CLIENT_ID?: string;
  RAW_PORTAL_GOOGLE_CLIENT_SECRET?: string;
  RAW_PORTAL_OWNER_SUBJECT?: string;
  RAW_PORTAL_CRM_ORIGIN?: string;
  RAW_PORTAL_PUBLIC?: string;
  RAW_PORTAL_TEST_EMAIL?: string;
  RAW_PORTAL_TAX_ENABLED?: string;
  RAW_PORTAL_TAX_PILOT_ID?: string;
  RAW_PORTAL_TAX_FILES?: PortalTaxFiles;
  GA4_PORTAL_WIF_PROVIDER?: string;
  GA4_PORTAL_WIF_PRIVATE_KEY?: string;
};
const production = "https://randallautomationworks.com";
const cfOrigin = "https://app.connectedfrontiers.com";

type TaxAccess = { files: PortalTaxFiles; pilotId?: string };

function taxAccess(env: PortalEnv): TaxAccess | undefined {
  const files = env.RAW_PORTAL_TAX_FILES;
  if (!files) return;
  if (env.RAW_PORTAL_TAX_ENABLED === "true") return { files };
  const pilotId = env.RAW_PORTAL_TAX_PILOT_ID?.trim().toLowerCase();
  if (env.RAW_PORTAL_TAX_ENABLED === "pilot" && pilotId && idPattern.test(pilotId)) return { files, pilotId };
}

function permitsTax(access: TaxAccess | undefined, actor: Actor, recordId?: string | null) {
  if (!access) return false;
  if (actor.role === "owner") return !access.pilotId || !recordId || recordId === access.pilotId;
  const affiliateId = taxAffiliateId(actor);
  return Boolean(affiliateId && (!access.pilotId || affiliateId === access.pilotId));
}

function httpsOrigin(raw?: string) {
  if (!raw) return null;
  try {
    const url = new URL(raw);
    return url.protocol === "https:" && url.origin === raw ? url.origin : null;
  } catch {
    return null;
  }
}

export function portalConfig(env: PortalEnv, url: URL): PortalConfig | null {
  const origin = httpsOrigin(env.RAW_PORTAL_ORIGIN);
  const clientId = env.RAW_PORTAL_GOOGLE_CLIENT_ID;
  const clientSecret = env.RAW_PORTAL_GOOGLE_CLIENT_SECRET;
  const ownerEmail = env.ANALYTICS_OWNER_EMAIL?.trim().toLowerCase();
  if (!origin || url.origin !== origin || !env.RAW_AFFILIATE_PORTAL || !clientId
    || !clientSecret || !ownerEmail) return null;
  const ownerSubject = env.RAW_PORTAL_OWNER_SUBJECT?.trim() || undefined;
  const testEmail = env.RAW_PORTAL_TEST_EMAIL?.trim().toLowerCase() || undefined;
  const publicEnabled = origin === production && env.RAW_PORTAL_PUBLIC === "true" && Boolean(ownerSubject);
  return { origin, clientId, clientSecret, ownerEmail, ownerSubject, publicEnabled, testEmail };
}

export function publicPortalEnabled(env: PortalEnv, url: URL) {
  return portalConfig(env, url)?.publicEnabled === true;
}

export async function portalOwnerSetup(request: Request, env: PortalEnv) {
  const url = new URL(request.url);
  const config = portalConfig(env, url);
  if (request.method !== "GET" || url.origin !== production || !config || config.ownerSubject ||
    !await hasOwnerAnalyticsAccess(request, env)) return privateResponse("Not found", 404);
  const actor = await portalActor(request, env.RAW_AFFILIATE_PORTAL!, config);
  if (actor?.role !== "owner-setup") return privateResponse("Not found", 404);
  return privateResponse(layout("Link the RAW owner account",
    `<section class="panel"><p>Your Google identity and existing owner access were both verified. In the Worker’s protected environment,
    set <code>RAW_PORTAL_OWNER_SUBJECT</code> to the verified value below. Open the portal again to confirm Analytics and the owner workspace.</p>
    <label>Verified Google subject<input readonly value="${h(actor.identity.subject)}"></label>
    <p><a href="/portal">Return to the portal</a></p></section>`, actor));
}

const receipts: Record<string, string> = {
  applied: "Application saved.", participation: "Participation decision saved.",
  referred: "Introduction saved. Chris can now review it.", reviewed: "Referral review saved.",
  corrected: "Credit reopened for review. The previous decision is in the history.",
  question: "Question saved in the portal.", reply: "Reply saved in the portal.",
  payment: "Payment evidence saved.", payout: "Completed payout recorded.",
  resolved: "Exception resolution saved.", effort: "Campaign activity saved.",
  access: "Affiliate sign-in access updated.", delivery: "Delivery check recorded.", due: "Agreed payout date saved.",
  "tax-uploaded": "W-9 and payee details saved.", "tax-reviewed": "Tax setup review saved."
};

function spaces(actor: Actor, tab: string) {
  if (actor.role === "owner") return true;
  if (tab === "tax") return Boolean(taxAffiliateId(actor));
  if (tab === "faq") return actor.role === "affiliate" && actor.affiliate.status === "approved";
  if (actor.role === "affiliate" && actor.affiliate.status !== "pending") {
    return ["overview", "referrals", "commissions", "questions", "resources"].includes(tab);
  }
  return tab === "overview" || tab === "resources";
}

const title: Record<string, string> = {
  overview: "Overview", analytics: "Analytics", affiliates: "Affiliates", referrals: "Inquiries and referrals",
  commissions: "Commissions", questions: "Questions", resources: "Partner resources", faq: "Partner FAQ", measurement: "Campaign results", tax: "Tax setup",
};

function viewTitle(tab: string, actor: Actor) {
  if (actor.role !== "owner") {
    if (tab === "referrals") return "My referrals";
    if (tab === "commissions") return "Earnings";
    if (tab === "questions") return "Ask Chris";
  }
  return title[tab];
}

function baseFor(action: string) {
  if (action === "apply") return portalRoot;
  if (action === "tax-upload" || action === "tax-review" || action === "tax-resume") return taxSetupPath;
  if (action === "participation" || action === "affiliate-access") return "/portal/affiliates";
  if (action === "question" || action === "reply") return "/portal/questions";
  if (action === "effort") return "/portal/measurement";
  if (action === "payout") return "/portal/commissions";
  return "/portal/referrals";
}

async function mutate(db: D1Database, actor: Actor, action: string, form: URLSearchParams) {
  const ref = form.get("id");
  const id = ref && idPattern.test(ref) ? ref.toLowerCase() : "";
  switch (action) {
    case "apply":
      await applyForAffiliate(db, actor, form);
      return "/portal?notice=applied";
    case "participation":
      await reviewAffiliate(db, actor, form);
      return "/portal/affiliates/" + id + "?notice=participation";
    case "affiliate-access":
      await setAffiliateAccess(db, actor, form);
      return "/portal/affiliates/" + id + "?notice=access";
    case "reconcile-delivery":
      await reconcileInquiryDelivery(db, actor, form);
      return "/portal/referrals/" + id + "?notice=delivery";
    case "refer":
    case "offline-referral":
      return "/portal/referrals/" + await submitReferral(db, actor, form, action === "offline-referral") + "?notice=referred";
    case "review-referral":
      await reviewIntake(db, actor, form);
      return "/portal/referrals/" + id + "?notice=reviewed";
    case "correct-credit":
      await correctCredit(db, actor, form);
      return "/portal/referrals/" + id + "?notice=corrected";
    case "question":
    case "reply":
      return "/portal/questions/" + await addQuestion(db, actor, form, action === "question") + "?notice=" + action;
    case "payment":
      await recordPayment(db, actor, form);
      return "/portal/referrals/" + id + "?notice=payment";
    case "due-date":
    case "resolve-payment": {
      const referral = form.get("referral") ?? "";
      if (!idPattern.test(referral)) throw new PortalProblem(400, "Return to the referral to resolve this payment review.");
      if (action === "due-date") await updateDueDate(db, actor, form);
      else await resolvePayment(db, actor, form);
      return "/portal/referrals/" + referral + "?notice=" + (action === "due-date" ? "due" : "resolved");
    }
    case "tax-review":
      await reviewTaxSetup(db, actor, form);
      return taxSetupPath + "/" + id + "?notice=tax-reviewed";
    case "payout":
      await recordPayout(db, actor, form);
      return "/portal/commissions?notice=payout";
    case "effort":
      await recordEffort(db, actor, form);
      return "/portal/measurement?notice=effort";
    default:
      throw new PortalProblem(404, "This action is unavailable.");
  }
}

function denied(actor: Actor | null = null) {
  return privateResponse(layout("Page unavailable", "<p>Open Overview to see the options for your account.</p><p><a href=\"/portal\">Open the portal</a></p>", actor), 404);
}

async function post(request: Request, url: URL, db: D1Database, config: PortalConfig, tax?: TaxAccess) {
  if (!sameOriginPost(request, config.origin)) return privateResponse("Open the form directly in the RAW portal.", 403);
  if (url.pathname === "/portal/auth/google") return beginLogin(request, db, config);
  if (url.pathname === "/portal/auth/signout") return endSession(request, db);
  const action = /^\/portal\/action\/([a-z-]{1,30})$/.exec(url.pathname)?.[1];
  if (!action) return denied();
  const taxAction = action.startsWith("tax-");
  if (taxAction && !tax) return denied();
  const actor = await portalActor(request, db, config);
  if (!actor) return privateResponse(signInPage(true, baseFor(action), true), 401);
  if (taxAction && !permitsTax(tax, actor)) return denied(actor);
  if (action === "tax-review" && actor.role !== "owner") return denied(actor);
  if (action === "tax-resume" && !taxAffiliateId(actor)) return denied(actor);
  if (action === "tax-upload" && tax) {
    if (!taxAffiliateId(actor)) return denied(actor);
    try {
      await submitTaxSetup(db, tax.files, actor, request);
      return receiptRedirect(taxSetupPath + "?notice=tax-uploaded");
    } catch (error) {
      const problem = error instanceof PortalProblem ? error : null;
      return privateResponse(layout("Check your tax setup", `<p>${h(problem?.message ??
        "The portal could not confirm this upload. Open Tax setup to check what was saved.")}</p>
        <p><a href="${taxSetupPath}">Return to Tax setup</a></p>`, actor, "tax", "", true), problem?.status ?? 503);
    }
  }
  if (!/^application\/x-www-form-urlencoded(?:\s*;|$)/i.test(request.headers.get("Content-Type") ?? "")) {
    return privateResponse("Use the form in the RAW portal.", 415);
  }
  const text = await readSubmissionText(request);
  if (text === null) return privateResponse("The form could not be read. Check the field lengths and try again.", 400);
  const fields = new URLSearchParams(text);
  if (action === "tax-review") {
    const affiliateId = fields.get("id")?.toLowerCase();
    if (!affiliateId || !permitsTax(tax, actor, affiliateId)) return denied(actor);
  }
  try {
    if (action === "tax-resume" && tax) {
      await resumeTaxSetup(db, tax.files, actor, fields);
      return receiptRedirect(taxSetupPath + "?notice=tax-uploaded");
    }
    return receiptRedirect(await mutate(db, actor, action, fields));
  } catch (error) {
    if (error instanceof PortalProblem && error.status === 404) return denied(actor);
    const target = fields.get("id");
    const base = baseFor(action);
    const back = target && idPattern.test(target) && !["apply", "payout", "effort", "resolve-payment", "due-date", "tax-resume"].includes(action) ? base + "/" + target : base;
    const problem = error instanceof PortalProblem ? error : null;
    if (action === "participation" && actor.role === "owner" && target && idPattern.test(target)
      && problem && (problem.status === 400 || problem.status === 409)) {
      const taxVisible = permitsTax(tax, actor, target.toLowerCase());
      const body = await affiliateView(db, url, target.toLowerCase(), taxVisible, {
        approval: fields.get("status") === "approved", written: fields.get("written") === "yes",
        note: (fields.get("note") ?? "").slice(0, 800), message: problem.message,
      });
      if (body) return privateResponse(layout("Affiliates", body, actor, "affiliates", "", taxVisible), problem.status);
    }
    // Reuse the exact submitted values and request identity if the outcome is uncertain.
    const retry = !problem || problem.status === 503 ? `<form method="post" action="${h(url.pathname)}">
      ${Array.from(fields).map(([name, value]) => `<input type="hidden" name="${h(name)}" value="${h(value)}">`).join("")}
      <button>Retry the same submission</button></form>` : "";
    return privateResponse(layout("Check your submission", `<p>${h(problem?.message ?? "The portal could not confirm the save. Check the current record or retry the same submission.")}</p>
      ${retry}<p><a href="${h(back)}">Return to ${h(base === taxSetupPath ? "Tax setup" : base.split("/").at(-1) || "the portal")}</a></p>`, actor), problem?.status ?? 503);
  }
}

export async function handlePortal(request: Request, env: PortalEnv) {
  const url = new URL(request.url);
  if (!portalPath(url.pathname)) return null;
  const config = portalConfig(env, url);
  const db = env.RAW_AFFILIATE_PORTAL;
  const path = url.pathname.replace(/\/$/, "");
  const download = /^\/portal\/resources\/([a-z-]{3,42})$/.exec(path)?.[1];
  const tax = taxAccess(env);
  const taxDownload = /^\/portal\/tax\/([^/]+)\/([^/]+)\/w9$/.exec(path);
  const bits = /^\/portal(?:\/([a-z]+)(?:\/([a-fA-F0-9-]{36}))?)?$/.exec(path);
  const tab = bits?.[1] ?? "overview";
  const id = bits?.[2]?.toLowerCase() ?? null;
  if (request.method !== "GET" && request.method !== "HEAD" && request.method !== "POST") {
    return privateResponse(null, 405, { Allow: "GET, HEAD, POST" });
  }
  if (!config || !db) {
    return path === portalRoot ? privateResponse(request.method === "HEAD" ? null : signInPage(false, portalRoot), 503) : denied();
  }

  try {
    if (request.method === "POST") return await post(request, url, db, config, tax);
    if (taxDownload) {
      const [, affiliateId, uploadId] = taxDownload;
      if (!tax || !idPattern.test(affiliateId) || !idPattern.test(uploadId)) return denied();
      const owner = await portalActor(request, db, config);
      if (owner?.role !== "owner" || !permitsTax(tax, owner, affiliateId.toLowerCase())) return denied(owner);
      try {
        return await downloadTaxDocument(request, db, tax.files, owner, affiliateId.toLowerCase(), uploadId.toLowerCase());
      } catch (error) {
        if (error instanceof PortalProblem && error.status === 404) return denied(owner);
        return privateResponse(request.method === "HEAD" ? null : layout("W-9 unavailable",
          `<p>The portal could not retrieve the document. <a href="${taxSetupPath}/${h(affiliateId)}">Return to tax setup</a>.</p>`, owner, "tax"),
        503);
      }
    }
    if (url.pathname === googleCallback) return request.method === "GET" ? await finishLogin(request, db, config) : privateResponse(null, 405, { Allow: "GET" });
    if (download) {
      const principal = await portalActor(request, db, config);
      if (!(principal?.role === "owner" || (principal?.role === "affiliate" && principal.affiliate.status === "approved")) || !Object.hasOwn(partnerResources, download)) return denied(principal);
      return privateResponse(request.method === "HEAD" ? null : partnerResources[download as keyof typeof partnerResources].content, 200,
        { "Content-Type": "text/markdown; charset=utf-8", "Content-Disposition": 'attachment; filename="raw-' + download + '.md"' });
    }
    if (!bits || !Object.hasOwn(title, tab) || (tab === "tax" && !tax) ||
      (id && (!idPattern.test(id) || !["affiliates", "referrals", "questions", "tax"].includes(tab)))) return denied();
    const actor = await portalActor(request, db, config);
    if (!actor) return privateResponse(request.method === "HEAD" ? null : signInPage(true, path, url.searchParams.has("signin")), path === portalRoot ? 200 : 401);
    const taxVisible = permitsTax(tax, actor, tab === "tax" || tab === "affiliates" ? id : undefined);
    if (!spaces(actor, tab) || (tab === "tax" && !taxVisible)) return denied(actor);

    let body: string | null;
    let status = 200;
    const crm = httpsOrigin(env.RAW_PORTAL_CRM_ORIGIN) ?? cfOrigin;
    switch (tab) {
      case "analytics": {
        if (actor.role !== "owner") return denied(actor);
        if (request.method === "HEAD") return privateResponse(null, 200);
        const period = analyticsPeriod(url);
        const safeGoogleReport = async () => {
          if (url.origin === production) {
            if (env.GA4_PORTAL_WIF_PROVIDER && env.GA4_PORTAL_WIF_PRIVATE_KEY) {
              return loadPortalGa4(env.GA4_PORTAL_WIF_PROVIDER, env.GA4_PORTAL_WIF_PRIVATE_KEY, period.days);
            }
            if (await hasOwnerAnalyticsAccess(request, env)) {
              return loadOwnerGa4(env.GA4_REPORTING_WIF_PROVIDER, request.headers.get("Cf-Access-Jwt-Assertion"), period.days);
            }
          }
          return { configured: false, live: null, history: null };
        };
        const [{ raw, cf }, ga4] = await Promise.all([
          loadOwnerAnalyticsPair(url, env, period),
          safeGoogleReport(),
        ]);
        let conversions: string | null = null;
        try {
          conversions = await referralConversionView(db, period.days);
        } catch {
          // Aggregate website data remains readable if the operational store is unavailable.
        }
        body = ownerAnalyticsReport(period, raw, cf, ga4) + (conversions ??
          '<section class="panel"><h2>Inquiry outcomes</h2><p>Referral reporting is temporarily unavailable.</p></section>');
        if (!raw && !cf && !ga4.live && !ga4.history && conversions === null) status = 503;
        break;
      }
      case "affiliates": body = await affiliateView(db, url, id, taxVisible); break;
      case "tax": {
        if (actor.role === "owner") {
          if (!id) return portalRedirect("/portal/affiliates");
          body = await ownerTaxView(db, id, url);
        } else {
          const affiliateId = taxAffiliateId(actor);
          if (!affiliateId || id) return denied(actor);
          body = await affiliateTaxView(db, affiliateId);
        }
        break;
      }
      case "referrals": body = await referralView(db, actor, url, id, crm); break;
      case "commissions": body = await commissionsView(db, actor, url); break;
      case "questions": body = await questionsView(db, actor, url, id); break;
      case "measurement": body = await measurementView(db, url); break;
      case "faq": body = partnerFaqView(url); break;
      case "resources": body = resourcesView(actor); break;
      default: body = await overview(db, actor, config.origin);
    }
    if (body === null) return denied(actor);
    const notice = url.searchParams.get("notice") ?? "";
    const showReceipt = Object.hasOwn(receipts, notice) && canShowReceipt(request, notice);
    const response = privateResponse(request.method === "HEAD" ? null : layout(viewTitle(tab, actor), body, actor, tab,
      showReceipt ? receipts[notice] : "", taxVisible), status);
    if (showReceipt) clearReceipt(response);
    return response;
  } catch {
    return privateResponse(request.method === "HEAD" ? null : layout("The portal is temporarily unavailable",
      `<p><a href="/portal">Try again</a> or <a href="${affiliateProgramPath}">open the affiliate program</a>.</p>`, null), 503);
  }
}
