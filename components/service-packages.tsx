import Link from "next/link";
import { remoteServiceArea } from "../lib/discovery";
import { billingHref, billingTerm, currency, launchOffer, monthlyBilling, type BillingTermId } from "../lib/launch-offer";
import { quotePricing } from "../lib/quote-pricing";
import { backupScope, localImageScope, computerCoverage, corePlans, computerSetup, platformScope, requestedSupport, retainedStorage, hostingOffers, offerContactHref, offers, packageCombinations, recoveryScope, recurringScope, specializedOffers, supportScope, widerScope, type Offer, type CorePlan, type QuoteOption, includedWebProtection, monitoringScope, securityScope, rolloverScope, packageHref, customPackageHref, serverOffers } from "../lib/service-catalog";
import { customizeHref } from "../lib/plan-builder";
import { RecurringPrice } from "./recurring-price";

export function CoreCoverageDetails({ plan }: { plan: CorePlan }) {
  return (
    <dl className="package-details">
      <div><dt>Computers</dt><dd>{computerCoverage(plan)}. {platformScope}</dd></div>
      <div><dt>Security included</dt><dd>{securityScope} {includedWebProtection}</dd></div>
      <div><dt>Daily backups</dt><dd>{retainedStorage(plan)} · {plan.historyDays}-day recovery-history policy. {plan.protectedData}</dd></div>
      <div><dt>Optional local image</dt><dd>{localImageScope}</dd></div>
      <div><dt>Recovery checks</dt><dd>{plan.fileTest} {plan.machineTest}</dd></div>
      <div><dt>Monthly deliverable</dt><dd>{plan.report}</dd></div>
      <div><dt>Requested remote support</dt><dd>{plan.supportHours ? `${plan.supportHours} new ${plan.supportHours === 1 ? "hour" : "hours"} each month.` : "Billed separately."} {rolloverScope(plan)}</dd></div>
      <div><dt>Account access</dt><dd>{plan.accounts}</dd></div>
      <div><dt>Quarterly review</dt><dd>{plan.review}</dd></div>
      <div><dt>One-time setup</dt><dd>{computerSetup}</dd></div>
    </dl>
  );
}

export function CorePlanComparison({ term }: { term: BillingTermId }) {
  return (
    <section className="content-section" id="monthly-it-care" aria-labelledby="monthly-it-care-heading">
      <h2 id="monthly-it-care-heading">Small Business · Monthly IT care plans</h2>
      <p>{platformScope} Prices are in USD. Standard setup applies once per newly enrolled computer.</p>
      <Link className="button button-secondary" href={billingHref(customPackageHref, term)}>Build a custom package</Link> <Link className="text-link" href={billingHref("/whats-included#optional-services", term)}>Add-ons</Link>
      <p>Looking for help at home? <Link className="text-link" href={billingHref("/personal-family", term)}>Compare Personal &amp; Family plans</Link></p>
      <div className="package-grid core-comparison">
        {corePlans.map(plan => (
          <article className="plain-card package-card" id={plan.id} key={plan.id}>
            <h3>{plan.name}</h3>
            <RecurringPrice option={plan} term={term} />
            <strong>{retainedStorage(plan)}</strong>
            <p>{computerCoverage(plan)}</p>
            <ul className="card-details">
              <li>Daily backup · {plan.historyDays}-day history</li>
              <li>{plan.fileTest}</li>
              <li>{requestedSupport(plan)}</li>
              {plan.id === "business-plus" && <li>Off-site full-machine backups for two named Windows PCs</li>}
            </ul>
            <div className="offer-actions">
              <Link className="button button-primary" aria-label={"Request a quote for " + plan.name} href={billingHref(offerContactHref(plan) + "#inquiry", term)}>Request a quote</Link>
              <Link className="text-link" aria-label={"See what’s included with " + plan.name} href={billingHref(packageHref(plan), term)}>See what’s included</Link>
            </div>
          </article>
        ))}
      </div>
      <h3>On every small business plan</h3>
      <p>{securityScope} {includedWebProtection}</p>
      <p>{localImageScope}</p>
      <Link className="text-link" href={billingHref("/whats-included", term)}>Compare protection, recovery and support</Link>
      <div className="care-custom"><h3>Need a different mix?</h3><p>Choose the computers, people and systems you want covered. Chris will confirm the scope, recurring price, billing term and onboarding costs in writing.</p><Link className="text-link" href={billingHref(customPackageHref, term)}>Build a custom package</Link></div>
      <div className="package-notes">
        <div><h3>Who responds to security alerts?</h3><p>{monitoringScope}</p></div>
        <div><h3>What RAW does each week</h3><p>{recurringScope}</p></div>
        <div><h3>What counts toward support time</h3><p>{supportScope}</p></div>
        <div><h3>Backup storage and recovery</h3><p>{backupScope}</p><p>{recoveryScope}</p></div>
        <div><h3>What gets a separate quote</h3><p>{widerScope}</p></div>
      </div>
    </section>
  );
}

function OfferCard({ offer, term }: { offer: Offer; term: BillingTermId }) {
  return (
    <article className="plain-card package-card" id={offer.id}>
      <h3>{offer.name}</h3>
      <RecurringPrice option={offer} term={term} />
      <p>{offer.summary}</p>
      <ul className="card-details">{offer.included.map(detail => <li key={detail}>{detail}</li>)}</ul>
      <p><strong>Scope and extra costs</strong> {offer.extra}</p>
      <div className="care-links"><Link className="text-link" href={billingHref(packageHref(offer), term)}>Explore {offer.name}</Link>
        <Link className="text-link" aria-label={launchOffer.quote + " for " + offer.name} href={billingHref(offerContactHref(offer), term)}>{launchOffer.quote}</Link></div>
    </article>
  );
}

export function SpecializedCare({ term }: { term: BillingTermId }) {
  return (
    <section className="content-section" id="specialized-care" aria-labelledby="specialized-care-heading">
      <h2 id="specialized-care-heading">Specialized care</h2>
      <p>Choose protection or maintenance for the systems you use. We review actionable outage and backup alerts on agreed support days. Weekly reviews look for recurring problems. Requested incident recovery uses applicable support hours or an agreed quote.</p>
      <div className="plain-card-grid">{specializedOffers.map(offer => <OfferCard key={offer.id} offer={offer} term={term} />)}</div>
    </section>
  );
}

export function HostingPackagePrices({ term }: { term: BillingTermId }) {
  return <div className="plain-card-grid hosting-price-grid">
    {hostingOffers.map(offer => <article className="plain-card package-card" key={offer.id} id={offer.id}>
      <h3>{offer.name}</h3>
      <RecurringPrice option={offer} term={term} />
      <p>{offer.description}</p>
      {serverOffers.includes(offer) && <Link className="text-link" href={customizeHref(offer, undefined, term)!}>Add to an IT plan</Link>}
      <Link className="text-link" aria-label={launchOffer.quote + " for " + offer.name} href={billingHref(offerContactHref(offer), term)}>{launchOffer.quote}</Link>
    </article>)}
  </div>;
}

export function PackageExamples({ term }: { term: BillingTermId }) {
  return (
    <section className="content-section" id="package-examples" aria-labelledby="package-examples-heading">
      <h2 id="package-examples-heading">Example combinations</h2>
      <p>Illustrative totals use the published scope and starting prices. The term discount applies once to the combined recurring fee.</p>
      <div className="package-grid">
        {packageCombinations.map(option => <article className="plain-card package-card" key={option.id} id={option.id}>
          <h3>{option.name}</h3>
          <RecurringPrice option={option} term={term} />
          <ul className="card-details">
            {quotePricing(option, term).items.map(item => (
              <li key={item.id}>{item.name}{item.quantity > 1 ? " (" + item.quantity + " " + item.unit + "s)" : ""}</li>
            ))}
          </ul>
          <Link className="text-link" aria-label={launchOffer.quote + " for " + option.name} href={billingHref(offerContactHref(option), term)}>{launchOffer.quote}</Link>
        </article>)}
      </div>
    </section>
  );
}

export function packageOfferCatalog(pageUrl: string, providerId: string, term: BillingTermId) {
  return {
    "@context": "https://schema.org",
    "@type": "OfferCatalog",
    "@id": pageUrl + "#offers",
    name: "RAW recurring service packages",
    itemListElement: [
      ...offers.map(offer => packageStructuredOffer(offer, pageUrl, providerId, term)),
      ...[...hostingOffers, ...packageCombinations].map(option => structuredOffer(option, "/pricing#" + option.id, pageUrl, providerId, term)),
    ],
  };
}

type QuoteScope = { quantity?: number; custom?: boolean };

export function packageStructuredOffer(offer: Offer, pageUrl: string, providerId: string, term: BillingTermId, scope: QuoteScope = {}) {
  return structuredOffer(offer, packageHref(offer), pageUrl, providerId, term, scope);
}

export function structuredOffer(option: QuoteOption & { description?: string }, href: string, pageUrl: string, providerId: string, term: BillingTermId, { quantity, custom }: QuoteScope = {}) {
  const billing = billingTerm(term) ?? monthlyBilling;
  const quote = quotePricing(option, term, quantity, custom);
  const price = "price" in option ? option.price : undefined;
  const minimum = price?.minimum ?? 1;
  const unit = price?.unit;
  const perUnit = !!unit && unit !== "plan";
  const monthlyUnitPrice = billing.id === "monthly" && perUnit && quantity === undefined;
  const amount = quote.amount && (monthlyUnitPrice ? price?.amountCents : quote.amount.serviceTotalCents);
  const unitText = billing.id === "monthly" ? (monthlyUnitPrice ? unit + " per month" : "month") : billing.months + " months paid upfront";
  const offerUrl = new URL(billingHref(href, term), pageUrl);
  if (quantity !== undefined) offerUrl.searchParams.set("quantity", String(quantity));
  if (custom) offerUrl.searchParams.set("custom", "yes");
  const plan = corePlans.find(item => item.id === option.id);
  const description = plan ? [plan.summary, computerCoverage(plan), platformScope, retainedStorage(plan), "Daily backup with a " + plan.historyDays + "-day history policy", requestedSupport(plan), "One-time setup · " + computerSetup].join(" · ")
    : "summary" in option ? option.summary : "description" in option ? option.description : undefined;
  return {
    "@type": "Offer",
    name: option.name,
    url: offerUrl.href,
    itemOffered: { "@type": "Service", name: option.name, description, areaServed: remoteServiceArea, provider: { "@id": providerId } },
    ...(amount !== undefined && { priceSpecification: {
      "@type": "UnitPriceSpecification",
      ...(quote.from ? { minPrice: amount / 100 } : { price: amount / 100 }),
      priceCurrency: currency,
      unitText,
      ...(billing.id !== "monthly" && { billingDuration: "P" + billing.months + "M" }),
      ...(minimum > 1 && { eligibleQuantity: { "@type": "QuantitativeValue", minValue: minimum, unitText: unit } }),
      ...(perUnit && !monthlyUnitPrice && { referenceQuantity: { "@type": "QuantitativeValue", value: quantity ?? minimum, unitText: unit } }),
    } }),
  };
}
