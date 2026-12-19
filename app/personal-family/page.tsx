import type { Metadata } from "next";
import Link from "next/link";
import { RecurringPrice } from "../../components/recurring-price";
import { billingHref, billingTerm, formatCents } from "../../lib/launch-offer";
import { includedWebProtection, offerContactHref, residentialExtras, residentialPlans, residentialSupportScope, setupRates } from "../../lib/service-catalog";
import { siteUrl } from "../../lib/discovery";

const title = "Personal & Family Tech Support | RAW";
const description = "Compare home tech support plans with Level computer monitoring, security setup, file backup and scheduled remote help.";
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
      <p>Get a computer that’s checked for common problems, help keeping it secure, and someone to call when an update, printer or missing file gets in your way.</p>
    </header>
    <div className="package-notes">
      {residentialPlans.map(plan => {
        const name = plan.name.replace("Residential ", "");
        const isPersonal = plan.id === "residential-personal";
        return <article key={plan.id} className="package-card">
          <h2>{name}</h2>
          <RecurringPrice option={plan} term={term} />
          <p><strong>{plan.members}</strong> · {plan.devices}</p>
          {isPersonal && <p>Choose a tablet for guided help. Monitoring, computer security and file backup apply to an enrolled computer.</p>}
          <ul className="card-details">
            <li><strong>Computer monitoring with Level RMM.</strong> Level flags low disk space and shows available updates. Chris schedules supported updates for your enrolled computer.</li>
            <li><strong>Antivirus and safer browsing.</strong> Chris checks antivirus and firewall settings, including Microsoft Defender Antivirus on Windows, and adds scam-site blocking and download warnings where supported.</li>
            <li><strong>File backup and restore help.</strong> Up to {plan.backupGB} GB of computer file backup for folders you choose, such as Documents and Pictures. Help restoring a backed-up file uses your support time.</li>
            <li><strong>Remote tech help.</strong> {plan.support} for Wi-Fi, printer, app and update problems. {plan.scheduling}.{!isPersonal && " Use your monthly time for the check-in to review backups and device health together."}</li>
            <li><strong>Planned customer portal.</strong> Once available, you’ll be able to sign in to see your enrolled computer’s health, free disk space and last check-in.</li>
          </ul>
          <Link className="button button-primary" href={billingHref(offerContactHref(plan) + "#inquiry", term)}>Request {name} quote</Link>
        </article>;
      })}
    </div>
    <section className="content-section">
      <h2>How computer monitoring works</h2>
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
      <h2>Optional extra devices</h2>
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
      <p>Paying for a parent? They decide when to accept help and what to share.</p>
      <Link className="text-link" href={billingHref("/pricing#monthly-it-care", term)}>Compare business IT plans</Link>
    </section>
  </main>;
}
