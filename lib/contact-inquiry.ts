import { contactLocation, contactServiceLabel, deliveryOption, engagementLabel, inquirySelection, isOutsideOnSiteArea } from "./contact-services";
import { billingTerm, currency, formatCents, launchOffer, monthlyBilling, separateChargeNote } from "./launch-offer";
import { needsQuantityQuote, quantityLabel, quotePricing, validQuantity } from "./quote-pricing";
import { decodeConfig, planConflict, planQuote } from "./plan-builder";
import { residentialPlans, residentialExtras, corePlans, monthlyMinimum, quoteOptionById } from "./service-catalog";
import { acquisitionCampaigns, marketingCampaigns, marketingChannels, publicMarketingPath } from "./marketing-events";
import { handleWebsiteSubmission, submissionText, type WebsiteIntake } from "./website-submission";

const quoteOverrideFields = [
  "price", "price_cents", "discount", "discount_percent", "discount_bps", "coupon", "promotion_id",
  "regular_monthly_cents", "term_subtotal_cents", "discount_cents", "service_total_cents",
  "monthly_equivalent_cents", "quote_lines", "total_due_cents", "published_price_basis", "pricing_status",
  "requested_additional_backup_gb", "plan_backup_gb", "server_setup", "requested_services",
  "recurring_service_total", "price_currency", "setup", "setup_total_cents", "known_subtotal_cents", "billing_term_months",
];

function inquiryPayload(fields: Record<string, unknown>) {
  const text = (key: string, max: number) => submissionText(fields, key, max);

  const name = text("name", 100);
  const email = text("email", 254);
  const organization = text("organization", 150);
  const phone = text("phone", 40);
  const message = text("message", 3500);
  const location = contactLocation(text("location", 40));
  const delivery = deliveryOption(text("delivery", 16) || "discuss");
  const building = Object.hasOwn(fields, "config");
  const config = building ? decodeConfig(text("config", 320)) : undefined;
  if (building && (!config || planConflict(config) ||
    ["offer", "quantity", "custom"].some(key => Object.hasOwn(fields, key)) ||
    (fields.service !== undefined && fields.service !== "it") ||
    (fields.engagement !== undefined && fields.engagement !== "ongoing"))) return null;
  if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || (!message && (!config || config.other)) || fields.consent !== "on" || !location || !delivery) return null;

  if (quoteOverrideFields.some(field => Object.hasOwn(fields, field))) return null;
  const suppliedTerm = text("term", 8);
  const billing = billingTerm(suppliedTerm || monthlyBilling.id);
  if (!billing || (config && !suppliedTerm)) return null;
  const built = config && planQuote(config, billing.id);
  const suppliedOffer = config?.plan ?? text("offer", 100);
  const suppliedQuantity = config?.computers.toString() ?? text("quantity", 16);
  const selection = inquirySelection(new URLSearchParams({
    service: text("service", 80), engagement: text("engagement", 80),
    offer: suppliedOffer, quantity: suppliedQuantity, custom: text("custom", 8), term: billing.id,
  }));
  const option = quoteOptionById(selection.offer);
  const recurring = selection.engagement === "ongoing";
  if ((!recurring && billing.id !== monthlyBilling.id) || (suppliedTerm && suppliedOffer && !option)) return null;
  if (suppliedQuantity && (!option || !validQuantity(suppliedQuantity, option, selection.custom))) return null;

  const quantity = selection.quantity ? Number(selection.quantity) : undefined;
  const plan = corePlans.find(item => item.id === option?.id);
  // Older forms combined phones and tablets. Never reinterpret a device choice.
  if (Object.hasOwn(fields, "extraMobile")) return null;
  const household = residentialPlans.some(item => item.id === option?.id);
  const emailQuote = Object.hasOwn(fields, "emailProtection");
  if (emailQuote && (!household || fields.emailProtection !== "yes")) return null;
  const partial = Boolean(built?.scope.length) || emailQuote;
  const extras: Record<string, number> = {};
  for (const { id } of residentialExtras) {
    if (!Object.hasOwn(fields, id)) continue;
    const count = fields[id];
    if (!household || typeof count !== "string" || !/^(0|[1-9]\d{0,2})$/.test(count)) return null;
    extras[id] = Number(count);
  }
  const quote = built?.quote ?? (recurring ? quotePricing(option, billing.id, quantity, selection.custom, household ? extras : undefined) : undefined);
  const amount = quote?.amount;
  const monthly = billing.id === monthlyBilling.id;
  const landing = publicMarketingPath(text("website_landing_page", 160));
  const channel = marketingChannels.find(item => item === fields.website_source);
  const campaign = marketingCampaigns.find(item => item === fields.website_service_link);
  const acquisition = acquisitionCampaigns.find(item => item.name === fields.website_campaign);
  return {
    _subject: "New Randall Automation Works website inquiry",
    name, email, organization, phone, message: message || "Please send a written quote for the selected package.", location,
    delivery: delivery.label, delivery_id: delivery.value,
    ...(delivery.value === "on-site" && isOutsideOnSiteArea(location) && {
      delivery_note: "Outside scheduled Western Colorado coverage. Discuss hands-on work with the customer or their chosen local technician.",
    }),
    consent: "Agreed to use these details to respond to this inquiry",
    service: contactServiceLabel(selection.service), service_id: selection.service || "general",
    engagement: engagementLabel(selection.engagement), engagement_id: selection.engagement || "general",
    ...(quote?.setup && {
      ...(quote.setup.deviceLine && { setup: quote.setup.deviceLine }),
      ...(quote.setup.serverLine && { server_setup: quote.setup.serverLine }),
      ...(quote.setup.totalCents !== undefined && { setup_total_cents: quote.setup.totalCents }),
    }),
    ...(plan && { included_retained_backup_gb: plan.storageGB, included_computers: plan.computers }),
    ...(built && config && {
      audience: config.audience, platform: built.platform.name, platform_id: built.platform.id,
      requested_additional_backup_gb: config.extraGB, plan_backup_gb: built.planBackupGB,
      additional_support_hours_per_month: config.extraHours,
      requested_services: JSON.stringify(built.requested), other_needs: config.other,
      ...(partial && { unresolved_scope: built.scope.join(". ") }),
    }),
    ...(option && {
      ...(emailQuote && { unresolved_scope: "Email protection and backup requested separately. Confirm account eligibility, recovery options and cost before quoting." }),
      ...(household && { residential_extras: JSON.stringify(extras) }),
      package: option.name, package_id: option.id, published_price_basis: partial ? "Known recurring subtotal only · " + quote?.basis : quote?.basis,
      ...("price" in option && monthlyMinimum(option) && { package_minimum: monthlyMinimum(option) }),
      ...(quantity !== undefined && { requested_quantity: quantity, quantity_label: built ? "Requested computers" : quantityLabel(option) }),
      ...(quantity !== undefined && needsQuantityQuote(option, quantity) && { scope_note: "Requested quantity needs a separate scope quote." }),
    }),
    ...(quote && {
      inquiry_type: partial || selection.custom ? "Custom package quote" : "Recurring service quote",
      promotion: launchOffer.label, promotion_id: launchOffer.id,
      billing: monthly ? "Monthly at the regular price" : billing.months + " months paid upfront",
      billing_term_months: billing.months, discount_bps: billing.discountBps, price_currency: currency,
      pricing_status: amount && !partial ? (quote.from ? "starting_price" : "published_price") : "scope_quote_required",
      pricing_note: partial ? "Known recurring subtotal only. Quote the unresolved items separately before applying the selected term to the agreed recurring fee." : amount
        ? "Recurring service amount for the selected scope. A written quote confirms the price and any separate charges."
        : "Agree on the recurring service fee and apply the selected term discount to that fee.",
      separate_charges: separateChargeNote,
      ...(amount && {
        regular_monthly_cents: amount.regularMonthlyCents,
        term_subtotal_cents: amount.termSubtotalCents,
        discount_cents: amount.discountCents,
        service_total_cents: amount.serviceTotalCents,
        recurring_service_total: (partial ? "Known subtotal only · " : "") + (quote.from ? "From " : "") + formatCents(amount.serviceTotalCents, !monthly) + (monthly ? " per month" : " paid upfront"),
        monthly_equivalent_cents: amount.monthlyEquivalentCents,
        quote_lines: JSON.stringify(quote.items.map((item, index) => ({ ...item, ...amount.lines[index] }))),
      }),
      ...(!amount && option && "items" in option && { package_components: JSON.stringify(option.items) }),
    }),
    ...(landing && channel && { website_landing_page: landing, website_source: channel, website_service_link: campaign ?? "none" }),
    ...(landing && channel === acquisition?.channel && acquisition && { website_campaign: acquisition.name }),
  };
}

export function handleContactInquiry(request: Request, intake?: WebsiteIntake) {
  return handleWebsiteSubmission(request, {
    kind: "inquiry",
    page: "/contact",
    invalidFields: "Check the required fields, location, billing term and package quantity.",
    previewUnavailable: "Inquiry delivery is available on the live RAW site.",
    payload: inquiryPayload,
    intake,
  });
}
