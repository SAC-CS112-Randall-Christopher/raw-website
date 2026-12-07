"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { affiliateApplicationPath, affiliateTermsVersion } from "../lib/affiliate-program";

const subscribe = () => () => {};
const emailLink = "mailto:chris@randallautomationworks.com";
const fallbackError = "Your application could not be sent. Please try again.";

export function AffiliateApplicationForm() {
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "complete" | "error">("idle");
  const [errorText, setErrorText] = useState("");
  const resultRef = useRef<HTMLParagraphElement>(null);
  const inFlight = useRef(false);
  const sent = useRef(false);

  useEffect(() => {
    if (status === "success" || status === "complete" || status === "error") resultRef.current?.focus();
  }, [status]);

  async function sendApplication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!ready || inFlight.current || sent.current || !form.reportValidity()) return;
    inFlight.current = true;
    setStatus("submitting");

    try {
      const response = await fetch(affiliateApplicationPath, {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });

      if (response.status === 204) {
        sent.current = true;
        form.reset();
        setStatus("complete");
        return;
      }

      const reply: unknown = await response.json().catch(() => null);
      const data = reply && typeof reply === "object" ? reply : {};
      if (!response.ok || !("ok" in data) || data.ok !== true) {
        setErrorText("error" in data && typeof data.error === "string" ? data.error : fallbackError);
        setStatus("error");
        return;
      }

      sent.current = true;
      form.reset();
      setStatus("success");
    } catch {
      setErrorText(fallbackError);
      setStatus("error");
    } finally {
      inFlight.current = false;
    }
  }

  const finished = status === "success" || status === "complete";
  return (
    <form
      className="contact-form affiliate-form"
      method="post"
      action={affiliateApplicationPath}
      onSubmit={sendApplication}
      aria-labelledby="affiliate-form-heading"
      aria-describedby="affiliate-application-note"
      aria-busy={status === "submitting"}
    >
      <h2 id="affiliate-form-heading">Apply to join</h2>
      <p id="affiliate-application-note" className="form-note">Chris will review your application and confirm enrollment and payout details by email.</p>
      <noscript><p>To apply, turn on JavaScript or <a href={emailLink}>email Chris</a> with your name and confirmation that you accept the terms.</p></noscript>
      <label className="form-honeypot" aria-hidden="true">
        Leave this field empty
        <input name="_gotcha" tabIndex={-1} autoComplete="off" />
      </label>
      <input type="hidden" name="terms_version" value={affiliateTermsVersion} />
      <label>Name <input name="name" autoComplete="name" maxLength={100} required /></label>
      <label>Email <input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
      <label>Business or organization (optional) <input name="organization" autoComplete="organization" maxLength={150} /></label>
      <label>How would you share RAW’s services? (optional)
        <textarea name="message" rows={3} maxLength={1000} aria-describedby="affiliate-message-note" />
      </label>
      <p id="affiliate-message-note" className="form-note">Please leave out prospective customer details.</p>
      <label className="consent">
        <input name="consent" type="checkbox" required />
        <span>I accept the Affiliate Program terms, version {affiliateTermsVersion}, and agree that RAW may use my details to review and respond to my application.</span>
      </label>
      <p className="form-note affiliate-form-links">
        <a href="#program-terms">Read the terms</a>
        <Link href="/privacy">How we use your information</Link>
      </p>
      <button className="button button-primary" type="submit" disabled={!ready || status === "submitting" || finished}>
        {status === "submitting" ? "Submitting…" : status === "success" ? "Application submitted" : "Submit application"}
      </button>
      {status === "success" && <p className="form-status" ref={resultRef} tabIndex={-1} role="status">Your application was submitted. RAW will follow up by email.</p>}
      {status === "complete" && <p className="form-status" ref={resultRef} tabIndex={-1} role="status">For application help, <a href={emailLink}>email Chris</a>.</p>}
      {status === "error" && (
        <p className="form-status form-status-error" ref={resultRef} tabIndex={-1} role="alert">
          {errorText} You can also <a href={emailLink}>email Chris</a> to apply.
        </p>
      )}
    </form>
  );
}
