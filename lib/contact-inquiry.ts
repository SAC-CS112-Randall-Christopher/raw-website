import { contactLocation, contactServiceLabel, deliveryOption, engagementLabel, inquirySelection, isOutsideOnSiteArea } from "./contact-services";
import { billingTerm, currency, formatCents, launchOffer, monthlyBilling, separateChargeNote } from "./launch-offer";
import { needsQuantityQuote, quantityLabel, quotePricing, validQuantity } from "./quote-pricing";
import { monthlyMinimum, quoteOptionById } from "./service-catalog";
import { marketingCampaigns, marketingChannels, publicMarketingPath } from "./marketing-events";

const maxBodyBytes = 16_384;
const providerEndpoint = "https://formspree.io/f/mpqvpoza";
const quoteOverrideFields = [
  "price", "price_cents", "discount", "discount_percent", "discount_bps", "coupon", "promotion_id",
  "regular_monthly_cents", "term_subtotal_cents", "discount_cents", "service_total_cents",
  "monthly_equivalent_cents", "quote_lines", "total_due_cents",
];

function json(status: number, error?: string) {
  return Response.json(error ? { error } : { ok: true }, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
}

async function readFields(request: Request): Promise<Record<string, unknown> | null> {
  if (!request.body || Number(request.headers.get("Content-Length")) > maxBodyBytes) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let size = 0;
  let text = "";
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBodyBytes) {
        await reader.cancel();
        return null;
      }
      text += decoder.decode(value, { stream: true });
    }
    const parsed: unknown = JSON.parse(text + decoder.decode());
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed as Record<string, unknown> : null;
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

function inquiryPayload(fields: Record<string, unknown>) {
  function text(key: string, max: number) {
    const value = fields[key];
    if (value === undefined) return "";
    if (typeof value !== "string" || value.length > max) throw new Error("Invalid field");
    return value.trim();
  }

  const name = text("name", 100);
  const email = text("email", 254);
  const organization = text("organization", 150);
  const phone = text("phone", 40);
  const message = text("message", 3500);
  const location = contactLocation(text("location", 40));
  const delivery = deliveryOption(text("delivery", 16) || "discuss");
  if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !message || fields.consent !== "on" || !location || !delivery) return null;

  if (quoteOverrideFields.some(field => Object.hasOwn(fields, field))) return null;
  const suppliedTerm = text("term", 8);
  const billing = billingTerm(suppliedTerm || monthlyBilling.id);
  if (!billing) return null;
  const suppliedOffer = text("offer", 100);
  const suppliedQuantity = text("quantity", 16);
  const selection = inquirySelection(new URLSearchParams({
    service: text("service", 80), engagement: text("engagement", 80),
    offer: suppliedOffer, quantity: suppliedQuantity, custom: text("custom", 8), term: billing.id,
  }));
  const option = quoteOptionById(selection.offer);
  const recurring = selection.engagement === "ongoing";
  if ((!recurring && billing.id !== monthlyBilling.id) || (suppliedTerm && suppliedOffer && !option)) return null;
  if (suppliedQuantity && (!option || !validQuantity(suppliedQuantity, option, selection.custom))) return null;

  const quantity = selection.quantity ? Number(selection.quantity) : undefined;
  const quote = recurring ? quotePricing(option, billing.id, quantity, selection.custom) : undefined;
  const amount = quote?.amount;
  const monthly = billing.id === monthlyBilling.id;
  const landing = publicMarketingPath(text("website_landing_page", 160));
  const channel = marketingChannels.find(item => item === fields.website_source);
  const campaign = marketingCampaigns.find(item => item === fields.website_service_link);
  return {
    _subject: "New Randall Automation Works website inquiry",
    name, email, organization, phone, message, location,
    delivery: delivery.label, delivery_id: delivery.value,
    ...(delivery.value === "on-site" && isOutsideOnSiteArea(location) && {
      delivery_note: "Outside scheduled Western Colorado coverage. Discuss hands-on work with the customer or their chosen local technician.",
    }),
    consent: "Agreed to use these details to respond to this inquiry",
    service: contactServiceLabel(selection.service), service_id: selection.service || "general",
    engagement: engagementLabel(selection.engagement), engagement_id: selection.engagement || "general",
    ...(option && {
      package: option.name, package_id: option.id, published_price_basis: quote?.basis,
      ...("price" in option && monthlyMinimum(option) && { package_minimum: monthlyMinimum(option) }),
      ...(quantity !== undefined && { requested_quantity: quantity, quantity_label: quantityLabel(option) }),
      ...(quantity !== undefined && needsQuantityQuote(option, quantity) && { scope_note: "Requested quantity needs a separate scope quote." }),
    }),
    ...(quote && {
      inquiry_type: selection.custom ? "Custom package quote" : "Recurring service quote",
      promotion: launchOffer.label, promotion_id: launchOffer.id,
      billing: monthly ? "Monthly at the regular price" : billing.months + " months paid upfront",
      billing_term_months: billing.months, discount_bps: billing.discountBps, price_currency: currency,
      pricing_status: amount ? (quote.from ? "starting_price" : "published_price") : "scope_quote_required",
      pricing_note: amount
        ? "Recurring service amount for the selected scope. A written quote confirms the price and any separate charges."
        : "Agree on the recurring service fee and apply the selected term discount to that fee.",
      separate_charges: separateChargeNote,
      ...(amount && {
        regular_monthly_cents: amount.regularMonthlyCents,
        term_subtotal_cents: amount.termSubtotalCents,
        discount_cents: amount.discountCents,
        service_total_cents: amount.serviceTotalCents,
        recurring_service_total: (quote.from ? "From " : "") + formatCents(amount.serviceTotalCents, !monthly) + (monthly ? " per month" : " paid upfront"),
        monthly_equivalent_cents: amount.monthlyEquivalentCents,
        quote_lines: JSON.stringify(quote.items.map((item, index) => ({ ...item, ...amount.lines[index] }))),
      }),
      ...(!amount && option && "items" in option && { package_components: JSON.stringify(option.items) }),
    }),
    ...(landing && channel && { website_landing_page: landing, website_source: channel, website_service_link: campaign ?? "none" }),
  };
}

export async function handleContactInquiry(request: Request) {
  if (request.method !== "POST") return new Response(null, { status: 405, headers: { Allow: "POST", "Cache-Control": "no-store" } });
  const url = new URL(request.url);
  if (request.headers.get("Origin") !== url.origin || request.headers.get("Sec-Fetch-Site") === "cross-site") return json(403, "Use the inquiry form on the RAW website.");
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get("Content-Type") ?? "")) return json(415, "Use the RAW inquiry form.");
  const fields = await readFields(request);
  if (!fields) return json(400, "Check your inquiry and try again.");
  if (fields._gotcha) return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });

  let payload;
  try {
    payload = inquiryPayload(fields);
  } catch {
    return json(400, "Check your inquiry and try again.");
  }
  if (!payload) return json(400, "Check the required fields, location, billing term and package quantity.");
  if (url.origin !== "https://randallautomationworks.com") return json(503, "Inquiry delivery is available on the live RAW site.");

  try {
    const response = await fetch(providerEndpoint, {
      method: "POST", redirect: "manual", signal: AbortSignal.timeout(12_000),
      headers: { Accept: "application/json", "Content-Type": "application/json", Referer: url.origin + "/contact", Origin: url.origin },
      body: JSON.stringify(payload),
    });
    const result = response.ok ? await response.json().catch(() => null) : null;
    if (result && typeof result === "object") {
      const ok = "ok" in result ? result.ok : undefined;
      const next = "next" in result ? result.next : undefined;
      if (ok === true || (ok !== false && typeof next === "string" && next.length > 0)) return json(200);
    }
    if (!response.ok) await response.body?.cancel();
    if (response.status === 429) return json(429, "Too many requests. Wait a moment and try again.");
  } catch {
    // A transport failure is reported without logging any submitted information.
  }
  return json(502, "The message service is unavailable. Try again or contact Chris directly.");
}
