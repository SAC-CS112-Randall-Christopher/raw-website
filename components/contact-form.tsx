"use client";

import { type FormEvent, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { contactLocations, contactServiceOptions, deliveryOptions, engagementOptions, inquirySelection, isOutsideOnSiteArea, type InquirySelection } from "../lib/contact-services";
import { billingTerm, billingTermLabel, billingTerms, launchOffer, monthlyBilling, separateChargeNote } from "../lib/launch-offer";
import { residentialPlans, residentialExtras, residentialSupportScope, corePlans, customPackageHref, retainedStorage, hostingOffers, offers, packageCombinations, quoteOptionById } from "../lib/service-catalog";
import { enrollmentField, scopeReview, homeEquipment, type HomeEquipment, quantityLabel, validQuantity } from "../lib/quote-pricing";
import { configHref, encodeConfig, planConflict, readBuilderQuery } from "../lib/plan-builder";
import { PlanBuilder } from "./plan-builder";
import { PlanSummary } from "./plan-summary";
import { RecurringPrice } from "./recurring-price";
import { useAffiliatePortalEnabled } from "./affiliate-portal-sign-in";
import { recordGoogleEvent } from "../lib/google-analytics";
import { marketingContext, recordMarketingEvent } from "../lib/marketing-client";
import { contactLinkSources, contactMarketingService, marketingCampaign } from "../lib/marketing-events";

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
  const query = new URLSearchParams(search ?? "");
  const built = query.has("config") ? readBuilderQuery(query) : undefined;
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<{ search: string | null; choice: InquirySelection }>();
  const selection = draft && draft.search === search ? draft.choice : search === null ? empty : inquirySelection(new URLSearchParams(search));
  function setSelection(choice: InquirySelection) { setDraft({ search, choice }); }
  const [referralDraft, setReferralDraft] = useState<{ search: string | null; code: string }>();
  const [retryOnly, setRetryOnly] = useState(false);
  const [codeProvided, setCodeProvided] = useState(false);
  const affiliateIntake = useAffiliatePortalEnabled();
  const initialCode = search ? new URLSearchParams(search).get("ref")?.slice(0, 32) ?? "" : "";
  const referral = referralDraft?.search === search ? referralDraft?.code ?? "" : initialCode;
  const attempt = useRef<{ id?: string; fields: Record<string, FormDataEntryValue>; input: string } | null>(null);
  const inFlight = useRef(false);
  const sent = useRef(false);
  const resultRef = useRef<HTMLParagraphElement>(null);
  const [changedCounts, setCounts] = useState<Record<string, string>>();
  const counts = changedCounts ?? Object.fromEntries(residentialExtras.map(({ id }) => {
    const count = query.get(id) ?? "0";
    return [id, /^(0|[1-9]\d{0,2})$/.test(count) ? count : ""];
  }));
  const [emailChoice, setEmailQuote] = useState<boolean>();
  const emailQuote = emailChoice ?? query.get("emailProtection") === "yes";
  const household = residentialPlans.find(item => item.id === selection.offer);
  const [chosen, setDevice] = useState<"computer" | "tablet">();
  const device = chosen ?? (query.get("homeDevice") === "tablet" ? "tablet" : "computer");
  const [enrolling, setEnrolling] = useState<string>();
  const [initialPlan, setInitialPlan] = useState(true);
  const home: HomeEquipment = {
    extraComputer: Number(counts.extraComputer || 0), extraTablet: Number(counts.extraTablet || 0),
    homeDevice: household?.tabletInstead ? device : "computer",
  };
  const totalDevices = household ? homeEquipment(household.id, home)!.devices : 0;
  function newCount(field: string, total: number) {
    const count = enrolling ?? (initialPlan ? query.get(field) : null) ?? String(total);
    return /^(0|[1-9]\d{0,3})$/.test(count) ? count : "";
  }
  const newDevices = newCount("newDevices", totalDevices);
  const countError = !!household && (newDevices === "" || Number(newDevices) > totalDevices || Object.values(counts).includes(""));
  const extras = household && !countError ? { ...home, newDevices: Number(newDevices) } : undefined;
  const selected = quoteOptionById(selection.offer);
  const quantityName = selected && quantityLabel(selected);
  const minimum = selected && "price" in selected ? selected.price?.minimum ?? 1 : 1;
  const validRequestedQuantity = !!selected && validQuantity(selection.quantity, selected, selection.custom);
  const requestedQuantity = validRequestedQuantity ? Number(selection.quantity) : undefined;
  const directField = requestedQuantity === undefined ? undefined : enrollmentField(selected?.id);
  const directCount = directField && requestedQuantity !== undefined ? newCount(directField, requestedQuantity) : "";
  const enrollment = directField && directCount !== "" && requestedQuantity !== undefined && Number(directCount) <= requestedQuantity ? { [directField]: Number(directCount) } : undefined;
  const review = scopeReview(selected?.id, requestedQuantity);
  const recurring = !!built || selection.engagement === "ongoing";
  const directPlan = corePlans.find(plan => plan.id === selected?.id);
  const messageRequired = !built || built.config.other;

  useEffect(() => {
    if (status === "success" || status === "complete" || status === "error") resultRef.current?.focus();
  }, [status]);

  function changeOffer(id: string) {
    setInitialPlan(false);
    setEnrolling(undefined);
    const offer = quoteOptionById(id);
    setSelection(offer
      ? { ...selection, service: offer.service, engagement: "ongoing", offer: offer.id, quantity: "" }
      : { ...selection, offer: "", quantity: "" });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (editing || search === null || inFlight.current || sent.current || !form.reportValidity()) return;
    inFlight.current = true;
    setStatus("submitting");

    try {
      const data = Object.fromEntries(new FormData(form));
      if (referral) data.referral_code = referral;
      const source = new URLSearchParams(search).get("source");
      if (source && contactLinkSources.some(value => value === source)) {
        data.contact_source = source;
      }
      const input = JSON.stringify(data);
      if (attempt.current && attempt.current.input !== input) {
        setErrorText("An earlier submission may already have been received. Restore those details to retry or contact Chris to check.");
        setStatus("error");
        return;
      }
      const previous = attempt.current;
      const context = marketingContext();
      if (context) {
        data.website_landing_page = context.landing;
        data.website_source = context.channel;
        data.website_service_link = marketingCampaign(window.location.search);
        if (context.acquisitionCampaign) data.website_campaign = context.acquisitionCampaign;
      }
      attempt.current ??= { id: globalThis.crypto?.randomUUID?.(), fields: data, input };
      const current = previous ?? attempt.current;
      const response = await fetch("/api/contact", {
        method: "POST", headers: { Accept: "application/json", "Content-Type": "application/json" },
        body: JSON.stringify({ ...current.fields, submission_id: current.id }),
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
        if (response.status === 400 || response.status === 403 || response.status === 415) attempt.current = null;
        setRetryOnly(!!attempt.current);
        setErrorText("error" in reply && typeof reply.error === "string" ? reply.error : "The message could not be sent. Try again.");
        setStatus("error");
        return;
      }

      sent.current = true;
      form.reset();
      setCodeProvided("codeProvided" in reply && reply.codeProvided === true);
      setStatus("success");
      if (!("providerAcknowledged" in reply) || reply.providerAcknowledged === true) {
        recordMarketingEvent("inquiry_success", contactMarketingService(current.fields.service));
        recordGoogleEvent("generate_lead", current.fields.service);
      }
    } catch {
      setRetryOnly(!!attempt.current);
      setErrorText("The message could not be sent. Try again.");
      setStatus("error");
    } finally {
      inFlight.current = false;
    }
  }

  if (query.has("config") && (!built || planConflict(built.config))) return (
    <p id="inquiry" role="alert">This package is incomplete or has conflicting selections. <a className="text-link" href={customPackageHref}>Start a new package</a></p>
  );

  return <>
    {editing && built && <div className="plan-editor">
      <PlanBuilder initial={built} onReview={next => {
        const nextUrl = configHref("/contact", next.config, next.term, built.visit) + "#inquiry";
        window.history.replaceState(window.history.state, "", nextUrl);
        setDraft({ search: window.location.search, choice: { ...selection, term: next.term } });
        setEditing(false);
        requestAnimationFrame(() => document.getElementById("inquiry")?.focus());
      }} />
    </div>}
    <form id="inquiry" hidden={editing && !!built} tabIndex={-1} className="contact-form" method="post" action="/api/contact" onSubmit={handleSubmit} aria-describedby="form-note" aria-busy={status === "submitting"}>
      <h2>{built ? "Request a written quote" : "Send a new inquiry"}</h2>
      {built && <>
        <input type="hidden" name="config" value={encodeConfig(built.config)} />
        <input type="hidden" name="term" value={built.term} />
        <input type="hidden" name="service" value="it" />
        <input type="hidden" name="engagement" value="ongoing" />
        <PlanSummary config={built.config} term={built.term}>
          <button className="button button-secondary" type="button" disabled={status !== "idle" && (status !== "error" || retryOnly)} onClick={() => {
            setEditing(true);
            requestAnimationFrame(() => document.getElementById("choose-care")?.focus());
          }}>Edit selections</button>
          <small>Sending this request does not start a paid subscription.</small>
        </PlanSummary>
      </>}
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
      {!built && <div className="form-row">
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
            setSelection({ ...selection, engagement, ...(engagement !== "ongoing" && { offer: "", quantity: "", custom: false, term: monthlyBilling.id }) });
          }}>
            <option value="">Let’s discuss</option>
            {engagementOptions.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
      </div>}
      <div className="form-row">
        <label>
          <span>Your location <span aria-hidden="true">*</span></span>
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
      {!built && <>
      <label>
        Package or add-on (optional)
        <select name="offer" value={selection.offer} onChange={event => changeOffer(event.target.value)}>
          <option value="">No package selected</option>
          <optgroup label="Personal &amp; Family">
            {residentialPlans.map(plan => <option key={plan.id} value={plan.id}>{plan.name}</option>)}
          </optgroup>
          <optgroup label="IT care and specialized packages">
            {offers.map(offer => <option key={offer.id} value={offer.id}>{offer.name}</option>)}
          </optgroup>
          <optgroup label="Hosting and server protection">
            {hostingOffers.map(offer => <option key={offer.id} value={offer.id}>{offer.name}</option>)}
          </optgroup>
          <optgroup label="Example combinations">
            {packageCombinations.map(offer => <option key={offer.id} value={offer.id}>{offer.name}</option>)}
          </optgroup>
        </select>
      </label>
      {household && <fieldset aria-describedby="household-device-note">
        <legend>Devices for {household.name}</legend>
        {household.tabletInstead ? <label>Included device
          <select name="homeDevice" value={device} onChange={e => setDevice(e.target.value === "tablet" ? "tablet" : "computer")}>
            <option value="computer">Computer</option><option value="tablet">Tablet · guided help only</option>
          </select>
        </label> : <p>{household.devices} included.</p>}
        <p>Tablet help is guided only. Tablets use your own cloud account and receive no PC agent, monitoring, computer file backup or system image.</p>
        <p id="household-device-note" className="form-note">{residentialSupportScope} Tablet backups use your own Apple or Google account.</p>
        {residentialExtras.map(extra => <label key={extra.id}>{extra.name} (${extra.price.amountCents / 100} each per month)
          <input type="number" name={extra.id} min={0} max={999} step={1} required
            value={counts[extra.id] ?? "0"} onChange={event => {
              const value = event.target.value;
              if (/^\d{0,3}$/.test(value)) setCounts({ ...counts, [extra.id]: value && String(Number(value)) });
            }} />
        </label>)}
        <label>New devices to enroll (up to {totalDevices})
          <input type="number" min={0} max={totalDevices} step={1} required name="newDevices" value={newDevices}
            onChange={e => { if (/^\d{0,4}$/.test(e.target.value)) setEnrolling(e.target.value && String(Number(e.target.value))); }} />
        </label>
        <p className="form-note">Setup applies once per new device. Reduce this number for devices already enrolled.</p>
      </fieldset>}
      {household && <label className="consent">
        <input type="checkbox" name="emailProtection" value="yes" checked={emailQuote}
          onChange={event => setEmailQuote(event.target.checked)} />
        <span>Request a separate quote for email protection and backup (Gmail or Microsoft, including Outlook.com).</span>
      </label>}
      {recurring && <label>
        Billing term
        <select name="term" value={selection.term} onChange={event => {
          const term = billingTerm(event.target.value);
          if (term) setSelection({ ...selection, term: term.id });
        }}>
          {billingTerms.map(term => <option key={term.id} value={term.id}>{billingTermLabel(term)}</option>)}
        </select>
      </label>}
      {recurring && <label className="consent">
        <input type="checkbox" name="custom" value="yes" checked={selection.custom} onChange={event => setSelection({ ...selection, custom: event.target.checked })} />
        <span>Request a custom package{selected ? ` based on ${selected.name}` : ""}</span>
      </label>}
      {recurring && (
        <div className="inquiry-selection">
          <h3>{launchOffer.label}</h3>
          {selected && <p><strong>{selection.custom ? "Starting package: " : ""}{selected.name}</strong></p>}
          {directPlan && <p>{retainedStorage(directPlan)}</p>}
          {selected && "items" in selected && <ul className="card-details">
            {selected.items.map(item => <li key={item.id}>{quoteOptionById(item.id)?.name} · Quantity {item.quantity}</li>)}
          </ul>}
          {quantityName && (
            <label>{quantityName} (optional)
              <input name="quantity" type="number" inputMode="numeric" min={selection.custom ? 1 : minimum} max={999} step={1}
                value={selection.quantity} aria-describedby="package-details" onChange={event => setSelection({ ...selection, quantity: event.target.value })} />
            </label>
          )}
          {directField && <label>New {directField === "newServers" ? "physical servers" : "computers"} to enroll (up to {requestedQuantity})
            <input type="number" name={directField} min={0} max={requestedQuantity} step={1} required value={directCount}
              onChange={event => { const value = event.target.value; if (/^\d{0,3}$/.test(value)) setEnrolling(value && String(Number(value))); }} />
            <small>Only new equipment incurs setup. Enter zero if everything is already enrolled.</small>
          </label>}
          <div id="package-details" aria-live="polite">
            {review && <p>{review} Prices below cover the published service only.</p>}
            {household && emailQuote && <p><strong>Email protection and backup will be quoted separately.</strong> Any amounts below exclude this add-on.</p>}
            {countError || (directField && !enrollment) ? <p role="alert">Check the device counts. Enter zero for no extras and count each new device once.</p> : selection.quantity && !validRequestedQuantity
              ? <p>Enter a quantity from {selection.custom ? 1 : minimum} to 999, or leave it blank.</p>
              : <RecurringPrice enrollment={enrollment} partial={!!review || (!!household && emailQuote)} extras={extras} option={selected} term={selection.term} quantity={requestedQuantity} custom={selection.custom} />}
          </div>
          {selection.custom && <p>Describe the changes you’d like in your message.</p>}
          <small>{separateChargeNote} Chris will confirm scope and pricing in writing before service starts.</small>
        </div>
      )}
      </>}
      {affiliateIntake && <>
        <label>
          Affiliate referral code (optional)
          <input name="referral_code" value={referral} maxLength={32} autoComplete="off" spellCheck={false}
            aria-describedby="referral-code-help" onChange={event => setReferralDraft({ search, code: event.target.value })} />
        </label>
        <p className="form-note" id="referral-code-help">Enter the code your introducer shared. If you already booked a conversation, include the appointment date in your message so Chris can connect it to your inquiry.</p>
      </>}
      <div className="contact-message">
        <label htmlFor="inquiry-message"><span>{built ? "Notes for Chris" : "Tell us what you need help with"} {messageRequired ? <span aria-hidden="true">*</span> : "(optional)"}</span></label>
        <p id="message-help" className="form-note">{built ? "Describe any additional needs. Your package selections are already included." : "Include your city, state and any preferred times and time zone."}</p>
        <textarea id="inquiry-message" name="message" rows={5} maxLength={3500} required={messageRequired} aria-describedby="message-help" />
      </div>
      <label className="consent">
        <input name="consent" type="checkbox" required />
        <span>I agree that these details may be used to respond to this inquiry. Please leave out passwords, protected records and sensitive operational information.</span>
      </label>
      <button className="button button-primary" type="submit" disabled={search === null || status === "submitting" || status === "success" || status === "complete"}>
        {status === "submitting" ? "Sending…" : status === "success" ? "Message sent" : built ? "Send quote request" : recurring ? launchOffer.quote : "Send inquiry"}
      </button>
      <p id="form-note" className="form-note">Chris will review your inquiry and follow up about the work and timing.</p>
      {status === "success" && <p ref={resultRef} tabIndex={-1} className="form-status" role="status">Thank you. Your inquiry was submitted successfully.{codeProvided && " Chris will review the referral code."}</p>}
      {status === "complete" && <p ref={resultRef} tabIndex={-1} className="form-status" role="status">Thank you. For follow-up, use the business contacts on this page.</p>}
      {status === "error" && (
        <p ref={resultRef} tabIndex={-1} className="form-status form-status-error" role="alert">
          {errorText} {built && retryOnly && "Retry with the same details so we can check for an earlier submission."} You can also email <a href="mailto:chris@randallautomationworks.com">Chris</a> or call <a href="tel:+19707872161">(970) 787-2161</a>.
        </p>
      )}
    </form>
  </>;
}
