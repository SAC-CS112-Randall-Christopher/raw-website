import type { Metadata } from "next";
import Link from "next/link";
import { RecurringPrice } from "../../components/recurring-price";
import { billingHref, billingTerm, formatCents } from "../../lib/launch-offer";
import { includedWebProtection, offerContactHref, residentialExtras, residentialPlans } from "../../lib/service-catalog";
import { siteUrl } from "../../lib/discovery";

const title = "Personal & Family Tech Support | RAW";
const description = "Get help with your computer or tablet at home. Compare monthly support for one person or two, computer backups and additional devices.";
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
    <header>
      <p className="eyebrow">Remote tech support across the U.S.</p>
      <h1>Personal &amp; Family</h1>
      <p>Stuck on a suspicious pop-up, a new tablet or a missing file? Get help from Chris for yourself or someone you care about.</p>
    </header>
    <div className="package-notes">
      {residentialPlans.map(plan => {
        const name = plan.name.replace("Residential ", "");
        return <article key={plan.id} className="package-card">
          <h2>{name}</h2>
          <RecurringPrice option={plan} term={term} />
          <strong>{plan.members}</strong>
          <ul className="card-details">
            <li>{plan.devices}</li>
            <li>{plan.support}</li>
            <li>{plan.backupGB} GB of computer backup</li>
            <li>{plan.scheduling}</li>
          </ul>
          <Link className="button button-primary" href={billingHref(offerContactHref(plan) + "#inquiry", term)}>Request {name} quote</Link>
        </article>;
      })}
    </div>
    <section className="content-section">
      <h2>Help avoiding online scams</h2>
      <p>{includedWebProtection}</p>
    </section>
    <section className="content-section">
      <h2>Need another device covered?</h2>
      <p>Choose a plan above, then enter only the extra devices on the quote form.</p>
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
      <p>Tell Chris which devices you use. He’ll confirm compatibility, setup costs and rates for extra time in writing before service starts.</p>
      <p>Tablet support includes guidance while you’re present. Tablet backups use your own Apple or Google account. The backup space above applies only to a covered computer.</p>
      <p>Paying for a parent? They decide when to accept help and what to share.</p>
      <Link className="text-link" href={billingHref("/pricing#monthly-it-care", term)}>Compare business IT plans</Link>
    </section>
  </main>;
}
