import type { Metadata } from "next";
import Link from "next/link";
import { RecurringPrice } from "../../components/recurring-price";
import { billingHref, billingTerm, formatCents } from "../../lib/launch-offer";
import { includedWebProtection, offerContactHref, residentialExtras, residentialPlans, residentialSupportScope } from "../../lib/service-catalog";
import { siteUrl } from "../../lib/discovery";

const title = "Personal & Family Tech Support | RAW";
const description = "Compare monthly remote help for one person or two. Get everyday computer support, safer browsing setup and backup for the computer files you choose.";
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
      <p>Get help with a stubborn update, a suspicious pop-up or a missing file. Choose support for yourself or share a plan with someone you care about.</p>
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
            <li>Up to {plan.backupGB} GB of computer file backup</li>
            <li>{plan.scheduling}</li>
          </ul>
          <Link className="button button-primary" href={billingHref(offerContactHref(plan) + "#inquiry", term)}>Request {name} quote</Link>
        </article>;
      })}
    </div>
    <section className="content-section">
      <h2>What both plans cover</h2>
      <ul className="card-details">
        <li><strong>Everyday computer help.</strong> Use your scheduled time for updates, Wi-Fi and printer connection problems, or common app and browser issues.</li>
        <li><strong>Backup for files you choose.</strong> Agree on folders such as Documents and Pictures on a covered computer. If a backed-up file goes missing, use your support time to get help restoring it.</li>
        <li><strong>Safer browsing setup.</strong> Where supported, turn on protections that warn you about suspicious sites and downloads and reduce scam ads.</li>
      </ul>
      <details>
        <summary>See browser protection settings</summary>
        <p>{includedWebProtection}</p>
      </details>
      <p>With Family, either person can request help for the covered computer. Use part of the monthly time once a quarter to check backup status and decide what needs attention next.</p>
    </section>
    <section className="content-section">
      <h2>How tablet help works</h2>
      <p>Choose a supported tablet as your Personal plan device or request one as a paid add-on. During a scheduled session, Chris can talk you through updates, Wi-Fi, everyday apps, and checking iCloud or Google backup settings while you use the tablet.</p>
      <p>Tablet backups use your own Apple or Google account and its storage plan. RAW’s backup allowance applies to computer files.</p>
    </section>
    <section className="content-section">
      <h2>Optional extra devices</h2>
      <p>{residentialSupportScope} Enter the extra devices on the quote form so Chris can confirm compatibility and backup needs.</p>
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
      <p>Chris confirms any separate setup costs and rates for extra time in writing before service starts. When a job needs more time than the plan includes, you can approve the extra work before it goes ahead.</p>
      <p>Paying for a parent? They decide when to accept help and what to share.</p>
      <Link className="text-link" href={billingHref("/pricing#monthly-it-care", term)}>Compare business IT plans</Link>
    </section>
  </main>;
}
