import Link from "next/link";
import { remoteServiceArea } from "../lib/discovery";
import { backupScope, corePlans, currency, dollars, monthlyMinimum, monthlyPrice, offerById, offerContactHref, offers, recoveryScope, recurringScope, specializedOffers, storageLabel, supportScope, widerScope, type Offer, type CorePlan, monitoringScope, securityScope, rolloverScope, packageHref, customPackageHref } from "../lib/service-catalog";

export function CoreCoverageDetails({ plan }: { plan: CorePlan }) {
  return (
    <dl className="package-details">
      <div><dt>Computers</dt><dd>Up to {plan.computers} supported Windows workstations</dd></div>
      <div><dt>Security included</dt><dd>{securityScope}</dd></div>
      <div><dt>Daily backups</dt><dd>{storageLabel(plan.storageGB)} pooled retained storage · {plan.historyDays}-day recovery-history policy. {plan.protectedData}</dd></div>
      <div><dt>Recovery checks</dt><dd>{plan.fileTest} {plan.machineTest}</dd></div>
      <div><dt>Monthly deliverable</dt><dd>{plan.report}</dd></div>
      <div><dt>Requested remote support</dt><dd>{plan.supportHours ? `${plan.supportHours} new ${plan.supportHours === 1 ? "hour" : "hours"} each month.` : "Billed separately."} {plan.supportHours > 0 && rolloverScope}</dd></div>
      <div><dt>Account access</dt><dd>{plan.accounts}</dd></div>
      <div><dt>Quarterly review</dt><dd>{plan.review}</dd></div>
      <div><dt>Onboarding</dt><dd>From {dollars(plan.onboarding)}</dd></div>
    </dl>
  );
}

export function CorePlanComparison() {
  return (
    <section className="content-section" id="monthly-it-care" aria-labelledby="monthly-it-care-heading">
      <h2 id="monthly-it-care-heading">Monthly IT care plans</h2>
      <p>Give your Windows workstations ongoing care, endpoint threat protection and backups we check. All plans include monitoring and scheduled updates. Monthly prices are in USD.</p>
      <div className="package-grid">
        {corePlans.map(plan => (
          <article className="plain-card package-card" id={plan.id} key={plan.id}>
            <h3>{plan.name}</h3>
            <p className="package-price">{monthlyPrice(plan)}</p>
            <p>{plan.summary}</p>
            <CoreCoverageDetails plan={plan} />
            {plan.included.length > 0 && <ul className="card-details">{plan.included.map(detail => <li key={detail}>{detail}</li>)}</ul>}
            {plan.supportHours > 0 && <p>{plan.extra}</p>}
            <div className="care-links"><Link className="text-link" href={packageHref(plan)}>Explore {plan.name}</Link>
              <Link className="button button-primary" href={offerContactHref(plan)}>Ask about {plan.name}</Link></div>
          </article>
        ))}
      </div>
      <div className="care-custom"><h3>Need a different mix?</h3><p>Choose the computers, people and systems you want covered. Chris will put the scope, monthly price and onboarding costs in writing.</p><Link className="text-link" href={customPackageHref}>Build a custom package</Link></div>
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

function OfferCard({ offer }: { offer: Offer }) {
  return (
    <article className="plain-card package-card" id={offer.id}>
      <h3>{offer.name}</h3>
      <p className="package-price">{monthlyPrice(offer)}</p>
      {monthlyMinimum(offer) && <p><strong>{monthlyMinimum(offer)}</strong></p>}
      <p>{offer.summary}</p>
      <ul className="card-details">{offer.included.map(detail => <li key={detail}>{detail}</li>)}</ul>
      <p><strong>Scope and extra costs</strong> {offer.extra}</p>
      <div className="care-links"><Link className="text-link" href={packageHref(offer)}>Explore {offer.name}</Link>
        <Link className="text-link" href={offerContactHref(offer)}>Ask about {offer.name}</Link></div>
    </article>
  );
}

export function SpecializedCare() {
  return (
    <section className="content-section" id="specialized-care" aria-labelledby="specialized-care-heading">
      <h2 id="specialized-care-heading">Specialized care</h2>
      <p>Choose protection or maintenance for the systems you use. We review actionable outage and backup alerts on agreed support days. Weekly reviews look for recurring problems. Requested incident recovery uses applicable support hours or an agreed quote.</p>
      <div className="plain-card-grid">{specializedOffers.map(offer => <OfferCard key={offer.id} offer={offer} />)}</div>
    </section>
  );
}

const combinations = [
  { name: "Contractor Office", items: [{ id: "business-care", quantity: 1 }, { id: "critical-workstation-recovery", quantity: 1 }, { id: "microsoft-365-identity-recovery", quantity: 5 }] },
  { name: "Office and Website Care", items: [{ id: "business-care", quantity: 1 }, { id: "website-care", quantity: 1 }] },
  { name: "Managed Operations", items: [{ id: "business-plus", quantity: 1 }, { id: "business-app-care", quantity: 1 }] },
];

export function PackageExamples() {
  return (
    <section className="content-section" id="package-examples" aria-labelledby="package-examples-heading">
      <h2 id="package-examples-heading">Example combinations</h2>
      <p>Illustrative monthly totals, using published starting prices where they apply. Setup, equipment and additional licenses are separate.</p>
      <dl className="raw-price-list">
        {combinations.map(example => {
          const items = example.items.map(item => ({ ...item, offer: offerById(item.id)! }));
          const total = items.reduce((sum, item) => sum + item.quantity * item.offer.price.amount, 0);
          const from = items.some(item => item.offer.price.from);
          return <div className="raw-price-row" key={example.name}>
            <dt>{example.name}</dt><dd className="raw-price-value">{`${from ? "From " : ""}${dollars(total)}/month`}</dd>
            <dd className="raw-price-detail">{items.map(({ offer, quantity }) => `${offer.name}${quantity > 1 ? ` (${quantity} ${offer.price.unit}s)` : ""}`).join(" + ")}</dd>
          </div>;
        })}
      </dl>
    </section>
  );
}

export function packageOfferCatalog(pageUrl: string, providerId: string) {
  return {
    "@context": "https://schema.org",
    "@type": "OfferCatalog",
    "@id": `${pageUrl}#offers`,
    name: "RAW monthly IT and specialized care",
    itemListElement: offers.map(offer => packageStructuredOffer(offer, pageUrl, providerId)),
  };
}

export function packageStructuredOffer(offer: Offer, pageUrl: string, providerId: string) {
  return {
    "@type": "Offer",
    name: offer.name,
    url: new URL(packageHref(offer), pageUrl).href,
    itemOffered: { "@type": "Service", name: offer.name, description: offer.summary, areaServed: remoteServiceArea, provider: { "@id": providerId } },
    priceSpecification: {
      "@type": "UnitPriceSpecification",
      ...(offer.price.from ? { minPrice: offer.price.amount } : { price: offer.price.amount }),
      priceCurrency: currency,
      unitText: offer.price.unit === "plan" ? "month" : `${offer.price.unit} per month`,
      ...(offer.price.minimum > 1 && { eligibleQuantity: { "@type": "QuantitativeValue", minValue: offer.price.minimum, unitText: offer.price.unit } }),
    },
  };
}
