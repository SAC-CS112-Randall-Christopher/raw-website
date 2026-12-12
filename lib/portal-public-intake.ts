import { acquisitionCampaigns, contactLinkSources, marketingChannels } from "./marketing-events";
import { PortalProblem, receiveWebsiteInquiry, record, referralCode, requestId, statement } from "./portal-store";
import type { WebsiteIntake } from "./website-submission";

const headers = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" };
const failure = (status: number, error: string) => Response.json({ error }, { status, headers });

export function durableWebsiteIntake(db: D1Database): WebsiteIntake {
  return async (fields, payload, send) => {
    // Retain the submitted values even when email delivery is interrupted. A retry with
    // the same form identity recovers the saved intake and never sends a second email.
    let key: string;
    const suppliedCode = typeof fields.referral_code === "string" ? fields.referral_code.trim().slice(0, 32) : "";
    // Attribution hints are unverified. Only the referral-code lookup can link an affiliate.
    const sourceLink = contactLinkSources.find(value => value === fields.contact_source);
    const campaign = acquisitionCampaigns.find(item => item.name === payload.website_campaign);
    const websiteSource = marketingChannels.find(value => value === payload.website_source);
    const channel = sourceLink ?? (suppliedCode ? "direct" : campaign?.intakeChannel ?? websiteSource ?? "direct");
    try {
      key = requestId(typeof fields.submission_id === "string" ? fields.submission_id : "");
      if (typeof payload.name !== "string" || typeof payload.email !== "string" ||
        typeof payload.organization !== "string" || typeof payload.message !== "string") return failure(400, "Check the inquiry fields.");
      const original = { ...payload, name: payload.name, email: payload.email, organization: payload.organization, message: payload.message };
      const method = sourceLink ? "website source link" : channel === "direct" ? "unknown"
        : campaign ? "website campaign" : "website source (unverified)";
      await receiveWebsiteInquiry(db, original, key, suppliedCode, channel, method);
    } catch (error) {
      if (error instanceof PortalProblem) return failure(error.status, error.message);
      return failure(503, "The website couldn’t confirm that your inquiry was saved. Retry with the same details.");
    }

    let acknowledged = false;
    try {
      const claimed = await record<{ id: string }>(db,
        "UPDATE portal_intake SET delivery = 'sending', delivery_started_at = ? WHERE id = ? AND delivery = 'portal' RETURNING id", new Date().toISOString(), key);
      if (claimed) {
        const result = await send({ ...payload, raw_receipt: key, ...(suppliedCode ? { referral_code: referralCode(suppliedCode) ?? "Unrecognized format" } : {}) });
        acknowledged = result.ok;
        const state = result.ok ? "delivered" : result.status === 429 ? "failed" : "uncertain";
        await statement(db, "UPDATE portal_intake SET delivery = ? WHERE id = ? AND delivery = 'sending'", state, key).run();
      } else {
        const saved = await record<{ delivery: string }>(db, "SELECT delivery FROM portal_intake WHERE id = ?", key);
        acknowledged = saved?.delivery === "delivered";
      }
    } catch {
      // The owner can review the saved intake even if the provider's outcome is unknown.
    }
    return Response.json({ ok: true, providerAcknowledged: acknowledged, codeProvided: Boolean(suppliedCode) }, { headers });
  };
}
