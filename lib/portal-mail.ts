import { record, statement } from "./portal-store";

export type PortalMailEnv = {
  RAW_AFFILIATE_PORTAL?: D1Database;
  ANALYTICS_OWNER_EMAIL?: string;
  RAW_PORTAL_MAIL_FROM?: string;
  RAW_PORTAL_RESEND_KEY?: string;
};

const portal = "https://randallautomationworks.com/portal";
const claimSeconds = 120;
// Resend keeps idempotency keys for 24 hours. Allow time for clock and transport delays.
const retryWindow = 23 * 3600;
const messages = {
  application: ["New affiliate application", "An affiliate application is ready for your review.", "Review application"],
  approval: ["Your RAW affiliate application was approved", "Chris approved your application to the Randall Automation Works referral program.", "Open your affiliate workspace"],
  question: ["An affiliate sent you a message", "An affiliate wrote to you in Ask Chris.", "Read the conversation"],
  reply: ["Chris replied to your question", "Chris has replied to your conversation in the RAW affiliate portal.", "Read Chris’s reply"],
} as const;
type Mail = { event_key: string; kind: keyof typeof messages; affiliate_id: string; thread_id: string | null;
  attempts: number; first_attempt_at: number };

async function deliver(db: D1Database, env: Required<PortalMailEnv>, mail: Mail, now: number) {
  // attempts is the lease generation: a slow worker cannot overwrite a recovered claim.
  const finish = (state: string, issue: string | null, next = now, providerId: string | null = null) =>
    statement(db, `UPDATE portal_mail SET state = ?, issue = ?, available_at = ?, provider_id = ?
      WHERE event_key = ? AND state = 'sending' AND attempts = ?`, state, issue, next, providerId, mail.event_key, mail.attempts).run();
  if (now - mail.first_attempt_at >= retryWindow) {
    await finish("review", "Check provider history before resending");
    return;
  }
  const ownerDestination = mail.kind === "application" || mail.kind === "question";
  const partner = await record<{ email: string; status: string; access_revoked: number }>(db,
    "SELECT email, status, access_revoked FROM portal_affiliates WHERE id = ?", mail.affiliate_id);
  if (!partner || (!ownerDestination && (partner.status !== "approved" || partner.access_revoked))) {
    await finish("skipped", "Partner no longer has active access");
    return;
  }
  const [subject, intro, action] = messages[mail.kind];
  const link = mail.thread_id ? portal + "/questions/" + mail.thread_id
    : mail.kind === "application" ? portal + "/affiliates/" + mail.affiliate_id : portal;
  const message = { from: env.RAW_PORTAL_MAIL_FROM, to: [ownerDestination ? env.ANALYTICS_OWNER_EMAIL : partner.email],
    subject: "RAW · " + subject, text: intro + "\n\n" + action + "\n" + link + "\n\nRandall Automation Works",
    html: `<p>${intro}</p><p><a href="${link}">${action}</a></p><p>Randall Automation Works</p>` };
  let issue = "Provider response unavailable";
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST", redirect: "manual", signal: AbortSignal.timeout(10000),
      headers: { Authorization: "Bearer " + env.RAW_PORTAL_RESEND_KEY, "Content-Type": "application/json",
        "Idempotency-Key": "raw-portal/" + mail.event_key }, body: JSON.stringify(message),
    });
    if (response.ok) {
      const receipt: { id?: string } = await response.json();
      if (typeof receipt.id === "string" && receipt.id.length > 0 && receipt.id.length <= 128) {
        await finish("accepted", null, now, receipt.id);
        return;
      }
    } else {
      issue = "Email provider HTTP " + response.status;
      if (response.status < 500 && ![408, 409, 429].includes(response.status)) {
        await finish("review", issue);
        return;
      }
    }
  } catch {
    // The provider might have accepted the email. Retry only with the original event key.
  }
  const delay = Math.min(3600, 60 * 2 ** Math.min(mail.attempts - 1, 6));
  await finish("pending", issue, now + delay);
}

export async function deliverPortalMail(env: PortalMailEnv) {
  const db = env.RAW_AFFILIATE_PORTAL;
  if (!db || !env.RAW_PORTAL_RESEND_KEY || !env.RAW_PORTAL_MAIL_FROM || !env.ANALYTICS_OWNER_EMAIL) return;
  for (let i = 0; i < 5; i++) {
    const now = Math.floor(Date.now() / 1000);
    const mail = await record<Mail>(db, `UPDATE portal_mail SET state = 'sending', available_at = ?,
        attempts = attempts + 1, first_attempt_at = COALESCE(first_attempt_at, ?)
      WHERE event_key = (SELECT event_key FROM portal_mail WHERE state IN ('pending','sending') AND available_at <= ?
        ORDER BY available_at, rowid LIMIT 1)
      RETURNING event_key, kind, affiliate_id, thread_id, attempts, first_attempt_at`, now + claimSeconds, now, now);
    if (!mail) break;
    await deliver(db, env as Required<PortalMailEnv>, mail, now);
  }
}
