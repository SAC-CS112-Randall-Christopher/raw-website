import Link from "next/link";
import { billingHref, billingTermLabel, billingTerms, launchOffer, termChargeNote, type BillingTermId } from "../lib/launch-offer";
import { customPackageHref } from "../lib/service-catalog";

export function LaunchPromotion() {
  return <section className="raw-support-section launch-promotion" aria-labelledby="launch-offer-title">
    <div className="shell raw-support-inner">
      <div>
        <p className="eyebrow">{launchOffer.label}</p>
        <h2 id="launch-offer-title">{launchOffer.headline}</h2>
        <p>{launchOffer.message}</p>
      </div>
      <div>
        <p>{launchOffer.coverage}</p>
        <p><strong>{launchOffer.savings}</strong></p>
        <div className="care-links">
          <Link className="button button-primary" href="/pricing#billing-term">{launchOffer.compare}</Link>
          <Link className="text-link" href={customPackageHref + "#inquiry"}>{launchOffer.quote}</Link>
        </div>
      </div>
    </div>
  </section>;
}

export function BillingTermSelector({ href, term }: { href: string; term: BillingTermId }) {
  return <section className="billing-term" id="billing-term" aria-labelledby="billing-term-title">
    <h2 id="billing-term-title">{launchOffer.label}</h2>
    <p>{launchOffer.savings} Prepaid terms are paid in full upfront. {termChargeNote}</p>
    <nav aria-label="Billing term" className="billing-choices">
      {billingTerms.map(option => (
        <Link key={option.id} href={billingHref(href, option.id)} aria-current={option.id === term ? "true" : undefined}>
          {billingTermLabel(option)}
        </Link>
      ))}
    </nav>
  </section>;
}
