export const billingTerms = [
  { id: "monthly", months: 1, discountBps: 0 },
  { id: "6", months: 6, discountBps: 500 },
  { id: "12", months: 12, discountBps: 1000 },
] as const;

export type BillingTermId = typeof billingTerms[number]["id"];
export const monthlyBilling = billingTerms[0];

export function billingTerm(id: string | null) {
  return billingTerms.find(term => term.id === id);
}

export function billingTermLabel(term: typeof billingTerms[number]) {
  if (term.id === "monthly") return "Monthly";
  return term.months + " months — save " + term.discountBps / 100 + "%";
}

export const launchOffer = {
  id: "raw-nationwide-launch-offer",
  label: "RAW Nationwide Launch Offer",
  headline: "Small Business. Big Reach.",
  message: "Personal IT, AI, and cybersecurity services for small businesses that deserve more attention.",
  coverage: "Remote support nationwide. On-site service in Western Colorado.",
  savings: "Save " + billingTerms[1].discountBps / 100 + "% when you prepay " + billingTerms[1].months
    + " months, or " + billingTerms[2].discountBps / 100 + "% when you prepay " + billingTerms[2].months
    + " months, on any recurring service package.",
  compare: "Compare packages",
  quote: "Get my launch quote",
} as const;

export const separateChargeNote = "One-time setup is separate from the recurring rate and counted once in any combined total. Migration, equipment, additional work, travel, taxes, usage and third-party pass-through charges are separate.";
export const serviceCadenceNote = "Prepayment keeps your existing service scope and cadence. Included support time accrues monthly under the usual rollover rules, and backup capacity stays as agreed.";
export const termChargeNote = "Prepayment savings apply only to recurring service. Setup stays at the regular rate.";

export const launchOfferFaqs = [
  { question: "When would I pay for a prepaid term?", answer: "Pay the full six- or twelve-month recurring service total upfront after agreeing to a written quote. Monthly billing is available at the regular monthly price." },
  { question: "Which packages qualify for prepaid savings?", answer: launchOffer.savings + " This includes hosting, add-ons and custom recurring service. Chris can quote a new term for existing customers. Current agreements continue until a new term is agreed." },
  { question: "Does prepaying change my coverage or support hours?", answer: serviceCadenceNote },
  { question: "Do six- or twelve-month agreements billed monthly qualify?", answer: "Billing monthly uses the regular monthly price. The savings apply when the entire six- or twelve-month recurring service term is paid upfront." },
  { question: "How are setup, equipment and other charges handled?", answer: "The discount is calculated on the recurring service portion. " + separateChargeNote },
];

export function billingHref(href: string, term: BillingTermId) {
  const url = new URL(href, "https://raw.invalid");
  if (term === "monthly") url.searchParams.delete("term");
  else url.searchParams.set("term", term);
  return url.pathname + url.search + url.hash;
}

export const currency = "USD";
const wholeCurrency = new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 });
const fractionalCurrency = new Intl.NumberFormat("en-US", { style: "currency", currency });

export function formatCents(cents: number, showCents = false) {
  return (showCents || cents % 100 !== 0 ? fractionalCurrency : wholeCurrency).format(cents / 100);
}

export function calculateRecurringPrice(monthlyLineCents: readonly number[], termId: BillingTermId, separateChargesCents = 0) {
  const term = billingTerm(termId);
  if (!term || ![...monthlyLineCents, separateChargesCents].every(value => Number.isSafeInteger(value) && value >= 0)) {
    throw new RangeError("Expected an allowed billing term and nonnegative integer cents.");
  }

  const regularMonthlyCents = monthlyLineCents.reduce((sum, value) => sum + value, 0);
  const termSubtotalCents = regularMonthlyCents * term.months;
  const discountNumerator = termSubtotalCents * term.discountBps;
  if (!Number.isSafeInteger(discountNumerator + 5000) || !Number.isSafeInteger(termSubtotalCents + separateChargesCents)) {
    throw new RangeError("Recurring quote exceeds the supported money range.");
  }

  const discountCents = Math.floor((discountNumerator + 5000) / 10000);
  const serviceTotalCents = termSubtotalCents - discountCents;
  const lines = monthlyLineCents.map((monthlyCents, index) => {
    const subtotalCents = monthlyCents * term.months;
    const numerator = subtotalCents * term.discountBps;
    return { index, subtotalCents, discountCents: Math.floor(numerator / 10000), remainder: numerator % 10000 };
  });
  const roundingPennies = discountCents - lines.reduce((sum, line) => sum + line.discountCents, 0);
  // Largest remainder, with catalog line order breaking ties. The allocated discounts sum to the one term discount.
  const ranked = [...lines].sort((a, b) => b.remainder - a.remainder || a.index - b.index);
  for (const line of ranked.slice(0, roundingPennies)) line.discountCents += 1;

  return {
    regularMonthlyCents, termSubtotalCents, discountCents, serviceTotalCents,
    monthlyEquivalentCents: Math.floor(serviceTotalCents / term.months) + (serviceTotalCents % term.months >= term.months / 2 ? 1 : 0),
    separateChargesCents, totalDueCents: serviceTotalCents + separateChargesCents,
    lines: lines.map(({ subtotalCents, discountCents }) => ({ subtotalCents, discountCents, serviceTotalCents: subtotalCents - discountCents })),
  };
}
