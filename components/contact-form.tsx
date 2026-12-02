"use client";

import { FormEvent, useEffect, useRef, useState } from "react";

import { contactServiceOptions, contactServiceValue } from "../lib/contact-services";
import { recordGoogleEvent } from "../lib/google-analytics";
import { marketingContext, recordMarketingEvent } from "../lib/marketing-client";
import { marketingCampaign } from "../lib/marketing-events";

const FORM_ENDPOINT = "https://formspree.io/f/mpqvpoza";

export function ContactForm() {
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");

  const inFlight = useRef(false);
  const serviceRef = useRef<HTMLSelectElement>(null);
  useEffect(() => {
    const choice = contactServiceValue(window.location.search);
    if (serviceRef.current && choice) serviceRef.current.value = choice;
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (inFlight.current || !form.reportValidity()) return;
    inFlight.current = true;

    setStatus("submitting");

    try {
      const data = new FormData(form);
      const context = marketingContext();
      if (context) {
        data.set("website_landing_page", context.landing);
        data.set("website_source", context.channel);
        data.set("website_service_link", marketingCampaign(window.location.search));
      }
      const response = await fetch(FORM_ENDPOINT, {
        method: "POST",
        body: data,
        headers: { Accept: "application/json" },
      });

      if (!response.ok) throw new Error("Form submission failed");

      recordMarketingEvent("inquiry_success");
      recordGoogleEvent("generate_lead");
      form.reset();
      setStatus("success");
    } catch {
      setStatus("error");
    } finally {
      inFlight.current = false;
    }
  }

  return (
    <form className="contact-form" onSubmit={handleSubmit} aria-describedby="form-note">
      <input type="hidden" name="_subject" value="New Randall Automation Works website inquiry" />
      <label className="form-honeypot" aria-hidden="true">
        Leave this field empty
        <input name="_gotcha" tabIndex={-1} autoComplete="off" />
      </label>
      <div className="form-row">
        <label>
          <span>Name <span aria-hidden="true">*</span></span>
          <input name="name" autoComplete="name" required />
        </label>
        <label>
          Organization
          <input name="organization" autoComplete="organization" />
        </label>
      </div>
      <div className="form-row">
        <label>
          <span>Email <span aria-hidden="true">*</span></span>
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label>
          Phone
          <input name="phone" type="tel" autoComplete="tel" />
        </label>
      </div>
      <div className="form-row">
        <label>
          What kind of help do you need?
          <select name="service" ref={serviceRef} defaultValue="">
            <option value="" disabled>Select a service</option>
            {contactServiceOptions.map((service) => (
              <option key={service.value} value={service.value}>{service.label}</option>
            ))}
          </select>
        </label>
        <label>
          Location
          <select name="location" defaultValue="Western Colorado">
            <option>Western Colorado</option>
            <option>Elsewhere in Colorado</option>
            <option>Outside Colorado</option>
          </select>
        </label>
      </div>
      <label>
        <span>Tell us what you need help with <span aria-hidden="true">*</span></span>
        <textarea name="message" rows={6} required placeholder="Describe the computer, email, software or other problem—or what you would like AI to help with. Include the tools you use and any timing needs." />
      </label>
      <label className="consent">
        <input name="consent" type="checkbox" required />
        <span>I agree that the information provided may be used to respond to this inquiry. Please do not include passwords, protected records or sensitive operational data.</span>
      </label>
      <button className="button button-primary" type="submit" disabled={status === "submitting"}>
        {status === "submitting" ? "Sending…" : "Send message"}
      </button>
      <p id="form-note" className="form-note">
        Chris will review your message and discuss the work and timing with you. You can also contact Chris directly by email or phone.
      </p>
      {status === "success" && (
        <p className="form-status" role="status">Thank you—your message was submitted successfully. Chris will follow up as soon as practical.</p>
      )}
      {status === "error" && (
        <p className="form-status form-status-error" role="alert">
          The message could not be sent. Please email <a href="mailto:chris@randallautomationworks.com">chris@randallautomationworks.com</a> or call <a href="tel:+19707872161">(970) 787-2161</a>.
        </p>
      )}
    </form>
  );
}
