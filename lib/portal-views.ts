import { privacyLinks } from "./privacy-links";
import { affiliateCommissions, affiliateTermsVersion } from "./affiliate-program";
import type { Actor } from "./portal-auth";
import { partnerGraphicsArchive, partnerGraphicsCount, partnerGraphicsHref } from "./partner-graphics";
import { partnerResources } from "./portal-resources";
import { businessDay, channelValue, limit, list, offset, portalChannels, portalStages, record, type Channel, type Intake } from "./portal-store";

const count = new Intl.NumberFormat("en-US");
const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
export const money = (value: number | null | undefined) => dollars.format((value ?? 0) / 100);
export const h = (value: unknown) => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[char]!);
const creditLabels = { received: "Received", review: "Under review", accepted: "Credit accepted", declined: "Credit declined" } as const;
const termLabels = { monthly: "Monthly service payments", six: "Six months prepaid", twelve: "Twelve months prepaid" } as const;
const affiliateLabels = { pending: "Application pending", approved: "Active", suspended: "Suspended", ended: "Ended" } as const;
const deliveryLabels = { portal: "Saved in portal", sending: "Email delivery unconfirmed", delivered: "Email provider acknowledged", uncertain: "Email delivery unconfirmed", failed: "Email provider declined", reconciled: "Owner reviewed delivery" } as const;
const ownerNav = { overview: "Overview", analytics: "Analytics", affiliates: "Affiliates", referrals: "Referrals", commissions: "Commissions", questions: "Questions", measurement: "Campaign results", resources: "Resources", faq: "Partner FAQ" };
const partnerNav = { overview: "Overview", referrals: "My referrals", commissions: "Earnings", questions: "Ask Chris", resources: "Resources" };

export function layout(title: string, body: string, actor: Actor | null, tab = "overview", note = "", taxEnabled = false) {
  const tabs = actor?.role === "owner" ? ownerNav : actor?.role === "affiliate" && actor.affiliate.status !== "pending" ? partnerNav : { overview: "Overview", resources: "Resources" };
  const visibleTabs = actor?.role === "affiliate" && actor.affiliate.status === "approved" ? { ...tabs, ...(taxEnabled ? { tax: "Tax setup" } : {}), faq: "Partner FAQ" } : tabs;
  const nav = actor ? `<aside><p class="workspace-name">${actor.role === "owner" ? "Owner workspace" : "Referral partner portal"}</p><nav aria-label="Portal">
    ${Object.entries(visibleTabs).map(([id, label]) => `<a href="/portal/${id}"${id === tab ? ' aria-current="page"' : ""}>${label}</a>`).join("")}</nav></aside>` : "";
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex, nofollow, noarchive"><title>${h(title)} | RAW</title>
    <link rel="stylesheet" href="/portal-assets/portal.css"><script src="/portal-assets/portal.js" defer></script>
    </head><body${actor ? ' class="signed-in"' : ""}><a class="skip" href="#main">Skip to content</a>
    <header class="top"><a href="/" aria-label="Randall Automation Works home"><img src="/brand/raw-logo-horizontal-dark.svg" alt="Randall Automation Works"></a>
    ${actor ? `<div class="identity"><span>${h(actor.identity.email)}</span><form method="post" action="/portal/auth/signout"><button class="quiet">Sign out</button></form></div>` : '<a href="/affiliate-program">Affiliate program</a>'}</header>
    <div class="shell${actor ? " with-nav" : ""}">${nav}<main id="main" tabindex="-1"><h1>${h(title)}</h1>
    ${note ? `<p class="notice" role="status">${h(note)}</p>` : ""}${body}</main></div>
    <footer class="shell portal-privacy"><nav aria-label="Privacy">${privacyLinks.map(({ href, label }) => `<a href="${href}">${label}</a>`).join(" ")}</nav></footer></body></html>`;
}

export function input(name: string, label: string, options: { value?: string | null; max?: number; type?: string; required?: boolean; placeholder?: string; autocomplete?: string; accept?: string } = {}) {
  const { value, max, type = "text", required, placeholder, autocomplete, accept } = options;
  return `<label>${h(label)}<input name="${name}" type="${type}"${value != null ? ` value="${h(value)}"` : ""}${max ? ` maxlength="${max}"` : ""}${required ? " required" : ""}${placeholder ? ` placeholder="${h(placeholder)}"` : ""}${autocomplete ? ` autocomplete="${h(autocomplete)}"` : ""}${accept ? ` accept="${h(accept)}"` : ""}></label>`;
}
const textArea = (name: string, label: string, max: number, value = "", required = false) =>
  `<label>${h(label)}<textarea name="${name}" maxlength="${max}" rows="3"${required ? " required" : ""}>${h(value)}</textarea></label>`;
const option = (key: string, label: string, current = "") =>
  `<option value="${h(key)}"${key === current ? " selected" : ""}>${h(label)}</option>`;
export const select = (name: string, label: string, options: Readonly<Record<string, string>>, current = "", empty = "", required = !empty) =>
  `<label>${h(label)}<select name="${name}"${required ? " required" : ""}>${empty ? option("", empty, current) : ""}${Object.entries(options).map(([key, caption]) => option(key, caption, current)).join("")}</select></label>`;
const checkbox = (name: string, value: string, label: string, checked = false, required = false) =>
  `<label class="check"><input type="checkbox" name="${h(name)}" value="${h(value)}"${checked ? " checked" : ""}${required ? " required" : ""}><span>${label}</span></label>`;
export const hidden = (name: string, value: string | number) => `<input type="hidden" name="${name}" value="${h(value)}">`;
export const form = (action: string, fields: string, label: string, ids: { id?: string; version?: number; multipart?: boolean } = {}) =>
  `<form method="post" action="/portal/action/${action}"${ids.multipart ? ' enctype="multipart/form-data"' : ""} class="stack">
    ${hidden("request_id", crypto.randomUUID())}${ids.id ? hidden("id", ids.id) : ""}${ids.version ? hidden("version", ids.version) : ""}
    ${fields}<div><button type="submit">${h(label)}</button></div></form>`;
const empty = (text: string) => `<p class="empty">${h(text)}</p>`;
export const panel = (title: string, content: string) => `<section class="panel"><h2>${h(title)}</h2>${content}</section>`;
const metric = (label: string, value: string | number, href?: string) =>
  `<div><dt>${h(label)}</dt><dd>${href ? `<a href="${h(href)}">${h(value)}</a>` : h(value)}</dd></div>`;
export function table(columns: string[], rows: string[][], noRecords: string) {
  if (!rows.length) return empty(noRecords);
  return `<div class="scroll" tabindex="0" role="region" aria-label="${h(columns[0] + " table")}"><table><thead><tr>${columns
    .map(title => `<th scope="col">${h(title)}</th>`).join("")}</tr></thead><tbody>${rows.map(row =>
    `<tr><th scope="row">${row[0]}</th>${row.slice(1).map(value => `<td>${value}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}
export function pager(url: URL, rows: number) {
  const current = offset(url) / (limit - 1) + 1;
  if (rows < limit && current === 1) return "";
  function pageLink(page: number, label: string) {
    const query = new URLSearchParams(url.searchParams);
    query.set("page", String(page));
    return `<a href="${h(url.pathname + "?" + query)}">${label}</a>`;
  }
  return `<nav aria-label="Pages" class="pager">${current > 1 ? pageLink(current - 1, "Previous") : ""}
    <span>Page ${current}</span>${rows === limit ? pageLink(current + 1, "Next") : ""}</nav>`;
}
const queryText = (url: URL) => (url.searchParams.get("q") ?? "").trim().slice(0, 100);
const search = (url: URL, label: string) => `<form method="get" action="${h(url.pathname)}" class="search">
  ${input("q", label, { type: "search", max: 100, value: queryText(url) })}
  <button class="quiet">Search</button></form>`;
const detailLink = (section: string, id: string, label: string) =>
  `<a href="/portal/${section}/${h(id)}">${h(label)}</a>`;
const contractHref = "/affiliate-program#program-terms";

export function signInPage(enabled: boolean, next: string, tried = false) {
  const signin = enabled ? `<form method="post" action="/portal/auth/google?next=${h(encodeURIComponent(next))}">
    <button type="submit">Sign in with Google</button></form>` : "";
  return layout("Referral partner portal", `<section class="panel signin">
    <p>Sign in with Google to apply or open your affiliate workspace. If you already applied, use the same Google account.</p>${signin}
    <p><a href="/affiliate-program">Read the program terms</a> or <a href="mailto:chris@randallautomationworks.com">email Chris about access</a>.</p>
    </section>`, null, "overview", !enabled ? "Online sign-in is currently unavailable." : tried ? "Sign-in didn’t finish or this account can’t open the requested page. Choose your enrolled Google account and try again." : "");
}

export function applicantPage(actor: Actor) {
  if (actor.role === "owner-setup") return panel("Verify the owner account",
    "<p>Open the existing protected analytics page to confirm this Google identity before enabling owner access.</p><p><a href=\"/owner/analytics?portal_setup=1\">Verify through owner analytics</a></p>");
  if (actor.role === "affiliate") return panel("Application received",
    "<p>Chris will review your application and confirm enrollment and payout arrangements in writing. You can return here using this Google account to check its status.</p>");
  return panel("Apply to join", form("apply",
    '<p>Signing in links your application to this Google account. Chris reviews and confirms each enrollment separately.</p>' +
    input("name", "Your name", { required: true, max: 100 }) + textArea("note", "What kinds of businesses would you like to introduce?", 800) +
    checkbox("terms", affiliateTermsVersion, `I accept the <a href="${contractHref}">Referral Partner Terms, version ${affiliateTermsVersion}</a> and allow RAW to review and respond to my application.`, false, true) +
    '<p class="muted"><a href="/privacy">RAW privacy policy</a></p>',
  "Submit application"));
}

type Totals = { earned: number; unpaid: number; due: number; overdue: number; paid: number; conditional: number; review: number };
async function totals(db: D1Database, affiliate: string | null) {
  const [payments, conditional] = await Promise.all([
    record<Omit<Totals, "conditional" | "review">>(db, `SELECT COALESCE(SUM(award_cents), 0) AS earned,
      COALESCE(SUM(CASE WHEN payout_id IS NULL THEN award_cents ELSE 0 END), 0) AS unpaid,
      COALESCE(SUM(CASE WHEN payout_id IS NULL AND due_day <= ? THEN award_cents ELSE 0 END), 0) AS due,
      COALESCE(SUM(CASE WHEN payout_id IS NULL AND due_day < ? THEN award_cents ELSE 0 END), 0) AS overdue,
      COALESCE(SUM(CASE WHEN payout_id IS NOT NULL THEN award_cents ELSE 0 END), 0) AS paid
      FROM portal_earnings WHERE (? IS NULL OR affiliate_id = ?)`, businessDay(), businessDay(), affiliate, affiliate),
    record<{ conditional: number; review: number }>(db, `SELECT COALESCE(SUM(
      CASE WHEN i.credit = 'accepted' AND i.closed_day IS NULL THEN i.award_cents - COALESCE(p.earned, 0) ELSE 0 END
      ), 0) AS conditional, COALESCE(SUM(p.review), 0) AS review
      FROM portal_intake i LEFT JOIN (
        SELECT intake_id, SUM(award_cents) AS earned,
          SUM(CASE WHEN classification = 'review' AND resolution IS NULL THEN 1 ELSE 0 END) AS review
          FROM portal_payments GROUP BY intake_id
      ) p ON p.intake_id = i.id WHERE (? IS NULL OR affiliate_id = ?)`, affiliate, affiliate),
  ]);
  return { ...payments!, ...conditional! };
}
function ledgerTotals(data: Totals, forOwner: boolean) {
  return `<dl class="metrics">${metric("Earned unpaid", money(data.unpaid))}${metric("Due now or overdue", money(data.due))}
    ${metric("Overdue", money(data.overdue))}${metric("Paid", money(data.paid))}${metric("Future conditional", money(data.conditional))}
    ${forOwner ? metric("Open payment reviews", data.review) : ""}</dl>
    <p class="muted">Due amounts use agreed dates. An earned amount with timing still to be agreed appears under Earned unpaid. Future conditional amounts depend on qualifying payments.</p>`;
}

type Rank = { id: string; name: string; status: keyof typeof affiliateLabels; introductions: number; accepted: number; customers: number; cash: number; unpaid: number };
async function affiliates(db: D1Database, q: string, start: number, options: { id?: string; rank?: "accepted" | "cash" } = {}) {
  const sortBy = options.rank === "cash" ? "cash DESC, customers DESC, accepted DESC" : options.rank === "accepted" ? "accepted DESC, customers DESC, cash DESC" : "customers DESC, cash DESC, accepted DESC";
  return list<Rank>(db, `WITH cash AS (
    SELECT intake_id, SUM(cents) AS total FROM portal_payments WHERE classification IN ('earned','service-only') GROUP BY intake_id
  ), unpaid AS (
    SELECT affiliate_id, SUM(CASE WHEN payout_id IS NULL THEN award_cents ELSE 0 END) AS total FROM portal_earnings GROUP BY affiliate_id
  )
  SELECT a.id, a.name, a.status, COUNT(i.id) AS introductions, COUNT(CASE WHEN i.credit = 'accepted' THEN 1 END) AS accepted,
    COUNT(DISTINCT CASE WHEN i.credit = 'accepted' AND c.total > 0 THEN i.crm_id END) AS customers,
    COALESCE(SUM(CASE WHEN i.credit = 'accepted' THEN c.total END), 0) AS cash, COALESCE(u.total, 0) AS unpaid
  FROM portal_affiliates a LEFT JOIN portal_intake i ON a.id = i.affiliate_id
  LEFT JOIN cash c ON c.intake_id = i.id LEFT JOIN unpaid u ON u.affiliate_id = a.id
  WHERE (? IS NULL OR a.id = ?) AND (? = '' OR instr(lower(a.name), lower(?)) > 0 OR instr(lower(a.email), lower(?)) > 0
    OR a.status = lower(?))
  GROUP BY a.id ORDER BY ${sortBy}, a.name COLLATE NOCASE, a.id LIMIT ? OFFSET ?`,
  options.id ?? null, options.id ?? null, q, q, q, q, limit, start);
}
function rankTable(results: Rank[]) {
  return table(["Affiliate", "Status", "Introductions", "Accepted", "Paying businesses", "Cleared service cash", "Earned unpaid"], results.map(row => [
    detailLink("affiliates", row.id, row.name), h(affiliateLabels[row.status]), count.format(row.introductions),
    count.format(row.accepted), count.format(row.customers), money(row.cash), money(row.unpaid),
  ]), "No affiliates match.");
}

type Thread = { id: string; affiliate_id: string; name: string; title: string; intake_id: string | null; updated_at: string; last_sender: string; excerpt: string };
async function threads(db: D1Database, affiliateId: string | null, start = 0, threadId: string | null = null, onlyOpen = false, activityLimit = limit) {
  return list<Thread>(db, `SELECT t.*, a.name, (SELECT SUBSTR(body, 1, 160) FROM portal_messages
    WHERE thread_id = t.id ORDER BY added_at DESC, rowid DESC LIMIT 1) AS excerpt
    FROM portal_threads t JOIN portal_affiliates a ON a.id = t.affiliate_id
    WHERE (? IS NULL OR t.affiliate_id = ?) AND (? IS NULL OR t.id = ?) AND (? = 0 OR t.last_sender = 'affiliate')
    ORDER BY t.updated_at DESC, t.id LIMIT ? OFFSET ?`, affiliateId, affiliateId, threadId, threadId, Number(onlyOpen), activityLimit, start);
}
function threadTable(results: Thread[], forOwner: boolean) {
  const headings = forOwner ? ["Question", "Affiliate", "Latest message", "Status"] : ["Question", "Latest message", "Status"];
  return table(headings, results.map(row => [
    detailLink("questions", row.id, row.title), ...(forOwner ? [h(row.name)] : []),
    h(row.excerpt), row.last_sender === "affiliate" ? "Waiting for Chris" : "Chris replied",
  ]), forOwner ? "No questions in this view." : "You haven’t asked a question yet.");
}

export async function overview(db: D1Database, actor: Actor, origin: string) {
  if (actor.role === "applicant" || actor.role === "owner-setup" || (actor.role === "affiliate" && actor.affiliate.status === "pending")) {
    return applicantPage(actor);
  }
  if (actor.role === "owner") {
    const [queues, moneySummary, ranks, waiting] = await Promise.all([
      record<{ applicants: number; referrals: number; questions: number; queued: number; mail_needs_review: number }>(db, `SELECT
        (SELECT COUNT(*) FROM portal_affiliates WHERE status = 'pending') AS applicants,
        (SELECT COUNT(*) FROM portal_intake WHERE credit IN ('received','review') AND stage != 'closed') AS referrals,
        (SELECT COUNT(*) FROM portal_threads WHERE last_sender = 'affiliate') AS questions,
        (SELECT COUNT(*) FROM portal_mail WHERE state IN ('pending','sending')) AS queued,
        (SELECT COUNT(*) FROM portal_mail WHERE state = 'review') AS mail_needs_review`),
      totals(db, null), affiliates(db, "", 0), threads(db, null, 0, null, true, 5),
    ]);
    return `<dl class="metrics">${metric("Applications pending", queues!.applicants, "/portal/affiliates?q=pending")}
      ${metric("Inquiries and referrals to review", queues!.referrals, "/portal/referrals?queue=open")}
      ${metric("Questions awaiting reply", queues!.questions, "/portal/questions?queue=open")}
      ${metric("Earned unpaid", money(moneySummary.unpaid), "/portal/commissions")}${metric("Due now or overdue", money(moneySummary.due), "/portal/commissions")}</dl>
      ${panel("Top affiliates by paying businesses", "<p class=\"muted\">Ties use cleared service cash, then accepted referrals. Prepaid service counts as one paying business.</p>" +
        rankTable(ranks.filter(row => row.customers > 0).slice(0, 5)) + '<p><a href="/portal/affiliates">View all affiliates</a></p>')}
      ${panel("Questions awaiting reply", threadTable(waiting, true))}
      ${queues!.queued || queues!.mail_needs_review ? panel("Notification delivery",
        `<p>${h(queues!.queued)} queued or sending · ${h(queues!.mail_needs_review)} need a delivery check.</p>`) : ""}
      ${panel("Website and campaign performance", '<p><a href="/portal/analytics">Website and inquiry analytics</a> · <a href="/portal/measurement">Campaign results</a></p>')}`;
  }

  if (actor.role !== "affiliate") return applicantPage(actor);
  const affiliate = actor.affiliate;
  const [summary, recent] = await Promise.all([totals(db, affiliate.id), threads(db, affiliate.id, 0, null, false, 4)]);
  let body = `<p>Your participation status is <strong>${h(affiliateLabels[affiliate.status])}</strong>.</p>`;
  if (affiliate.status === "approved" && affiliate.code) {
    const share = origin + "/contact?ref=" + affiliate.code + "#inquiry";
    body += panel("Share your referral link",
      `<label>Referral link <input readonly value="${h(share)}"></label><button type="button" class="quiet" data-copy="${h(share)}">Copy link</button>
      <label>Referral code <input readonly value="${h(affiliate.code)}"></label><button type="button" class="quiet" data-copy="${h(affiliate.code)}">Copy code</button>
      <p class="muted" aria-live="polite" data-copy-status></p>
      <p><a class="button" href="/portal/referrals#refer">Refer a business</a></p>`);
  } else {
    body += "<p>You can review your referral, earnings and question history here. Contact Chris about your account.</p>";
  }
  return body + panel("Your earnings", ledgerTotals(summary, false)) +
    panel("Recent questions", threadTable(recent, false) + '<p><a href="/portal/questions">Open Ask Chris</a></p>');
}

type ParticipationError = { approval: boolean; written: boolean; note: string; message: string };

export async function affiliateView(db: D1Database, url: URL, id: string | null, taxEnabled = false, error?: ParticipationError) {
  if (!id) {
    const rank = url.searchParams.get("rank");
    const rows = await affiliates(db, queryText(url), offset(url), { rank: rank === "accepted" || rank === "cash" ? rank : undefined });
    return search(url, "Name, email or participation status") + `<p class="muted">Rank by
      <a href="/portal/affiliates">paying businesses</a> · <a href="?rank=accepted">accepted referrals</a> · <a href="?rank=cash">cleared service cash</a></p>` +
      rankTable(rows.slice(0, limit - 1)) + pager(url, rows.length);
  }

  const [person, summary, performance, recent, referrals, decisions] = await Promise.all([
    record<{ id: string; name: string; email: string; status: Rank["status"]; applied_at: string; updated_at: string; code: string | null; version: number; access_revoked: number; note: string; terms_version: string }>(
      db, "SELECT * FROM portal_affiliates WHERE id = ?", id),
    totals(db, id), affiliates(db, "", 0, { id }), threads(db, id, 0, null, false, 8),
    list<Intake>(db, "SELECT id, business, credit, stage, received_day FROM portal_intake WHERE affiliate_id = ? ORDER BY received_at DESC, id LIMIT 8", id),
    list<{ details: string; added_at: string }>(db, "SELECT details, added_at FROM portal_changes WHERE record_id = ? AND kind = 'participation' ORDER BY added_at DESC LIMIT 10", id),
  ]);
  if (!person) return null;
  const alternatives = Object.fromEntries(Object.entries({ suspended: "Suspend", ended: "End participation" }).filter(([status]) => status !== person.status));
  const approval = error?.approval ? error : undefined;
  const accessError = error && !error.approval ? error : undefined;
  const approveLabel = person.status === "pending" ? "Approve application" : "Reactivate affiliate";
  return `<p><a href="/portal/affiliates">All affiliates</a></p><div class="panel"><h2>${h(person.name)}</h2>
    <p>${h(person.email)} · ${h(affiliateLabels[person.status])}</p>
    <p class="muted">Applied ${h(person.applied_at.slice(0,10))} · Terms version ${h(person.terms_version)}</p>
    ${person.note ? `<p class="message">${h(person.note)}</p>` : ""}
    ${person.code ? `<p>Referral code <code>${h(person.code)}</code></p>` : ""}
    ${person.status !== "approved" ? `<section class="stack" aria-labelledby="approve-heading">
      <h3 id="approve-heading">${approveLabel}</h3>
      <p>Send the partner written confirmation of enrollment and payout arrangements first. Approval activates referrals and queues an approval email to their sign-in address.</p>
      ${approval ? `<p class="notice" role="alert">${h(approval.message)}</p>` : ""}
      ${form("participation", hidden("status", "approved")
        + checkbox("written", "yes", "I provided the enrollment and payout arrangements in writing.", approval?.written, true)
        + textArea("note", "Written confirmation reference or note", 800, approval?.note, true), approveLabel, person)}
      </section>` : approval ? `<p class="notice" role="alert">${h(approval.message)}</p>` : ""}
    <details${accessError ? " open" : ""}><summary>Manage participation</summary>
      ${accessError ? `<p class="notice" role="alert">${h(accessError.message)}</p>` : ""}
      ${form("participation", select("status", "Participation decision", alternatives)
        + textArea("note", "Owner decision note", 800, accessError?.note, true), "Save decision", person)}
    </details>
    <p><a href="/portal/referrals?affiliate=${h(person.id)}#offline">Record a phone or email introduction</a> ·
      <a href="/portal/commissions?affiliate=${h(person.id)}">Commission details</a>${taxEnabled ? ` · <a href="/portal/tax/${h(person.id)}">Tax setup and W-9</a>` : ""}</p>
    <details><summary>${person.access_revoked ? "Restore Google sign-in" : "Revoke Google sign-in"}</summary>
      <p>This changes sign-in access. Participation history and earned commissions are retained.</p>
      ${form("affiliate-access", hidden("access", person.access_revoked ? "restore" : "revoke")
        + textArea("note", "Reason for the access change", 800, "", true), person.access_revoked ? "Restore access" : "Revoke access", person)}</details>
    </div>${panel("Performance", rankTable(performance) + ledgerTotals(summary, true))}
    ${panel("Recent referrals", referralTable(referrals, false))}
    ${panel("Recent questions", threadTable(recent, true))}
    ${panel("Participation history", table(["Date", "Decision", "Owner note"], decisions.map(item => {
      const [, status, note] = JSON.parse(item.details) as [number, keyof typeof affiliateLabels, string];
      return [h(item.added_at.slice(0,10)), h(affiliateLabels[status]), h(note)];
    }), "No decisions yet."))}`;
}

function referralTable(rows: Intake[], forOwner: boolean) {
  return table(forOwner ? ["Business", "Introducer", "Credit", "Progress", "Received"] : ["Business", "Credit", "Progress", "Received"], rows.map(item => [
    detailLink("referrals", item.id, item.business || "Website inquiry"),
    ...(forOwner ? [h(item.affiliate_name ?? (item.source === "website" ? "Website" : "Offline"))] : []),
    h(creditLabels[item.credit]), h(portalStages[item.stage]), h(item.received_day),
  ]), "No introductions or inquiries match this view.");
}

function introductionFields() {
  return `<div class="fields">${input("business", "Business name", { required: true, max: 150 })}
    ${input("name", "Contact name", { required: true, max: 100 })}${input("email", "Business contact email", { type: "email", max: 254, required: true })}</div>
    ${textArea("message", "What would the business like to discuss?", 1600, "", true)}
    ${checkbox("permission", "yes", "The business agreed to this introduction and to being contacted by RAW.", false, true)}`;
}

function crmLink(crmOrigin: string | null, type: "customers" | "tasks", value?: string | null) {
  if (!crmOrigin) return "";
  const path = type === "customers" ? (value ? "#/customers/" + value : "#/customers") : (value ? "#/tasks?task=" + value : "#/tasks");
  return `<a href="${h(crmOrigin + "/" + path)}" target="_blank" rel="noopener">${type === "customers" ? value ? "Open CF customer" : "Open CF Customers" : value ? "Open CF task" : "Open CF Tasks"}</a>`;
}

function reviewForm(item: Intake, crmOrigin: string | null) {
  const terms = item.plan ? `<p class="muted">Accepted: ${h(item.plan)} · ${h(item.term && termLabels[item.term])}
    · Terms ${h(item.terms_version)} · Award ${money(item.award_cents)}</p>` : item.affiliate_id ?
    `<p class="muted">You can accept credit now and enter the agreed commission tier and billing terms when the business signs.</p><div class="fields">${select("plan", "Agreed commission tier", Object.fromEntries(affiliateCommissions.map(item => [item.plan, item.plan])), "", "Select a named tier")}
    ${select("term", "Agreed service billing if accepting", termLabels, "", "Choose a billing term")}
    ${input("period", "First eligible billing month", { type: "month" })}</div>` : "";
  const context = `<p>Find or create the business in CF. Use an existing Task for assignment and follow-up dates.</p>
    <p class="link-row">${crmLink(crmOrigin, "customers", item.crm_id)} ${crmLink(crmOrigin, "tasks", item.task_id)}</p>`;

  return panel("Review introduction and progress", context + form("review-referral",
    hidden("previous_stage", item.stage) + `<div class="fields">${input("crm", "CF customer ID", { value: item.crm_id, max: 36 })}${input("task", "CF Task ID (optional)", { value: item.task_id, max: 36 })}
    ${select("credit", "Referral credit", creditLabels, item.credit)}${select("stage", "Progress", portalStages, item.stage)}
    ${input("stage_ref", "Milestone evidence reference", { value: item.stage_ref, max: 200 })}
    ${input("stage_day", "Milestone date", { type: "date", value: item.stage_day ?? businessDay() })}
    ${input("closed_day", "Closure date, if closed", { type: "date", value: item.closed_day })}
    ${select("channel", "Acquisition channel", portalChannels, item.channel)}</div>${terms}
    ${item.affiliate_id && item.credit !== "accepted" ? checkbox("checked", "yes", "For accepted credit, I verified this is the first eligible introduction and the business was a new prospect.") : ""}
    ${textArea("partner_note", "Update visible to the credited partner", 700, item.partner_note)}
    ${textArea("note", "Private reason for this update", 800, "", true)}`, "Save referral review", item)) +
    (item.credit === "accepted" ? `<details class="panel"><summary>Correct accepted credit</summary>
      <p>Reopen the decision only before payment evidence exists. The original decision remains in the history.</p>
      ${form("correct-credit", textArea("note", "Reason for reopening", 800, "", true), "Reopen credit for review", item)}</details>` : "");
}

function paymentForm(item: Intake) {
  if (!item.crm_id || (item.affiliate_id && !["accepted", "declined"].includes(item.credit))) return "";
  return panel("Verify a customer payment", form("payment",
    `<p>Use the cleared transaction or reconciled receipt. Enter only the eligible service cash for a fully paid service bill.
      If the billing type changed, the payment was partial, or a refund or chargeback needs review, choose Exception.</p>
    <div class="fields">${input("reference", "Unique receipt or transaction reference", { required: true, max: 120 })}
    ${input("plan", "Plan on payment evidence", { value: item.plan, required: true, max: 60 })}
    ${select("term", "Billing term on payment evidence", termLabels, item.term ?? "monthly")}
    ${input("period", "Billing month", { type: "month", required: true, value: item.first_period })}
    ${input("cleared", "Date cleared or exception date", { type: "date", required: true })}
    ${input("amount", "Eligible service cash (USD)", { required: true, max: 12, placeholder: "0.00" })}
    ${input("due", "Agreed payout date (optional)", { type: "date" })}
    ${select("evidence", "Evidence type", { service: "Full eligible service payment", setup: "Excluded charge", review: "Exception requiring review" })}</div>
    ${checkbox("confirmed", "yes", "For service payments, I verified the full service amount cleared while the account was active and current.")}
    ${textArea("note", "Evidence notes or specific exception", 800)}`, "Record payment evidence", item));
}
type Payment = { id: string; reference: string; period: string; plan: string; term: keyof typeof termLabels; cents: number; award_cents: number; cleared_day: string; due_day: string | null; payout_id: string | null; classification: string; note: string; resolution: string | null };
const paymentLabels: Record<string, string> = { earned: "Qualified", "service-only": "Service cash", excluded: "Excluded charge", review: "Needs review" };

// Website forms store some collections as JSON strings inside the original payload.
function readSubmissionValue(value: unknown): unknown {
  if (typeof value !== "string") return value;
  try { return JSON.parse(value); } catch { return null; }
}

function isSubmissionRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function submittedText(value: unknown) {
  if (typeof value === "string") return value.trim();
  return typeof value === "number" && Number.isFinite(value) ? String(value) : "";
}

function submissionGroup(title: string, fields: [string, unknown][]) {
  const rows = fields.map(([label, value]) => {
    const text = submittedText(value);
    if (!text) return "";
    const wide = text.length > 32 || text.includes("\n") || text.includes("@");
    return `<div${wide ? ' class="long-value"' : ""}><dt>${h(label)}</dt><dd>${h(text)}</dd></div>`;
  }).join("");
  if (!rows) return "";
  return (title ? `<h3>${h(title)}</h3>` : "") + `<dl>${rows}</dl>`;
}

function submissionLines(title: string, value: unknown) {
  const items = readSubmissionValue(value);
  if (!Array.isArray(items)) return "";
  const rows: [string, string][] = [];
  for (const item of items) {
    if (!isSubmissionRecord(item)) continue;
    const name = submittedText(item.name) || submittedText(item.id);
    if (!name) continue;
    const quantity = submittedText(item.quantity);
    const unit = submittedText(item.unit);
    const covered = submittedText(item.covered);
    const cents = item.serviceTotalCents;
    const price = typeof cents === "number" && Number.isSafeInteger(cents)
      ? (item.from === true ? "From " : "") + money(cents) : "";
    const countLabel = quantity && (unit ? quantity + " × " + unit : "Qty " + quantity);
    rows.push([name, [countLabel, covered && covered + " covered", price].filter(Boolean).join(" · ")]);
  }
  return submissionGroup(title, rows);
}

function originalSubmission(item: Intake) {
  const original = item.original_json;
  if (!original) return "";
  const raw = `<pre>${h(original)}</pre>`;
  if (item.source !== "website") return `<details><summary>Permission record</summary>${raw}</details>`;
  const data = readSubmissionValue(original);
  const summary = '<details class="submission"><summary>Original submission values</summary>';
  if (!isSubmissionRecord(data)) return summary + raw + "</details>";

  // Use the saved terms, including historical prices and any subtotal qualifiers.
  const gb = (value: unknown) => {
    const size = submittedText(value);
    return size && size + " GB";
  };
  const discount = typeof data.discount_bps === "number" ? data.discount_bps / 100 + "%" : "";
  const savedExtras = readSubmissionValue(data.residential_extras);
  const extras = isSubmissionRecord(savedExtras) ? savedExtras : {};
  const request = submissionGroup("Service request", [
    ["Service", data.service], ["Engagement", data.engagement], ["Package", data.package],
    ["Delivery", data.delivery], ["Coverage area", data.delivery_note],
    [submittedText(data.quantity_label) || "Quantity", data.requested_quantity],
    ["Computers included", data.included_computers], ["Backup included", gb(data.included_retained_backup_gb)],
    ["Extra computers", extras.extraComputer], ["Extra tablets", extras.extraTablet],
    ["Platform", data.platform], ["Extra backup", gb(data.requested_additional_backup_gb)],
    ["Total backup", gb(data.plan_backup_gb)], ["Extra hours per month", data.additional_support_hours_per_month],
  ]);
  const pricing = submissionGroup("Pricing at submission", [
    ["Status", data.pricing_status === "scope_quote_required" ? "Written quote required" : ""],
    ["Service amount", data.recurring_service_total], ["Billing", data.billing], ["Discount", discount],
    ["Setup", data.setup], ["Server setup", data.server_setup], ["Minimum", data.package_minimum],
    ["Needs review", data.unresolved_scope], ["Scope", data.scope_note],
  ]);
  const contact = submissionGroup("Contact", [
    ["Name", data.name], ["Email", data.email], ["Phone", data.phone === "" ? "Not provided" : data.phone],
    ["Organization", data.organization], ["Location", data.location], ["Message", data.message], ["Consent", data.consent],
  ]);
  const breakdown = submissionLines("Quote items", data.quote_lines)
    + submissionLines("Requested services", data.requested_services)
    + submissionLines("Package components", data.package_components)
    + submissionGroup("Terms", [
      ["Quote type", data.inquiry_type], ["Price basis", data.published_price_basis],
      ["Offer", data.promotion], ["Pricing notes", data.pricing_note], ["Separate charges", data.separate_charges],
    ]);
  const source = submissionGroup("", [
    ["Source", data.website_source], ["Landing page", data.website_landing_page],
    ["Campaign", data.website_campaign], ["Service link", data.website_service_link],
  ]);
  if (!request && !pricing && !contact && !breakdown && !source) return summary + raw + "</details>";
  return summary + request + pricing + contact
    + (breakdown ? `<details><summary>Quote breakdown and terms</summary>${breakdown}</details>` : "")
    + (source ? `<details><summary>Website source</summary>${source}</details>` : "")
    + `<details><summary>Raw JSON</summary>${raw}</details></details>`;
}

export async function referralView(db: D1Database, actor: Actor, url: URL, id: string | null, crmOrigin: string | null) {
  const forOwner = actor.role === "owner";
  const affiliate = actor.role === "affiliate" ? actor.affiliate : null;
  if (!forOwner && !affiliate) return null;
  const affiliateId = forOwner ? null : affiliate!.id;

  if (!id) {
    const filter = queryText(url);
    const open = url.searchParams.get("queue") === "open";
    const results = await list<Intake>(db, `SELECT i.id, i.business, i.credit, i.stage, i.received_day, i.source, a.name AS affiliate_name
      FROM portal_intake i LEFT JOIN portal_affiliates a ON a.id = i.affiliate_id
      WHERE (? IS NULL OR i.affiliate_id = ?) AND (? = '' OR instr(lower(i.business), lower(?)) > 0)
        AND (? = 0 OR (i.credit IN ('received','review') AND i.stage != 'closed'))
      ORDER BY i.received_at DESC, i.id LIMIT ? OFFSET ?`, affiliateId, affiliateId, filter, filter, Number(open), limit, offset(url));
    const add = affiliate?.status === "approved" ? `<section class="panel" id="refer"><h2>Refer a business</h2>
      ${form("refer", introductionFields(), "Submit introduction")}</section>` : "";
    const offline = forOwner ? `<section class="panel" id="offline"><h2>Record a phone or email introduction</h2>
      <p>Use a documented introduction the prospect agreed to.</p>${form("offline-referral",
      input("affiliate", "Affiliate record ID", { max: 36, required: true, value: url.searchParams.get("affiliate") ?? "" }) +
      introductionFields() + input("evidence", "Where permission was confirmed", { max: 500, required: true }), "Save offline introduction")}</section>` : "";
    return search(url, "Business name") + (forOwner ? '<p class="muted"><a href="/portal/referrals?queue=open">Needs review</a> · <a href="/portal/referrals">All inquiries and referrals</a></p>' : "") +
      referralTable(results.slice(0, limit - 1), forOwner) + pager(url, results.length) + add + offline;
  }

  const item = await record<Intake>(db, `SELECT i.*, a.name AS affiliate_name FROM portal_intake i
    LEFT JOIN portal_affiliates a ON a.id = i.affiliate_id WHERE i.id = ? AND (? IS NULL OR i.affiliate_id = ?)`, id, affiliateId, affiliateId);
  if (!item) return null;
  const progress = item.stage === "received" && item.credit === "received"
    ? "" : `${h(creditLabels[item.credit])} · ${h(portalStages[item.stage])} · `;
  const status = `<p><a href="/portal/referrals">${forOwner ? "All inquiries and referrals" : "My referrals"}</a></p>
    <section class="panel inquiry"><h2>${h(item.business || "Website inquiry")}</h2>
    <p class="muted">${progress}Received ${h(item.received_day)}</p>`;
  if (!forOwner) {
    return status + `<p class="message">${h(item.partner_note || "Updates Chris shares will appear here.")}</p></section>`
      + (affiliate?.status === "approved" ? `<p><a href="/portal/questions?referral=${h(id)}">Ask Chris about this referral</a></p>` : "");
  }
  const [candidates, history, payments] = await Promise.all([
    list<{ id: string; business: string; received_day: string; credit: Intake["credit"] }>(db,
      `SELECT id, business, received_day, credit FROM portal_intake WHERE id != ? AND
        ((business = ? AND business != '') OR email = ?) ORDER BY received_at, id LIMIT 8`, id, item.business, item.email),
    list<{ kind: string; details: string; added_at: string }>(db, "SELECT kind, details, added_at FROM portal_changes WHERE record_id = ? ORDER BY added_at DESC LIMIT 20", id),
    list<Payment>(db, "SELECT p.*, x.payout_id FROM portal_payments p LEFT JOIN portal_payout_items x ON x.payment_id = p.id WHERE intake_id = ? ORDER BY cleared_day DESC, p.id LIMIT 50", id),
  ]);
  const questions = await list<Thread>(db, `SELECT t.id, t.title, t.last_sender, a.name, (SELECT SUBSTR(body, 1, 160)
    FROM portal_messages WHERE thread_id = t.id ORDER BY added_at DESC, rowid DESC LIMIT 1) AS excerpt
    FROM portal_threads t JOIN portal_affiliates a ON a.id = t.affiliate_id WHERE t.intake_id = ?
    ORDER BY t.updated_at DESC LIMIT 8`, id);
  return status + `<p>${h(item.name)} · ${h(item.email)}${item.affiliate_name ? " · Introduced by " + h(item.affiliate_name) : ""}</p>
    <p class="message">${h(item.message)}</p><p class="muted">${h(item.permission)}</p>
    <p class="muted">${h(portalChannels[item.channel])} · ${h(item.source_method)} · ${h(deliveryLabels[item.delivery])}</p>
    ${item.supplied_code ? `<p>Supplied code <code>${h(item.supplied_code)}</code>${item.attribution === "check-code" ? " · No active match" : ""}</p>` : ""}
    ${originalSubmission(item)}
    </section>` + (candidates.length ? panel("Check for competing introductions",
      "<p>These entries share an email or business name. Confirm the actual customer in CF before accepting credit.</p>" +
      table(["Business", "Received", "Credit"], candidates.map(row => [detailLink("referrals", row.id, row.business || "Website inquiry"),
        h(row.received_day), h(creditLabels[row.credit])]), "No matching entries.")) : "") +
    (item.source === "website" && ["portal", "sending", "uncertain", "failed"].includes(item.delivery) ?
      panel("Review email delivery", "<p>Use the saved inquiry to follow up. Check the RAW form inbox for the receipt ID before treating an email as missing.</p>" +
        `<p>Receipt ID <code>${h(item.id)}</code></p>` +
        form("reconcile-delivery", textArea("note", "Delivery check or follow-up reference", 800, "", true), "Record delivery check", item)) : "") +
    reviewForm(item, crmOrigin) + paymentForm(item) +
    panel("Payment evidence", table(["Receipt", "Cleared", "Status", "Service cash", "Commission", "Review notes"], payments.map(paymentRow), "No payments recorded.")) +
    (payments.some(row => row.classification === "earned" && !row.payout_id) ? `<details class="panel"><summary>Set an agreed payout date</summary>${payments
      .filter(row => row.classification === "earned" && !row.payout_id).map(row =>
        `<section><h3>${h(row.reference)} · ${money(row.award_cents)}</h3>${form("due-date",
          hidden("referral", item.id) + hidden("prior", row.due_day ?? "") +
          input("due", "Agreed payout date", { type: "date", value: row.due_day }) + textArea("note", "Agreement reference or reason", 800, "", true),
          "Save agreed date", { id: row.id })}</section>`).join("")}</details>` : "") +
    (payments.some(row => row.classification === "review" && !row.resolution) ? panel("Open payment exceptions", payments
      .filter(row => row.classification === "review" && !row.resolution)
      .map(row => `<details><summary>${h(row.reference)} · ${h(row.note || "Check plan, term, payment and referral dates")}</summary>
        <p>Record the agreed treatment and any financial record reference. The original receipt and earned amounts are retained.</p>
        ${form("resolve-payment", textArea("resolution", "Agreed treatment and evidence", 800, "", true) + hidden("referral", item.id),
          "Record exception resolution", { id: row.id })}</details>`).join("")) : "") +
    panel("Partner questions about this referral", threadTable(questions, true)) +
    panel("Referral history", table(["Saved", "Change", "Reason"], history.map(row => {
      const details = JSON.parse(row.details) as unknown[];
      return [h(row.added_at.slice(0,10)), h(row.kind === "credit-reopened" ? "Credit reopened" : row.kind === "delivery-reconciled" ? "Delivery reviewed" : "Referral reviewed"), h(details.at(-1))];
    }), "No saved decisions yet."));
}

function paymentRow(row: Payment) {
  return [h(row.reference), h(row.cleared_day), h(row.resolution ? "Review recorded" : paymentLabels[row.classification]),
    row.classification === "earned" || row.classification === "service-only" ? money(row.cents) : "—",
    money(row.award_cents), h(row.resolution ?? row.note)];
}

export async function commissionsView(db: D1Database, actor: Actor, url: URL) {
  const forOwner = actor.role === "owner";
  const scope = forOwner ? null : actor.role === "affiliate" ? actor.affiliate.id : "";
  const summary = await totals(db, scope);
  const filter = url.searchParams.get("affiliate") ?? "";
  const [earnings, payouts, unpaid, reviews] = await Promise.all([
    list<{ id: string; payout_id: string | null; intake_id: string; due_day: string | null; paid_day: string | null;
      cleared_day: string; award_cents: number; business: string; name: string }>(db,
      `SELECT e.*, i.business, a.name FROM portal_earnings e JOIN portal_intake i ON i.id = e.intake_id
      JOIN portal_affiliates a ON a.id = e.affiliate_id
      WHERE (? IS NULL OR e.affiliate_id = ?) AND (? = '' OR e.affiliate_id = ?)
      ORDER BY cleared_day DESC, e.id LIMIT ? OFFSET ?`, scope, scope, filter, filter, limit, offset(url)),
    list<{ name: string; cents: number; paid_day: string; reference: string }>(db,
      `SELECT a.name, p.cents, p.paid_day, p.reference FROM portal_payouts p JOIN portal_affiliates a ON a.id = p.affiliate_id
      WHERE (? IS NULL OR p.affiliate_id = ?) AND (? = '' OR a.id = ?) ORDER BY paid_day DESC, p.id LIMIT 25`, scope, scope, filter, filter),
    forOwner ? list<{ id: string; affiliate_id: string; name: string; business: string; award_cents: number; cleared_day: string }>(db,
      `SELECT e.id, e.affiliate_id, a.name, i.business, e.award_cents, e.cleared_day FROM portal_earnings e
      JOIN portal_affiliates a ON a.id = e.affiliate_id JOIN portal_intake i ON i.id = e.intake_id
      WHERE e.payout_id IS NULL AND (? = '' OR e.affiliate_id = ?) ORDER BY a.name, e.cleared_day, e.id LIMIT 100`, filter, filter) : [],
    forOwner ? list<{ intake_id: string; business: string; note: string; cleared_day: string }>(db, `SELECT p.intake_id, i.business, p.note, p.cleared_day
      FROM portal_payments p JOIN portal_intake i ON i.id = p.intake_id WHERE p.classification = 'review' AND p.resolution IS NULL
      ORDER BY p.cleared_day DESC LIMIT 25`) : [],
  ]);
  const grouped = new Map<string, typeof unpaid>();
  for (const row of unpaid) grouped.set(row.affiliate_id, [...(grouped.get(row.affiliate_id) ?? []), row]);
  const pay = forOwner ? panel("Record completed payouts", "<p>After the transfer completes, select the earnings it covered and enter the transaction ID and completion date from your payment provider.</p>" +
    (grouped.size ? [...grouped.entries()].map(([key, rows]) => `<details><summary>${h(rows[0].name)} · ${money(rows.reduce((n, row) => n + row.award_cents, 0))} shown</summary>
      ${form("payout", hidden("affiliate", key) + rows.map(row => checkbox("payment", row.id,
        h(row.business || "Customer") + " · " + h(row.cleared_day) + " · " + money(row.award_cents))).join("") +
        `<div class="fields">${input("amount", "Completed transfer amount (USD)", { max: 12, required: true })}
        ${input("reference", "Transfer reference", { max: 120, required: true })}
        ${input("paid", "Transfer completion date", { type: "date", required: true })}</div>`, "Record completed payout")}
        </details>`).join("") : empty("There are no unpaid earnings in this view."))) : "";
  return ledgerTotals(summary, forOwner) + (filter && forOwner ? '<p>List filtered by affiliate. <a href="/portal/commissions">Clear filter</a></p>' : "") +
    panel("Earned commission", table(forOwner ? ["Referral", "Affiliate", "Cleared date", "Award", "Agreed due date", "Payment"] :
      ["Referral", "Cleared date", "Award", "Agreed due date", "Payment"], earnings.slice(0, limit - 1).map(row => [
      detailLink("referrals", row.intake_id, row.business || "Referral"), ...(forOwner ? [h(row.name)] : []), h(row.cleared_day),
      money(row.award_cents), h(row.due_day || "Timing not set"), h(row.paid_day ? "Paid " + row.paid_day : "Earned unpaid"),
    ]), "No earned commissions in this view.") + pager(url, earnings.length)) +
    (forOwner ? panel("Payments under review", table(["Referral", "Date", "Owner review"], reviews.map(row => [
      detailLink("referrals", row.intake_id, row.business || "Referral"), h(row.cleared_day), h(row.note || "Check the payment against the accepted terms"),
    ]), "No open exceptions.")) : "") + pay +
    panel("Completed payouts", table(forOwner ? ["Date", "Affiliate", "Amount", "Reference"] : ["Date", "Amount"],
      payouts.map(row => [h(row.paid_day), ...(forOwner ? [h(row.name)] : []), money(row.cents), ...(forOwner ? [h(row.reference)] : [])]),
    "No completed payouts in this view."));
}

export async function questionsView(db: D1Database, actor: Actor, url: URL, id: string | null) {
  const forOwner = actor.role === "owner";
  const affiliate = actor.role === "affiliate" ? actor.affiliate : null;
  if (!forOwner && !affiliate) return null;
  const scope = forOwner ? null : affiliate!.id;
  const writable = forOwner || affiliate?.status === "approved";
  if (!id) {
    const results = await threads(db, scope, offset(url), null, forOwner && url.searchParams.get("queue") === "open");
    const ask = !forOwner && writable ? panel("Ask Chris", "<p>Ask about service fit, making an introduction, its progress or your earnings. Chris responds during his normal business availability.</p>" +
      form("question", input("title", "Topic", { max: 120, required: true }) +
        input("referral", "Referral ID (optional)", { max: 36, value: url.searchParams.get("referral") ?? "" }) +
        textArea("body", "Your question", 2200, "", true), "Send question")) : "";
    return (forOwner ? '<p class="muted"><a href="/portal/questions?queue=open">Waiting for reply</a> · <a href="/portal/questions">All questions</a></p>' : "") +
      threadTable(results.slice(0, limit - 1), forOwner) + pager(url, results.length) + ask;
  }
  const [thread] = await threads(db, scope, 0, id);
  if (!thread) return null;
  const messages = await list<{ sender: string; body: string; added_at: string }>(db,
    `SELECT sender, body, added_at FROM portal_messages WHERE thread_id = ?
    ORDER BY added_at DESC, rowid DESC LIMIT ? OFFSET ?`, thread.id, limit, offset(url));
  return '<p><a href="/portal/questions">All questions</a></p>' + panel(thread.title,
    (thread.intake_id ? `<p>${detailLink("referrals", thread.intake_id, "Open linked referral")}</p>` : "") +
    `<ol class="thread">${messages.slice(0, limit - 1).reverse().map(message => `<li><strong>${message.sender === "owner" ? "Chris" : forOwner ? h(thread.name) : "You"}</strong>
      <time datetime="${h(message.added_at)}">${h(message.added_at.slice(0, 10))}</time><p class="message">${h(message.body)}</p></li>`).join("")}</ol>` +
    pager(url, messages.length) + (writable ? form("reply", textArea("body", "Reply", 2200, "", true), "Save reply", { id: thread.id }) : ""));
}

export function resourcesView(actor: Actor) {
  const allowed = actor.role === "owner" || (actor.role === "affiliate" && actor.affiliate.status === "approved");
  const downloads = allowed ? panel("Guides and templates", `<ul class="resources">${Object.entries(partnerResources)
    .map(([slug, resource]) => `<li><a href="/portal/resources/${slug}">${h(resource.title)}</a><p>${h(resource.summary)} Download as Markdown.</p></li>`).join("")}</ul>`) : "";
  const marketingKit = allowed ? panel("Affiliate marketing kit", `<ul class="resources">
    <li><a href="/affiliate-kit/copy-and-share.html">Copy and share</a><p>Paste the personal referral link from your portal and customize a message for email, text or social media.</p></li>
    <li><a href="/affiliate-kit/raw-affiliate-marketing-kit.zip" download>Download the complete kit (ZIP)</a><p>Quick-start playbook, templates, three social graphics and approved RAW logos.</p></li>
    <li><a href="/affiliate-kit/copy-and-captions.txt">Open the plain-text copy bank</a><p>Use these editable messages if your phone opens the kit in preview mode.</p></li>
    <li><a href="${partnerGraphicsHref}">Browse the partner graphics</a><p>See how RAW uses these technologies to support small businesses.</p></li>
    <li><a href="${partnerGraphicsArchive}" download>Download the partner graphics (ZIP)</a><p>Get all ${partnerGraphicsCount} shareable PNGs.</p></li>
    <li><a href="/website-design#jbi-construction-case-study">Read the JBI Construction case study</a><p>Show contractors a real example of RAW’s website work.</p></li>
    </ul>`) : "";
  return marketingKit + downloads + panel("Getting started", `<ul class="resources">
    <li><a href="/affiliate-program">Affiliate program and terms</a><p>Eligibility, fixed awards and how to make a permission-based introduction.</p></li>
    <li><a href="/pricing">RAW monthly care and pricing</a><p>Workstation limits, support allowances and recovery scope.</p></li>
    <li><a href="/service-area">Areas we serve</a><p>U.S. remote service and scheduled Western Colorado visits.</p></li>
    <li><a href="/contact">Contact Chris</a><p>Send an inquiry or book an introductory conversation.</p></li>
    </ul>`);
}


export function partnerFaqView(url: URL) {
  const query = queryText(url);
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const lines = partnerResources.faq.content.split(/\r?\n/);
  const entries = lines.flatMap(line => {
    const match = /^\d+\. \*\*(.+?)\*\* (.+)$/.exec(line);
    return match ? [{ question: match[1], answer: match[2] }] : [];
  });
  const matches = entries.filter(({ question, answer }) =>
    words.every(word => (question + " " + answer).toLowerCase().includes(word)));
  const answers = matches.map(({ question, answer }) =>
    `<details class="faq-answer"><summary>${h(question)}</summary><p>${h(answer).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")}</p></details>`).join("");
  return search(url, "Search partner questions and answers") +
    (query ? `<p role="status">${matches.length} of ${entries.length} questions · <a href="/portal/faq">Clear search</a></p>` : "") +
    panel("Partner questions", answers || empty("No matching questions. Try a plan name, payout, referral or sign-in.")) +
    `<p>For an individual payment, plan change or refund, check the <a href="${contractHref}">program terms</a> or <a href="/portal/questions">open Questions</a>.</p>`;
}

type ConversionRow = { channel: string; inquiries: number; paying: number; cash: number; days_total: number; timed: number };

export async function referralConversionView(db: D1Database, days: number) {
  const end = businessDay();
  const startDate = new Date(end + "T00:00:00Z");
  startDate.setUTCDate(startDate.getUTCDate() - days + 1);
  const start = startDate.toISOString().slice(0, 10);
  const rows = await list<ConversionRow>(db, `WITH inquiry AS (
      SELECT i.id, i.channel, i.received_day, MIN(p.cleared_day) AS first_paid, COALESCE(SUM(p.cents), 0) AS cash
      FROM portal_intake i LEFT JOIN portal_payments p ON p.intake_id = i.id
        AND p.classification IN ('earned','service-only') AND p.cleared_day BETWEEN i.received_day AND ?
      WHERE i.received_day BETWEEN ? AND ? GROUP BY i.id
    ) SELECT channel, COUNT(*) AS inquiries, COUNT(first_paid) AS paying, SUM(cash) AS cash,
        SUM(CASE WHEN first_paid >= received_day THEN julianday(first_paid) - julianday(received_day) ELSE 0 END) AS days_total,
        COUNT(CASE WHEN first_paid >= received_day THEN 1 END) AS timed
      FROM inquiry GROUP BY channel ORDER BY paying DESC, inquiries DESC, channel`, end, start, end);
  const totals = rows.reduce((acc, row) => ({
    inquiries: acc.inquiries + row.inquiries, paying: acc.paying + row.paying, cash: acc.cash + row.cash,
    days_total: acc.days_total + row.days_total, timed: acc.timed + row.timed
  }), { inquiries: 0, paying: 0, cash: 0, days_total: 0, timed: 0 });
  const rate = (paying: number, inquiries: number) => inquiries ? (100 * paying / inquiries).toFixed(1) + "%" : "—";
  const timing = (total: number, n: number) => n ? (total / n).toFixed(1) + " days" : "—";
  const partners = await record<{ active: number; introducing: number; paying: number }>(db, `WITH partner AS (
      SELECT a.id, COUNT(i.id) > 0 AS introduced, MAX(EXISTS (
        SELECT 1 FROM portal_payments p WHERE p.intake_id = i.id AND p.classification IN ('earned','service-only')
          AND p.cleared_day BETWEEN i.received_day AND ?
      )) AS paying FROM portal_affiliates a LEFT JOIN portal_intake i ON i.affiliate_id = a.id AND i.credit = 'accepted'
      WHERE a.status = 'approved' AND a.access_revoked = 0 GROUP BY a.id
    ) SELECT COUNT(*) AS active, COALESCE(SUM(introduced), 0) AS introducing, COALESCE(SUM(paying), 0) AS paying FROM partner`, end);
  return panel("Which inquiries turn into paid work?",
    `<p>RAW inquiries received ${h(start)} through ${h(end)} (Mountain Time). Each inquiry counts once, even when it produces several payments.</p>
    <dl class="metrics">${metric("Inquiries received", totals.inquiries)}${metric("Inquiries with a payment", totals.paying)}
    ${metric("Inquiry-to-payment rate", rate(totals.paying, totals.inquiries))}${metric("Cleared service cash", money(totals.cash))}
    ${metric("Average time to first payment", timing(totals.days_total, totals.timed))}</dl>` +
    table(["Inquiry source", "Inquiries", "With payment", "Paid share", "Cleared service cash", "Time to first payment"],
      rows.map(row => [h(portalChannels[channelValue(row.channel)]), h(row.inquiries), h(row.paying), rate(row.paying, row.inquiries),
        money(row.cash), timing(row.days_total, row.timed)]), "No inquiries were recorded in this period.") +
    '<p class="muted">Cleared service cash includes recorded eligible service payments through today. New inquiries may still convert. Time to first payment uses paid inquiries with a payment dated on or after receipt.</p>') +
    panel("Are active partners bringing in business?", `<p>Current approved partners with sign-in access, using their full referral history through today.</p>
      <dl class="metrics">${metric("Active partners", partners!.active)}${metric("With an accepted referral", partners!.introducing)}
      ${metric("Share with an accepted referral", rate(partners!.introducing, partners!.active))}
      ${metric("With a paying referral", partners!.paying)}</dl>`);
}

type ChannelRow = { channel: Channel; inquiries: number; qualified: number; held: number; proposals: number; customers: number; collected: number; minutes: number; costs: number; commissions: number };
export async function measurementView(db: D1Database, url: URL) {
  const today = businessDay();
  const days = url.searchParams.get("days") === "7" ? 7 : 30;
  const start = new Date(today + "T00:00:00Z");
  start.setUTCDate(start.getUTCDate() - days + 1);
  const from = start.toISOString().slice(0, 10);
  const results = await list<ChannelRow>(db, `WITH qualifying AS (
      SELECT p.id, i.channel, i.crm_id, p.cents, p.cleared_day,
        ROW_NUMBER() OVER (PARTITION BY i.crm_id ORDER BY p.cleared_day, p.id) AS payment_number
      FROM portal_payments p JOIN portal_intake i ON i.id = p.intake_id
      WHERE p.classification IN ('earned','service-only') AND i.crm_id IS NOT NULL
    ), events AS (
      SELECT channel, COUNT(*) AS received, 0 AS qualified, 0 AS held, 0 AS proposed, 0 AS customers, 0 AS collected, 0 AS minutes, 0 AS costs, 0 AS commissions
        FROM portal_intake WHERE received_day BETWEEN ? AND ? GROUP BY channel
      UNION ALL
      SELECT i.channel, 0, COUNT(DISTINCT CASE WHEN c.kind = 'intake-qualified' THEN i.crm_id END),
        COUNT(DISTINCT CASE WHEN c.kind = 'intake-consultation-held' THEN i.crm_id END),
        COUNT(DISTINCT CASE WHEN c.kind = 'intake-proposal-sent' THEN i.crm_id END), 0, 0, 0, 0, 0
        FROM portal_changes c JOIN portal_intake i ON i.id = c.record_id
        WHERE json_extract(c.details, '$[6]') BETWEEN ? AND ? AND c.kind IN ('intake-qualified','intake-consultation-held','intake-proposal-sent') GROUP BY i.channel
      UNION ALL
      SELECT channel, 0, 0, 0, 0, SUM(CASE WHEN payment_number = 1 THEN 1 ELSE 0 END), SUM(cents), 0, 0, 0
        FROM qualifying WHERE cleared_day BETWEEN ? AND ? GROUP BY channel
      UNION ALL
      SELECT channel, 0, 0, 0, 0, 0, 0, SUM(minutes), SUM(cents), 0 FROM portal_campaign_effort WHERE day BETWEEN ? AND ? GROUP BY channel
      UNION ALL
      SELECT i.channel, 0, 0, 0, 0, 0, 0, 0, 0, SUM(e.award_cents)
        FROM portal_earnings e JOIN portal_intake i ON i.id = e.intake_id WHERE e.paid_day BETWEEN ? AND ? GROUP BY i.channel
    ) SELECT channel, SUM(received) AS inquiries, SUM(qualified) AS qualified, SUM(held) AS held, SUM(proposed) AS proposals,
      SUM(customers) AS customers, SUM(collected) AS collected, SUM(minutes) AS minutes, SUM(costs) AS costs, SUM(commissions) AS commissions
      FROM events GROUP BY channel ORDER BY customers DESC, inquiries DESC, channel`, from, today, from, today, from, today, from, today, from, today);
  return `<p class="muted">${h(from)} to ${h(today)} · America/Denver · <a href="?days=7">7 days</a> · <a href="?days=30">30 days</a></p>` +
    panel("Acquisition activity", table(["Channel", "Inquiries", "Qualified", "Consultations held", "Proposals sent", "New paying businesses", "Service cash", "Effort", "Cash spent", "Commissions paid", "Recorded cash / new business"],
      results.map(row => [h(portalChannels[channelValue(row.channel)]), h(row.inquiries), h(row.qualified), h(row.held), h(row.proposals),
        h(row.customers), money(row.collected), h((row.minutes / 60).toFixed(1) + " h"), money(row.costs), money(row.commissions),
        row.customers && row.costs + row.commissions ? money(Math.round((row.costs + row.commissions) / row.customers)) : "—"]),
    "There is no recorded campaign activity in this period.") +
    "<p class=\"muted\">These are period activities from the portal and linked records. Coverage grows as entries are recorded. Website events are reported separately. The cash ratio uses recorded spending plus completed payouts during the period and requires both spending and new paying businesses.</p>") +
    panel("Record campaign effort and expense", form("effort", `<div class="fields">${input("day", "Activity date", { value: today, type: "date", required: true })}
    ${select("channel", "Channel", portalChannels)}
    ${input("minutes", "Time spent in minutes", { value: "0", max: 4, required: true })}
    ${input("amount", "Cash spent (USD)", { value: "0.00", max: 12, required: true })}</div>
    ${textArea("note", "Activity note (optional)", 400)}`, "Save activity"));
}
