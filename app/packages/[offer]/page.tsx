import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { inquiryHref, inquiryQuery, inquirySelection, type InquirySearchParams } from "../../../lib/contact-services";
import { BillingTermSelector } from "../../../components/launch-promotion";
import { RecurringPrice } from "../../../components/recurring-price";
import { billingHref, launchOffer, serviceCadenceNote } from "../../../lib/launch-offer";
import { TerrainPreload } from "../../../components/terrain-preload";
import { CoreCoverageDetails, packageStructuredOffer } from "../../../components/service-packages";
import { publicSearchRobots, serializeStructuredData, siteUrl } from "../../../lib/discovery";
import {
  backupScope, corePlans, dollars, monitoringScope, monthlyMinimum, monthlyPrice, offerById,
  offers, packageHref, recoveryScope, recurringScope, rolloverDetail, storageLabel, supportScope,
} from "../../../lib/service-catalog";

type Props = { params: Promise<{ offer: string }>; searchParams: Promise<InquirySearchParams> };

export function generateStaticParams() {
  return offers.map(offer => ({ offer: offer.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const offer = offerById((await params).offer);
  if (!offer) return {};
  const plan = corePlans.find(item => item.id === offer.id);
  const title = `${offer.name}${plan ? " Small Business IT Plan" : ""} | RAW`;
  const minimum = monthlyMinimum(offer);
  const details = plan
    ? `${monthlyPrice(offer)} for up to ${plan.computers} Windows workstations. Includes managed threat protection and ${storageLabel(plan.storageGB)} of pooled off-site backup storage with a ${plan.historyDays}-day recovery-history policy.`
    : `${monthlyPrice(offer)}${minimum ? `, ${minimum}` : ""}. ${offer.summary}`;
  const description = details + " Remote care across the United States. Monthly or discounted six- and twelve-month prepayment.";
  const url = packageHref(offer);
  return {
    title: { absolute: title }, description, alternates: { canonical: url }, robots: publicSearchRobots,
    openGraph: { type: "website", title, description, url, images: ["/opengraph-image.png"] },
    twitter: { card: "summary_large_image", title, description, images: ["/opengraph-image.png"] },
  };
}

export default async function PackagePage({ params, searchParams }: Props) {
  const offer = offerById((await params).offer);
  if (!offer) notFound();
  const query = inquiryQuery(await searchParams);
  query.set("offer", offer.id);
  const selection = inquirySelection(query);
  const contactHref = inquiryHref("/contact", selection, "#inquiry");
  const customHref = inquiryHref("/contact", { ...selection, custom: true }, "#inquiry");
  const termHref = inquiryHref(packageHref(offer), { ...selection, offer: "", service: "", engagement: "" }, "#billing-term");
  const plan = corePlans.find(item => item.id === offer.id);
  const quantity = selection.quantity ? Number(selection.quantity) : undefined;
  const comparison = billingHref(plan ? "/pricing#monthly-it-care" : "/pricing#specialized-care", selection.term);
  return <main id="main-content">
    <TerrainPreload />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeStructuredData({
      "@context": "https://schema.org", ...packageStructuredOffer(offer, siteUrl, siteUrl + "/#business", selection.term, { quantity, custom: selection.custom }),
    }) }} />
    <header className="raw-hero care-hero"><div className="shell care-hero-grid">
      <div><Link className="raw-hero-link" href={comparison}>← Compare {plan ? "monthly IT plans" : "specialized services"}</Link>
        <h1>{offer.name}</h1><p className="raw-hero-intro">{offer.summary}</p>
        <p className="raw-hero-scope">Remote care for supported setups across the United States. RAW schedules any agreed on-site work in Western Colorado.</p>
        <Link className="raw-hero-link" href={inquiryHref("/service-area", selection, "#remote")}>See remote and on-site coverage</Link>
      </div>
      <div className="care-quote">
        <BillingTermSelector href={termHref} term={selection.term} />
        <RecurringPrice option={offer} term={selection.term} quantity={quantity} custom={selection.custom} className="care-rate" />
        {plan && <><p>Threat protection for up to {plan.computers} Windows workstations<br />{storageLabel(plan.storageGB)} of off-site backup · {plan.historyDays}-day history</p><p>Separate onboarding from {dollars(plan.onboarding)}</p></>}
        {offer.id === "critical-workstation-recovery" && <p>Add to a core plan for each selected PC.</p>}
        <Link className="button button-primary" href={contactHref}>{launchOffer.quote}</Link>
        <Link className="raw-hero-link" href={customHref}>Customize this package</Link>
      </div>
    </div></header>
    <div className="shell care-body">
      <section className="content-section"><h2>What’s included</h2>
        {plan && <CoreCoverageDetails plan={plan} />}
        {offer.included.length > 0 && <ul className="care-inclusions">{offer.included.map(item => <li key={item}>{item}</li>)}</ul>}
        <h3>Scope and extra costs</h3><p>{offer.extra}</p>
        <Link className="text-link" href={customHref}>Ask for a custom scope and price</Link>
      </section>
      <section className="content-section care-explainer">
        <h2>{offer.approachTitle}</h2><p>{offer.approach}</p>
        <p>{serviceCadenceNote}</p>
        {plan && <>
          <h3>Who watches for threats?</h3><p>{monitoringScope} We use Level to track workstation health and schedule approved updates. Identity monitoring for Microsoft 365 and office firewall management have their own scopes.</p>
          <h3>Where are backups kept?</h3><p>RAW uses Veeam for workstation backups and Backblaze B2 for off-site retained copies. {backupScope}</p>
          <h3>What happens between reports?</h3><p>{recurringScope}</p>
          {plan.supportHours > 0 && <><h3>How does support time carry over?</h3><p>{supportScope} {rolloverDetail(plan.supportHours)}</p></>}
        </>}
        {!plan && <><h3>When does Chris follow up?</h3><p>Chris reviews actionable outage or backup alerts on agreed support days. Routine care and the listed tests are included. Requested incident recovery uses applicable support time or a separately agreed charge.</p></>}
        {offer.id === "critical-workstation-recovery" && <p>{recoveryScope}</p>}
      </section>
    </div>
  </main>;
}
