import { affiliateCommissions, affiliateInstallments, affiliateTermsVersion } from "./affiliate-program";
import { digest, idPattern, randomToken, type Actor } from "./portal-auth";

export const portalChannels = {
  google: "Google profile / search",
  google_profile: "Google Business Profile link",
  bing: "Bing",
  other_search: "Other search",
  ai_assistant: "AI assistant",
  connected_frontiers: "Connected Frontiers",
  social: "Social media",
  referral: "Other website",
  linkedin: "LinkedIn Services",
  group: "Owner communities",
  alignable: "Alignable",
  nextdoor: "Nextdoor",
  local: "Local networking",
  business_card: "Business card QR",
  partner_link: "Partner website link",
  clutch: "Clutch",
  affiliate: "Affiliate introduction",
  direct: "Direct / unknown",
  other: "Other",
} as const;
export type Channel = keyof typeof portalChannels;

export const portalStages = {
  received: "Received",
  qualified: "Qualified",
  "consultation-booked": "Consultation booked",
  "consultation-held": "Consultation held",
  "consultation-missed": "Consultation missed",
  "proposal-sent": "Proposal sent",
  started: "Service started",
  closed: "Closed",
} as const;

type Term = "monthly" | "six" | "twelve";
type Credit = "received" | "review" | "accepted" | "declined";
type Delivery = "portal" | "sending" | "delivered" | "uncertain" | "failed" | "reconciled";
export type Intake = {
  id: string; affiliate_id: string | null; affiliate_name: string | null;
  source: "website" | "affiliate" | "offline"; channel: Channel; source_method: string;
  supplied_code: string | null; attribution: string; delivery: Delivery; original_json: string | null;
  name: string; email: string; business: string; message: string; permission: string;
  received_at: string; received_day: string; credit: Credit; stage: keyof typeof portalStages;
  stage_ref: string | null; stage_day: string | null; crm_id: string | null; task_id: string | null; partner_note: string;
  plan: string | null; term: Term | null; terms_version: string | null; award_cents: number | null;
  installments: number | null; first_period: string | null; closed_day: string | null; version: number;
};

type SqlValue = string | number | null;
type Form = URLSearchParams;
export { idPattern };
const requestIdPattern = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const affiliateCodePattern = /^RAW-[A-F0-9]{10}$/;
const pageSize = 25;

export class PortalProblem extends Error {
  constructor(public status: number, message: string) { super(message); }
}

const dateFormatter = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Denver", year: "numeric", month: "2-digit", day: "2-digit" });
export function businessDay() {
  const parts = Object.fromEntries(dateFormatter.formatToParts(new Date()).map(part => [part.type, part.value]));
  return parts.year + "-" + parts.month.padStart(2, "0") + "-" + parts.day.padStart(2, "0");
}
const instant = () => new Date().toISOString();
export const normalizeEmail = (s: string) => s.toLowerCase();
export function referralCode(s: string): string | null {
  const code = s.trim().toUpperCase();
  return affiliateCodePattern.test(code) ? code : null;
}
export function channelValue(s: string | null): Channel {
  return s && Object.hasOwn(portalChannels, s) ? s as Channel : "direct";
}

export function statement(db: D1Database, sql: string, ...args: SqlValue[]) {
  return db.prepare(sql).bind(...args);
}
export async function list<T>(db: D1Database, sql: string, ...args: SqlValue[]) {
  return (await statement(db, sql, ...args).all<T>()).results;
}
export function record<T>(db: D1Database, sql: string, ...args: SqlValue[]) {
  return statement(db, sql, ...args).first<T>();
}
export function offset(url: URL) {
  const page = Number(url.searchParams.get("page"));
  return Number.isInteger(page) && page > 1 && page <= 10000 ? (page - 1) * pageSize : 0;
}
export const limit = pageSize + 1;

export function field(form: Form, key: string, max: number, required = false) {
  const values = form.getAll(key);
  const value = (values[0] ?? "").trim();
  if (values.length > 1 || value.length > max || (required && !value)) {
    throw new PortalProblem(400, "Check the required fields and their lengths.");
  }
  return value;
}
function idValue(value: string) {
  if (!idPattern.test(value)) throw new PortalProblem(400, "Enter or choose a valid record ID.");
  return value.toLowerCase();
}
function id(form: Form, key: string) {
  return idValue(field(form, key, 36, true));
}
function version(form: Form) {
  const value = Number(field(form, "version", 10, true));
  if (!Number.isInteger(value) || value < 1) throw new PortalProblem(400, "Reload the record and review your changes.");
  return value;
}
export function requestId(value: string) {
  if (!requestIdPattern.test(value)) throw new PortalProblem(400, "Reload the form or try sending it again.");
  return value.toLowerCase();
}
function mutationId(form: Form) {
  return requestId(field(form, "request_id", 36, true));
}
function select<T extends string>(form: Form, key: string, options: readonly T[]) {
  const value = field(form, key, 60, true);
  if (!options.includes(value as T)) throw new PortalProblem(400, "Choose a value from the list.");
  return value as T;
}
function date(form: Form, key: string, required = false, future = false) {
  const value = field(form, key, 10, required);
  if (!value) return null;
  const time = new Date(value + "T00:00:00Z");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(+time)
    || time.toISOString().slice(0, 10) !== value || (!future && value > businessDay())) {
    throw new PortalProblem(400, "Enter a valid date. Completed actions cannot be dated in the future.");
  }
  return value;
}
function billingPeriod(form: Form, key: string) {
  const value = field(form, key, 7, true);
  if (!/^20\d{2}-(0[1-9]|1[0-2])$/.test(value)) throw new PortalProblem(400, "Choose a billing month.");
  return value;
}
function cents(form: Form, key: string, min = 0) {
  const value = field(form, key, 12, true);
  if (!/^\d{1,7}(?:\.\d{1,2})?$/.test(value)) throw new PortalProblem(400, "Enter a dollar amount with up to two decimal places.");
  const [dollars, fraction = ""] = value.split(".");
  const total = Number(dollars) * 100 + Number(fraction.padEnd(2, "0"));
  if (total < min) throw new PortalProblem(400, "Enter a positive payment amount.");
  return total;
}

function owner(actor: Actor) {
  if (actor.role !== "owner") throw new PortalProblem(404, "This record is unavailable.");
  return actor.identity.subject;
}
function activeAffiliate(actor: Actor) {
  if (actor.role !== "affiliate" || actor.affiliate.status !== "approved" || actor.affiliate.access_revoked) {
    throw new PortalProblem(403, "Your enrollment must be active to submit this.");
  }
  return actor.affiliate.id;
}

async function repeat(db: D1Database, table: "portal_intake" | "portal_affiliates" | "portal_payments" | "portal_payouts" | "portal_messages" | "portal_changes" | "portal_campaign_effort", key: string, hash: string) {
  const prior = await record<{ request_hash: string }>(db, "SELECT request_hash FROM " + table + " WHERE id = ?", key);
  if (prior && prior.request_hash !== hash) throw new PortalProblem(409, "This request was already used with different values. Reload the form before submitting a new request.");
  return !!prior;
}

export async function change(db: D1Database, actorId: string, key: string, kind: string, target: string, details: SqlValue[], sql: string, values: SqlValue[]) {
  const detail = JSON.stringify(details);
  const hash = await digest(JSON.stringify([actorId, kind, target, detail]));
  const [changed] = await db.batch([
    statement(db, sql + " AND NOT EXISTS (SELECT 1 FROM portal_changes WHERE id = ?)", ...values, key),
    statement(db, `INSERT INTO portal_changes (id, actor, kind, record_id, details, request_hash, added_at)
      SELECT ?, ?, ?, ?, ?, ?, ? WHERE changes() = 1`, key, actorId, kind, target, detail, hash, instant()),
  ]);
  if (changed.meta.changes !== 1 && !await repeat(db, "portal_changes", key, hash)) {
    throw new PortalProblem(409, "This record changed or can no longer be updated. Reload it and review the current details.");
  }
}

export async function applyForAffiliate(db: D1Database, actor: Actor, form: Form) {
  if (actor.role === "owner" || actor.role === "owner-setup") throw new PortalProblem(403, "This account is reserved for the RAW owner.");
  const key = mutationId(form);
  const name = field(form, "name", 100, true);
  const note = field(form, "note", 800);
  if (field(form, "terms", 20) !== affiliateTermsVersion) {
    throw new PortalProblem(400, "Read and agree to the current referral partner terms to apply.");
  }
  const { issuer, subject, email } = actor.identity;
  const hash = await digest(JSON.stringify([issuer, subject, name, note, affiliateTermsVersion]));
  if (await repeat(db, "portal_affiliates", key, hash)) return;
  if (actor.role !== "applicant") throw new PortalProblem(409, "This Google account already has an application. Open Overview to see its status.");
  const timestamp = instant();
  const result = await statement(db, `INSERT INTO portal_affiliates
    (id, issuer, subject, email, name, note, terms_version, applied_at, updated_at, request_hash)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING`,
  key, issuer, subject, email, name, note, affiliateTermsVersion, timestamp, timestamp, hash).run();
  if (!result.meta.changes && !await repeat(db, "portal_affiliates", key, hash)) {
    throw new PortalProblem(409, "This Google account already has an application. Open Overview to see its status.");
  }
}

export async function reviewAffiliate(db: D1Database, actor: Actor, form: Form) {
  const subject = owner(actor);
  const target = id(form, "id");
  const before = version(form);
  const next = select(form, "status", ["approved", "suspended", "ended"] as const);
  const note = field(form, "note", 800, true);
  if (next === "approved" && field(form, "written", 3) !== "yes") {
    throw new PortalProblem(400, "Confirm the enrollment and payout arrangements in writing before activating referrals.");
  }

  for (let attempt = 0; attempt < 3; attempt++) {
    const code = "RAW-" + randomToken().slice(0, 10).toUpperCase();
    try {
      await change(db, subject, mutationId(form), "participation", target, [before, next, note],
        `UPDATE portal_affiliates SET status = ?, code = CASE WHEN ? = 'approved' THEN COALESCE(code, ?) ELSE code END,
        version = version + 1, updated_at = ? WHERE id = ? AND version = ? AND status != ?`,
        [next, next, code, instant(), target, before, next]);
      return;
    } catch (error) {
      if (!(error instanceof Error) || !error.message.includes("portal_affiliates.code")) throw error;
    }
  }
  throw new PortalProblem(503, "A referral code could not be issued. Try the same approval again.");
}

export async function setAffiliateAccess(db: D1Database, actor: Actor, form: Form) {
  const subject = owner(actor);
  const target = id(form, "id");
  const revision = version(form);
  const revoke = select(form, "access", ["revoke", "restore"] as const) === "revoke" ? 1 : 0;
  const reason = field(form, "note", 800, true);
  await change(db, subject, mutationId(form), "sign-in-access", target, [revision, revoke, reason],
    "UPDATE portal_affiliates SET access_revoked = ?, updated_at = ?, version = version + 1 WHERE id = ? AND version = ? AND access_revoked != ?",
    [revoke, instant(), target, revision, revoke]);
}

export async function reconcileInquiryDelivery(db: D1Database, actor: Actor, form: Form) {
  const subject = owner(actor);
  const target = id(form, "id");
  const revision = version(form);
  const reason = field(form, "note", 800, true);
  await change(db, subject, mutationId(form), "delivery-reconciled", target, [revision, reason],
    `UPDATE portal_intake SET delivery = 'reconciled', version = version + 1 WHERE id = ? AND version = ?
      AND source = 'website' AND delivery IN ('portal','sending','uncertain','failed')
      AND (delivery_started_at IS NULL OR julianday(delivery_started_at) < julianday('now', '-1 minute'))`,
    [target, revision]);
}

type NewIntake = {
  key: string; source: Intake["source"]; channel: Channel; method: string;
  code: string | null; reportedCode: string | null; affiliate: string | null; principal: string;
  name: string; email: string; business: string; message: string; permission: string;
  original: string | null; delivery: Delivery;
};

async function receive(db: D1Database, data: NewIntake) {
  // Keep the pre-attribution request identity across rollouts. The original website
  // payload still includes the measured source, and explicit source links retain their channel.
  const request = data.source !== "website" ? data
    : data.method === "website source (unverified)" ? { ...data, channel: "direct", method: "unknown" }
    : data.method === "website source link" ? { ...data, method: "prospect supplied" }
    : data;
  const hash = await digest(JSON.stringify(request));
  const result = await statement(db, `INSERT INTO portal_intake (
      id, affiliate_id, source, channel, source_method, supplied_code, attribution, name, email, business, message,
      permission, original_json, received_at, received_day, request_hash, delivery
    ) SELECT ?, a.id, ?, CASE WHEN q.channel = 'direct' AND a.id IS NOT NULL THEN 'affiliate' ELSE q.channel END,
      CASE WHEN q.channel = 'direct' AND a.id IS NOT NULL THEN 'recorded introduction' ELSE q.method END, ?,
      CASE WHEN a.id IS NOT NULL THEN 'attributed' WHEN ? IS NOT NULL THEN 'check-code' ELSE 'none' END,
      ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
    FROM (SELECT ? AS channel, ? AS method) q LEFT JOIN portal_affiliates a ON a.status = 'approved' AND a.access_revoked = 0 AND (a.id = ? OR a.code = ?)
    WHERE ? IS NULL OR a.id = ? ON CONFLICT(id) DO NOTHING`,
  data.key, data.source, data.reportedCode, data.reportedCode, data.name, data.email,
  data.business, data.message, data.permission, data.original, instant(), businessDay(), hash, data.delivery,
  data.channel, data.method, data.affiliate, data.code, data.affiliate, data.affiliate).run();
  if (!result.meta.changes && !await repeat(db, "portal_intake", data.key, hash)) {
    throw new PortalProblem(403, "This partner cannot submit referrals right now.");
  }
}

export async function receiveWebsiteInquiry(db: D1Database, payload: { name: string; email: string; organization: string; message: string }, key: string, rawCode: string, channel: Channel, method: string) {
  await receive(db, {
    key: requestId(key), source: "website", channel, method, code: referralCode(rawCode), reportedCode: rawCode || null,
    affiliate: null, principal: "", name: payload.name, email: normalizeEmail(payload.email), business: payload.organization,
    message: payload.message, permission: "Prospect submitted the website inquiry and consented to a reply.",
    original: JSON.stringify(payload), delivery: "portal",
  });
}

export async function submitReferral(db: D1Database, actor: Actor, form: Form, offline: boolean) {
  const principal = offline ? owner(actor) : actor.identity.subject;
  const affiliate = offline ? id(form, "affiliate") : activeAffiliate(actor);
  const name = field(form, "name", 100, true);
  const business = field(form, "business", 150, true);
  const email = normalizeEmail(field(form, "email", 254, true));
  const message = field(form, "message", 1600, true);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || field(form, "permission", 3) !== "yes") {
    throw new PortalProblem(400, "Enter a valid email and confirm the business agreed to this introduction.");
  }
  const original = offline ? field(form, "evidence", 500, true) : null;
  const key = mutationId(form);
  await receive(db, { key, source: offline ? "offline" : "affiliate", channel: "affiliate", method: "recorded introduction",
    code: null, reportedCode: null, affiliate, principal, name, email, business, message,
    permission: offline ? "Owner recorded a permission-based introduction." : "Partner confirmed the prospect agreed to the introduction.",
    original, delivery: "portal",
  });
  return key;
}

const reviewStages = Object.keys(portalStages) as (keyof typeof portalStages)[];
const credits = ["received", "review", "accepted", "declined"] as const;

export async function reviewIntake(db: D1Database, actor: Actor, form: Form) {
  const subject = owner(actor);
  const target = id(form, "id");
  const inputVersion = version(form);
  const key = mutationId(form);
  const auditNote = field(form, "note", 800, true);
  const partnerNote = field(form, "partner_note", 700);
  const credit = select(form, "credit", credits);
  const stage = select(form, "stage", reviewStages);
  const lastStage = select(form, "previous_stage", reviewStages);
  const crmInput = field(form, "crm", 36);
  const taskInput = field(form, "task", 36);
  const crm = crmInput ? idValue(crmInput) : null;
  const task = taskInput ? idValue(taskInput) : null;
  const stageRef = field(form, "stage_ref", 200);
  const original = await record<Intake>(db, "SELECT * FROM portal_intake WHERE id = ?", target);
  if (!original) throw new PortalProblem(404, "This record is unavailable.");
  const approved = credit === "accepted";

  if (original.credit === "accepted" && (crm !== original.crm_id || !approved)) {
    throw new PortalProblem(409, "Use Correct accepted credit to reopen credit before changing the credited customer.");
  }
  if (crm !== original.crm_id && await record(db, "SELECT id FROM portal_payments WHERE intake_id = ? LIMIT 1", target)) {
    throw new PortalProblem(409, "The linked customer is retained because its payment evidence already exists.");
  }
  if (approved && (!original.affiliate_id || !crm || (original.credit !== "accepted" && field(form, "checked", 3) !== "yes"))) {
    throw new PortalProblem(400, "Confirm the first eligible introduction and link the existing or newly created CF customer record.");
  }
  if (stage !== "received" && stage !== "closed" && (!crm || !stageRef)) {
    throw new PortalProblem(400, "Link the CF customer and enter the evidence for this milestone.");
  }

  const settingBasis = approved && !original.plan && ["plan", "term", "period"].some(name => form.get(name));
  const plan = original.plan ?? (settingBasis ? select(form, "plan", affiliateCommissions.map(rate => rate.plan)) : null);
  const term = original.term ?? (settingBasis ? select(form, "term", ["monthly", "six", "twelve"] as const) : null);
  const period = original.first_period ?? (settingBasis ? billingPeriod(form, "period") : null);
  const rate = affiliateCommissions.find(item => item.plan === plan);
  const award = original.award_cents ?? rate?.totalCents ?? null;
  const installments = original.installments ?? (plan ? affiliateInstallments : null);
  const termsVersion = original.terms_version ?? (plan ? affiliateTermsVersion : null);
  const closed = stage === "closed" ? original.closed_day ?? date(form, "closed_day", true) : null;
  if (original.closed_day && stage !== "closed") {
    throw new PortalProblem(409, "Closure is retained. Review a reactivation with Chris before setting new payment terms.");
  }
  const channelInput = field(form, "channel", 20);
  const channel = channelInput ? channelValue(channelInput) : original.channel;
  const method = channel === original.channel ? original.source_method : "owner verified";
  const changedStage = stage !== lastStage;
  const stageDay = changedStage && stage !== "received" ? date(form, "stage_day", true) : original.stage_day;
  const details = [inputVersion, credit, stage, crm, task, stageRef, changedStage ? stageDay : null, partnerNote, plan, term, period, closed, channel, auditNote];
  try {
    await change(db, subject, key, changedStage ? "intake-" + stage : "intake-updated", target, details, `UPDATE portal_intake SET
      credit = ?, stage = ?, crm_id = ?, task_id = ?, stage_ref = ?, stage_day = ?, partner_note = ?, plan = ?, term = ?,
      first_period = ?, award_cents = ?, installments = ?, terms_version = ?, closed_day = ?, channel = ?, source_method = ?,
      version = version + 1 WHERE id = ? AND version = ? AND stage = ?
        AND (crm_id IS ? OR NOT EXISTS (SELECT 1 FROM portal_payments WHERE intake_id = ?))`,
    [credit, stage, crm, task, stageRef || null, stageDay, partnerNote, plan, term, period, award, installments, termsVersion, closed,
      channel, method, target, inputVersion, lastStage, crm, target]);
  } catch (error) {
    if (error instanceof Error && error.message.includes("portal_intake.crm_id")) {
      throw new PortalProblem(409, "That CF customer already has accepted credit. Review the competing introductions before continuing.");
    }
    throw error;
  }
}

export async function correctCredit(db: D1Database, actor: Actor, form: Form) {
  const subject = owner(actor);
  const target = id(form, "id");
  const revision = version(form);
  const note = field(form, "note", 800, true);
  const previous = await record<Intake>(db, "SELECT * FROM portal_intake WHERE id = ?", target);
  if (!previous) throw new PortalProblem(404, "This record is unavailable.");
  await change(db, subject, mutationId(form), "credit-reopened", target,
    [revision, note], `UPDATE portal_intake SET credit = 'review', plan = NULL, term = NULL, first_period = NULL,
      installments = NULL, award_cents = NULL, terms_version = NULL, version = version + 1
      WHERE id = ? AND version = ? AND credit = 'accepted'
        AND NOT EXISTS (SELECT 1 FROM portal_payments WHERE intake_id = ?)`,
    [target, revision, target]);
}

export async function addQuestion(db: D1Database, actor: Actor, form: Form, newThread: boolean) {
  if (newThread && actor.role !== "affiliate") throw new PortalProblem(404, "This conversation is unavailable.");
  const from = actor.role === "owner" ? "owner" : "affiliate";
  const affiliate = from === "owner" ? null : activeAffiliate(actor);
  const key = mutationId(form);
  const thread = newThread ? key : id(form, "id");
  const title = newThread ? field(form, "title", 120, true) : "";
  const referral = newThread ? field(form, "referral", 36) : "";
  const intake = referral ? idValue(referral) : null;
  const body = field(form, "body", 2200, true);
  const timestamp = instant();
  const hash = await digest(JSON.stringify([actor.identity.subject, from, thread, title, intake, body]));
  const additions: D1PreparedStatement[] = [];
  if (newThread) {
    additions.push(statement(db, `INSERT INTO portal_threads (id, affiliate_id, intake_id, title, updated_at, last_sender)
      SELECT ?, a.id, ?, ?, ?, 'affiliate' FROM portal_affiliates a WHERE a.id = ? AND a.status = 'approved' AND a.access_revoked = 0
        AND (? IS NULL OR EXISTS (SELECT 1 FROM portal_intake WHERE id = ? AND affiliate_id = a.id))
        AND NOT EXISTS (SELECT 1 FROM portal_messages WHERE id = ?)
      ON CONFLICT(id) DO NOTHING`, thread, intake, title, timestamp, affiliate, intake, intake, key));
  }
  additions.push(statement(db, `INSERT INTO portal_messages (id, thread_id, sender, author, body, added_at, request_hash)
    SELECT ?, t.id, ?, ?, ?, ?, ? FROM portal_threads t WHERE t.id = ? AND
      (? = 'owner' OR EXISTS (SELECT 1 FROM portal_affiliates a WHERE a.id = t.affiliate_id AND a.id = ? AND a.status = 'approved' AND a.access_revoked = 0))
    ON CONFLICT(id) DO NOTHING`, key, from, actor.identity.subject, body, timestamp, hash, thread, from, affiliate));
  const result = (await db.batch(additions)).at(-1);
  if (!result?.meta.changes && !await repeat(db, "portal_messages", key, hash)) {
    throw new PortalProblem(404, "This conversation or linked referral is unavailable.");
  }
  return thread;
}

export async function recordPayment(db: D1Database, actor: Actor, form: Form) {
  const subject = owner(actor);
  const key = mutationId(form);
  const target = id(form, "id");
  const reference = field(form, "reference", 120, true);
  const plan = field(form, "plan", 60, true);
  const term = select(form, "term", ["monthly", "six", "twelve"] as const);
  const period = billingPeriod(form, "period");
  const amount = cents(form, "amount");
  const cleared = date(form, "cleared", true)!;
  const due = date(form, "due", false, true);
  const type = select(form, "evidence", ["service", "setup", "review"] as const);
  const note = field(form, "note", 800);
  if (type === "service" && (field(form, "confirmed", 3) !== "yes" || !amount)) {
    throw new PortalProblem(400, "Confirm the full eligible service amount cleared and check the billing period and date.");
  }
  if (due && due < cleared) throw new PortalProblem(400, "An agreed payout date must be on or after the payment cleared.");
  if (type === "review" && !note) throw new PortalProblem(400, "Describe the specific exception that needs review.");
  const hash = await digest(JSON.stringify([subject, target, reference, plan, term, period, amount, cleared, due, type, note]));
  if (await repeat(db, "portal_payments", key, hash)) return;
  const referral = await record<Intake>(db, "SELECT credit, plan, term, first_period, closed_day FROM portal_intake WHERE id = ?", target);
  if (!referral) throw new PortalProblem(404, "This record is unavailable.");
  if (type === "service" && referral.credit === "accepted") {
    if (!referral.plan || !referral.term || !referral.first_period) {
      throw new PortalProblem(409, "Save the agreed commission tier, billing term and first eligible month on this referral before verifying the service payment.");
    }
    if (plan !== referral.plan || term !== referral.term || period < referral.first_period || (referral.closed_day && cleared >= referral.closed_day)) {
      throw new PortalProblem(400, "Check the accepted plan, billing term and dates. Choose Exception for a genuine change that requires review.");
    }
  }
  const matchesBasis = `accepted_term = term AND accepted_plan = plan AND (closed_day IS NULL OR cleared < closed_day)
    AND period >= first_period`;
  const earningRule = `type = 'service' AND credit = 'accepted' AND (${matchesBasis})
    AND period <= strftime('%Y-%m', date(first_period || '-01', CASE WHEN term = 'monthly' THEN '+' || (installments - 1) || ' months' ELSE '+0 months' END))`;
  try {
    const result = await statement(db, `INSERT INTO portal_payments
      (id, intake_id, reference, period, term, plan, cents, cleared_day, classification, award_cents, due_day, note, verified_by, verified_at, request_hash)
      SELECT ?, intake_id, ?, period, term, plan, ?, cleared,
        CASE WHEN ${earningRule} THEN 'earned' WHEN type = 'setup' THEN 'excluded'
          WHEN type = 'service' AND (credit != 'accepted' OR (${matchesBasis})) THEN 'service-only' ELSE 'review' END,
        CASE WHEN ${earningRule} THEN CASE WHEN term = 'monthly' THEN award / installments ELSE award END ELSE 0 END,
        CASE WHEN ${earningRule} THEN ? ELSE NULL END, ?, ?, ?, ? FROM (
        SELECT i.id AS intake_id, i.plan AS accepted_plan, i.term AS accepted_term, i.award_cents AS award,
          i.credit, i.installments, i.first_period, i.closed_day, ? AS plan, ? AS term, ? AS period, ? AS cleared, ? AS type
        FROM portal_intake i WHERE i.id = ? AND i.crm_id IS NOT NULL AND (i.affiliate_id IS NULL OR i.credit IN ('accepted','declined'))
          AND (? != 'service' OR i.credit != 'accepted' OR (i.plan = ? AND i.term = ? AND i.first_period <= ?
            AND (i.closed_day IS NULL OR i.closed_day > ?)))
      ) WHERE 1 ON CONFLICT(id) DO NOTHING`, key, reference, amount, due, note, subject, instant(), hash, plan, term, period,
    cleared, type, target, type, plan, term, period, cleared).run();
    if (!result.meta.changes && !await repeat(db, "portal_payments", key, hash)) {
      throw new PortalProblem(409, "Link the CF customer and finish the referral credit decision before recording its payment.");
    }
  } catch (error) {
    if (!(error instanceof Error) || !error.message.includes("UNIQUE constraint failed")) throw error;
    if (await repeat(db, "portal_payments", key, hash)) return;
    throw new PortalProblem(409, "This payment reference or qualifying month already has a receipt. Review the saved evidence.");
  }
}

export async function updateDueDate(db: D1Database, actor: Actor, form: Form) {
  const subject = owner(actor);
  const target = id(form, "id");
  const prior = date(form, "prior", false, true);
  const due = date(form, "due", false, true);
  const evidence = field(form, "note", 800, true);
  const payment = await record<{ cleared_day: string }>(db, "SELECT cleared_day FROM portal_payments WHERE id = ?", target);
  if (!payment) throw new PortalProblem(404, "This record is unavailable.");
  if (due && due < payment.cleared_day) throw new PortalProblem(400, "An agreed payout date must be on or after the payment cleared.");
  await change(db, subject, mutationId(form), "payout-date", target, [prior, due, evidence],
    `UPDATE portal_payments SET due_day = ? WHERE id = ? AND classification = 'earned' AND due_day IS ?
      AND NOT EXISTS (SELECT 1 FROM portal_payout_items WHERE payment_id = ?)`, [due, target, prior, target]);
}

export async function resolvePayment(db: D1Database, actor: Actor, form: Form) {
  const subject = owner(actor);
  const target = id(form, "id");
  const treatment = field(form, "resolution", 800, true);
  await change(db, subject, mutationId(form), "payment-review", target, [treatment],
    "UPDATE portal_payments SET resolution = ? WHERE id = ? AND classification = 'review' AND resolution IS NULL",
    [treatment, target]);
}

export async function recordPayout(db: D1Database, actor: Actor, form: Form) {
  const subject = owner(actor);
  const key = mutationId(form);
  const affiliate = id(form, "affiliate");
  const paymentKeys = [...new Set(form.getAll("payment").map(idValue))].sort();
  if (!paymentKeys.length || paymentKeys.length > 30) throw new PortalProblem(400, "Select between one and 30 unpaid earnings.");
  const reference = field(form, "reference", 120, true);
  const day = date(form, "paid", true)!;
  const amount = cents(form, "amount", 1);
  const hash = await digest(JSON.stringify([subject, affiliate, paymentKeys, reference, day, amount]));
  if (await repeat(db, "portal_payouts", key, hash)) return;
  const slots = paymentKeys.map(() => "?").join(", ");
  try {
    const [created] = await db.batch([
      statement(db, `INSERT INTO portal_payouts (id, affiliate_id, reference, paid_day, cents, recorded_by, recorded_at, request_hash)
        SELECT ?, ?, ?, ?, SUM(award_cents), ?, ?, ? FROM portal_earnings
        WHERE affiliate_id = ? AND payout_id IS NULL AND cleared_day <= ? AND id IN (${slots})
        HAVING COUNT(*) = ? AND SUM(award_cents) = ?`,
      key, affiliate, reference, day, subject, instant(), hash, affiliate, day, ...paymentKeys, paymentKeys.length, amount),
      statement(db, `INSERT INTO portal_payout_items (payment_id, payout_id)
        SELECT id, ? FROM portal_earnings WHERE id IN (${slots}) AND changes() = 1`, key, ...paymentKeys),
    ]);
    if (!created.meta.changes && !await repeat(db, "portal_payouts", key, hash)) {
      throw new PortalProblem(409, "Confirm the amount, completion date and currently unpaid earnings. Reload this page to see recent payouts.");
    }
  } catch (error) {
    if (!(error instanceof Error) || !error.message.includes("UNIQUE constraint failed")) throw error;
    if (await repeat(db, "portal_payouts", key, hash)) return;
    throw new PortalProblem(409, "That transfer reference or an earning was already recorded. Review saved payouts.");
  }
}

export async function recordEffort(db: D1Database, actor: Actor, form: Form) {
  const subject = owner(actor);
  const key = mutationId(form);
  const day = date(form, "day", true)!;
  const channel = select(form, "channel", Object.keys(portalChannels));
  const minutes = Number(field(form, "minutes", 4, true));
  const paid = cents(form, "amount");
  const note = field(form, "note", 400);
  if (!Number.isInteger(minutes) || minutes < 0 || minutes > 1440 || (!minutes && !paid)) {
    throw new PortalProblem(400, "Enter minutes worked or acquisition expense for this activity.");
  }
  const hash = await digest(JSON.stringify([subject, day, channel, minutes, paid, note]));
  const result = await statement(db, `INSERT INTO portal_campaign_effort (id, day, channel, minutes, cents, note, recorded_by, request_hash)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(id) DO NOTHING`, key, day, channel, minutes, paid, note, subject, hash).run();
  if (!result.meta.changes) await repeat(db, "portal_campaign_effort", key, hash);
}
