import type { Metadata } from "next";
import Link from "next/link";
import { BillingTermSelector } from "../../components/launch-promotion";
import { structuredOffer } from "../../components/service-packages";
import { RecurringPrice } from "../../components/recurring-price";
import { billingHref, billingTerm, formatCents } from "../../lib/launch-offer";
import { includedWebProtection, offerContactHref, residentialExtras, residentialPlans, residentialSupportScope, setupRates } from "../../lib/service-catalog";
import { siteUrl } from "../../lib/discovery";

const title = "Personal & Family Tech Support | RAW";
const description = "Compare Personal for one device and Family for two computers. See monthly prices, one-time setup, computer file backup and guided tablet support.";
const url = siteUrl + "/personal-family";
export const metadata: Metadata = {
  title: { absolute: title }, description, alternates: { canonical: url },
  openGraph: { title, description, url, images: ["/opengraph-image.png"] },
  twitter: { card: "summary_large_image", title, description, images: ["/opengraph-image.png"] },
};

type Props = { searchParams: Promise<{ term?: string | string[] }> };

export default async function HouseholdPage({ searchParams }: Props) {
  const value = (await searchParams).term;
  const term = billingTerm(typeof value === "string" ? value : null)?.id ?? "monthly";
  return <main id="main-content" className="shell plan-page household">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
      "@context": "https://schema.org", "@type": "OfferCatalog", name: "Personal & Family",
      itemListElement: residentialPlans.map(plan => structuredOffer({ ...plan,
        description: [plan.devices, plan.backupGB + " GB shared for computer files", plan.support,
          "Guided tablets use your own cloud account. Setup per newly enrolled device " + formatCents(setupRates.device)].join(" · "),
      }, "/personal-family#" + plan.id, url, siteUrl + "/#business", term)),
    }) }} />
    <header>
      <p className="eyebrow">Remote tech support across the U.S.</p>
      <h1>Personal &amp; Family</h1>
      <p>Get a computer that’s checked for common problems, help keeping it secure, and someone to call when an update, printer or missing file gets in your way.</p>
    </header>
    <BillingTermSelector href="/personal-family#billing-term" term={term} />
    <div className="package-notes home-comparison">
      {residentialPlans.map(plan => {
        const name = plan.name.replace("Residential ", "");
        const isPersonal = plan.id === "residential-personal";
        return <article id={plan.id} key={plan.id} className="package-card">
          <h2>{name}</h2>
          <RecurringPrice option={plan} term={term} />
          <strong>{plan.devices}</strong>
          <ul className="card-details">
            <li>{plan.backupGB} GB {isPersonal ? "for computer files" : "shared for computer files"}</li>
            <li>{plan.support}</li>
            <li>{plan.scheduling}</li>
            {isPersonal && <li>Choose a tablet for guided help only.</li>}
          </ul>
          <div className="offer-actions">
            <Link className="button button-primary" aria-label={"Request a quote for " + name} href={billingHref(offerContactHref(plan) + "#inquiry", term)}>Request a quote</Link>
            <Link className="text-link" aria-label={"See what’s included with " + name} href={billingHref("/whats-included?plan=" + plan.id, term)}>See what’s included</Link>
          </div>
        </article>;
      })}
    </div>
    <section className="content-section">
      <h2>What both plans cover on computers</h2>
      <p>We review low disk space, updates, antivirus and firewall settings on supported computers. Huntress analyst monitoring depends on licensing and verified activation. RAW responds during your agreed service hours.</p>
      <p>Choose folders to protect, such as Documents and Pictures. Help restoring a backed-up file uses your support time. Ask for a compatibility review if you want a local image on an external drive.</p>
      <p>Chris installs the Level agent with your permission. It checks device health in the background. At setup, you’ll agree on which updates to schedule and how Chris follows up on alerts. Chris asks for your approval before starting a remote screen-sharing session.</p>
      <details>
        <summary>See browser protection settings</summary>
        <p>{includedWebProtection}</p>
      </details>
    </section>
    <section className="content-section">
      <h2>How tablet help works</h2>
      <p>Choose a supported tablet as your Personal plan device or request one as a paid add-on. During a scheduled session, Chris can talk you through updates, Wi-Fi, everyday apps, and checking iCloud or Google backup settings while you use the tablet.</p>
      <p>Tablet backups use your own Apple or Google account and its storage plan. RAW’s backup allowance applies to computer files.</p>
    </section>
    <section className="content-section">
      <h2>Add-ons for your household</h2>
      <p>Each additional computer or tablet has a one-time {formatCents(setupRates.device)} setup fee. {residentialSupportScope} Enter the extra devices on the quote form so Chris can confirm compatibility and backup needs.</p>
      {residentialExtras.map(extra => <div className="raw-price-row" key={extra.id}>
        <strong>{extra.name}</strong><span className="raw-price-value">{formatCents(extra.price.amountCents)}/month each</span>
      </div>)}
    </section>
    <section className="content-section">
      <h2>Email protection &amp; backup</h2>
      <p><strong>Optional add-on · Separate quote</strong></p>
      <p>Want help securing your Gmail or Microsoft account and backing up your email? Select the email option on either plan’s quote form. Chris will check which protections and recovery options your account supports, including Outlook.com.</p>
      <p>Neither plan includes email protection or mailbox backup. Your computer backup allowance covers computer files only.</p>
    </section>
    <section className="content-section">
      <h2>How help at home works</h2>
      <p>Setup is {formatCents(setupRates.device)} per computer or tablet, charged once per device. Prepayment discounts apply only to monthly service. Chris confirms rates for extra time before service starts. When a job needs more time than the plan includes, you can approve the extra work before it goes ahead.</p>
      <p>Paying for a parent? They decide when to accept help and what to share. A payer or helper does not take a device slot. Smartphones are outside these plans.</p>
      <div className="care-links">
        <Link className="text-link" href={billingHref("/contact?service=it&engagement=ongoing&custom=yes#inquiry", term)}>Request a custom home quote</Link>
        <Link className="text-link" href={billingHref("/pricing#monthly-it-care", term)}>Compare small business plans</Link>
      </div>
    </section>
  </main>;
}
