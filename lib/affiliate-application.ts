import { affiliateProgramPath, affiliateTermsVersion } from "./affiliate-program";
import { handleWebsiteSubmission, submissionText } from "./website-submission";

function applicationPayload(fields: Record<string, unknown>) {
  const name = submissionText(fields, "name", 100);
  const email = submissionText(fields, "email", 254);
  const organization = submissionText(fields, "organization", 150);
  const message = submissionText(fields, "message", 1_000);
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || fields.consent !== "on" || fields.terms_version !== affiliateTermsVersion) return null;

  return {
    _subject: "New RAW Affiliate Program application",
    inquiry_type: "Affiliate Program application",
    name,
    email,
    ...(organization && { organization }),
    ...(message && { message }),
    affiliate_terms_version: affiliateTermsVersion,
    consent: "Accepted the Affiliate Program terms and agreed to application review",
  };
}

export function handleAffiliateApplication(request: Request) {
  return handleWebsiteSubmission(request, {
    kind: "application",
    page: affiliateProgramPath,
    invalidFields: "Enter your name and email and accept the current affiliate terms. If the terms changed, reload the page.",
    previewUnavailable: "Applications can be sent from the live RAW website.",
    payload: applicationPayload,
  });
}
