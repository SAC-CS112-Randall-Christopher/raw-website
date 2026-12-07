"use client";

import { type FormEvent, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { contactLocations, contactServiceOptions, deliveryOptions, engagementOptions, inquirySelection, isOutsideOnSiteArea, needsQuantityQuote, quantityLabel, type InquirySelection } from "../lib/contact-services";
import { monthlyMinimum, monthlyPrice, offerById, offers } from "../lib/service-catalog";
import { recordGoogleEvent } from "../lib/google-analytics";
import { marketingContext, recordMarketingEvent } from "../lib/marketing-client";
import { marketingCampaign } from "../lib/marketing-events";

const empty = inquirySelection(new URLSearchParams());
const serverSearch = () => null;
const browserSearch = () => window.location.search;
function subscribeToLocation(notify: () => void) {
  window.addEventListener("popstate", notify);
  return () => window.removeEventListener("popstate", notify);
}

export function ContactForm() {
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "complete" | "error">("idle");
  const [errorText, setErrorText] = useState("");
  const search = useSyncExternalStore(subscribeToLocation, browserSearch, serverSearch);
  const [draft, setDraft] = useState<{ search: string | null; choice: InquirySelection }>();
  const selection = draft && draft.search === search ? draft.choice : search === null ? empty : inquirySelection(new URLSearchParams(search));
  function setSelection(choice: InquirySelection) { setDraft({ search, choice }); }
  const inFlight = useRef(false);
  const sent = useRef(false);
  const resultRef = useRef<HTMLParagraphElement>(null);
  const selected = offerById(selection.offer);
  const quantityName = selected && quantityLabel(selected);

  useEffect(() => {
    if (status === "success" || status === "complete" || status === "error") resultRef.current?.focus();
  }, [status]);

  function changeOffer(id: string) {
    const offer = offerById(id);
    setSelection(offer
      ? { ...selection, service: offer.service, engagement: "ongoing", offer: offer.id, quantity: "" }
      : { ...selection, offer: "", quantity: "" });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (search === null || inFlight.current || sent.current || !form.reportValidity()) return;
    inFlight.current = true;
    setStatus("submitting");

    try {
      const data = Object.fromEntries(new FormData(form));
      const context = marketingContext();
      if (context) {
        data.website_landing_page = context.landing;
        data.website_source = context.channel;
        data.website_service_link = marketingCampaign(window.location.search);
      }
      const response = await fetch("/api/contact", {
        method: "POST", headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (response.status === 204) {
        sent.current = true;
        form.reset();
        setStatus("complete");
        return;
      }
      const result = await response.json().catch(() => null);
      const reply = result && typeof result === "object" ? result : {};
      if (!response.ok || !("ok" in reply) || reply.ok !== true) {
        setErrorText("error" in reply && typeof reply.error === "string" ? reply.error : "The message could not be sent. Try again.");
        setStatus("error");
        return;
      }

      sent.current = true;
      form.reset();
      setStatus("success");
      recordMarketingEvent("inquiry_success");
      recordGoogleEvent("generate_lead");
    } catch {
      setErrorText("The message could not be sent. Try again.");
      setStatus("error");
    } finally {
      inFlight.current = false;
    }
  }

  return (
    <form id="inquiry" className="contact-form" method="post" action="/api/contact" onSubmit={handleSubmit} aria-describedby="form-note" aria-busy={status === "submitting"}>
      <h2>Send a new inquiry</h2>
      <noscript><p>To send this form, turn on JavaScript, or <a href="mailto:chris@randallautomationworks.com">email Chris</a> or <a href="tel:+19707872161">call (970) 787-2161</a>.</p></noscript>
      <label className="form-honeypot" aria-hidden="true">
        Leave this field empty
        <input name="_gotcha" tabIndex={-1} autoComplete="off" />
      </label>
      <div className="form-row">
        <label><span>Name <span aria-hidden="true">*</span></span><input name="name" autoComplete="name" maxLength={100} required /></label>
        <label>Business or organization (optional)<input name="organization" autoComplete="organization" maxLength={150} /></label>
      </div>
      <div className="form-row">
        <label><span>Email <span aria-hidden="true">*</span></span><input name="email" type="email" autoComplete="email" maxLength={254} required /></label>
        <label>Phone (optional)<input name="phone" type="tel" autoComplete="tel" maxLength={40} /></label>
      </div>
      <div className="form-row">
        <label>
          What kind of help do you need?
          <select name="service" value={selection.service} onChange={event => setSelection({ ...selection, service: event.target.value, offer: "", quantity: "" })}>
            <option value="">Not sure yet</option>
            {contactServiceOptions.map(service => <option key={service.value} value={service.value}>{service.label}</option>)}
          </select>
        </label>
        <label>
          How would you like to work with RAW?
          <select name="engagement" value={selection.engagement} onChange={event => {
            const engagement = event.target.value;
            setSelection({ ...selection, engagement, ...(engagement !== "ongoing" && { offer: "", quantity: "", custom: false }) });
          }}>
            <option value="">Let’s discuss</option>
            {engagementOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
      </div>
      <div className="form-row">
        <label>
          <span>Business location <span aria-hidden="true">*</span></span>
          <select name="location" value={selection.location} required onChange={event => setSelection({ ...selection, location: event.target.value })}>
            <option value="">Choose your location</option>
            {contactLocations.map(location => <option key={location} value={location}>{location === "Outside Colorado" ? "Elsewhere in the U.S. (remote service)" : location}</option>)}
          </select>
        </label>
        <label>
          How would you prefer to get help?
          <select name="delivery" value={selection.delivery} aria-describedby="delivery-note" onChange={event => setSelection({ ...selection, delivery: event.target.value })}>
            {deliveryOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
      </div>
      <p id="delivery-note" className="form-note" aria-live="polite">
        {selection.delivery === "on-site" && isOutsideOnSiteArea(selection.location)
          ? "RAW schedules visits in Western Colorado. Chris can discuss next steps for hands-on work with you or your chosen local technician."
          : "Remote help is available throughout the U.S. RAW schedules on-site visits in Western Colorado."}
      </p>
      <label>
        Package or add-on (optional)
        <select name="offer" value={selection.offer} onChange={event => changeOffer(event.target.value)}>
          <option value="">No package selected</option>
          {offers.map(offer => <option key={offer.id} value={offer.id}>{offer.name}</option>)}
        </select>
      </label>
      {selection.engagement === "ongoing" && <label className="consent">
        <input type="checkbox" name="custom" value="yes" checked={selection.custom} onChange={event => setSelection({ ...selection, custom: event.target.checked })} />
        <span>Request a custom package{selected ? ` based on ${selected.name}` : ""}</span>
      </label>}
      {selection.custom && <p className="inquiry-selection">Tell Chris what you’d like to change. We’ll confirm coverage and quote your custom package.</p>}
      {selected && (
        <div className="inquiry-selection">
          <p id="package-details" aria-live="polite"><strong>{selection.custom ? "Starting package: " : ""}{selected.name}</strong> · {monthlyPrice(selected)}
            {monthlyMinimum(selected) && <> · {monthlyMinimum(selected)}</>}
            {selection.quantity && needsQuantityQuote(selected, Number(selection.quantity)) && <> · We’ll quote the larger scope.</>}
          </p>
          {quantityName && (
            <label>{quantityName} (optional)
              <input name="quantity" type="number" inputMode="numeric" min={selection.custom ? 1 : selected.price.minimum} max={999} step={1}
                value={selection.quantity} aria-describedby="package-details" onChange={event => setSelection({ ...selection, quantity: event.target.value })} />
            </label>
          )}
          <small>Your selection is an inquiry. Service begins after we agree on scope and onboarding.</small>
        </div>
      )}
      <div className="contact-message">
        <label htmlFor="inquiry-message"><span>Tell us what you need help with <span aria-hidden="true">*</span></span></label>
        <p id="message-help" className="form-note">For example, “Our shared mailbox stopped working.” Include your city, state and any preferred times and time zone.</p>
        <textarea id="inquiry-message" name="message" rows={5} maxLength={3500} required aria-describedby="message-help" />
      </div>
      <label className="consent">
        <input name="consent" type="checkbox" required />
        <span>I agree that these details may be used to respond to this inquiry. Please leave out passwords, protected records and sensitive operational information.</span>
      </label>
      <button className="button button-primary" type="submit" disabled={search === null || status === "submitting" || status === "success" || status === "complete"}>
        {status === "submitting" ? "Sending…" : status === "success" ? "Message sent" : "Send inquiry"}
      </button>
      <p id="form-note" className="form-note">Chris will review your inquiry and follow up about the work and timing.</p>
      {status === "success" && <p ref={resultRef} tabIndex={-1} className="form-status" role="status">Thank you. Your inquiry was submitted successfully.</p>}
      {status === "complete" && <p ref={resultRef} tabIndex={-1} className="form-status" role="status">Thank you. For follow-up, use the business contacts on this page.</p>}
      {status === "error" && (
        <p ref={resultRef} tabIndex={-1} className="form-status form-status-error" role="alert">
          {errorText} You can also email <a href="mailto:chris@randallautomationworks.com">Chris</a> or call <a href="tel:+19707872161">(970) 787-2161</a>.
        </p>
      )}
    </form>
  );
}
