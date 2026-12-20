import type { Metadata } from "next";
import Link from "next/link";
import { siteUrl } from "../../lib/discovery";
import { billingHref, billingTerm, formatCents } from "../../lib/launch-offer";
import { corePlans, includedWebProtection, localImageScope, monitoringScope, offerContactHref, packageHref, residentialExtras, residentialPlans, setupRates } from "../../lib/service-catalog";

const title = "What’s included in RAW tech support plans | RAW";
const description = "See how monitoring, browser setup, remote support, backup checks, restores, support banking and device limits work for home and small business plans.";
const url = siteUrl + "/whats-included";
export const metadata: Metadata = { title: { absolute: title }, description, alternates: { canonical: url },
  openGraph: { type: "website", title, description, url, images: ["/opengraph-image.png"] },
  twitter: { card: "summary_large_image", title, description, images: ["/opengraph-image.png"] },
};

const topics = [
  ["monitoring", "Monitoring", "Low disk space can interrupt updates. On a supported computer, approve enrollment and keep it online so we can review warnings. Alerts can be delayed while it’s offline. " + monitoringScope + " Any repair beyond your allowance needs a separate quote."],
  ["safer-browsing", "Safer browsing", "A warning may stop a fake download. Tell us about work policies and any sites you need before setup. " + includedWebProtection + " No filter catches every scam."],
  ["remote-support", "Remote support", "For a printer issue, book a session, stay present and approve screen sharing. You can end it at any time. Scheduled help uses the time in your plan. IT Essentials and time beyond your allowance are billed separately by agreement."],
  ["backup-and-restores", "Backup and restores", "Choose the computer folders that matter, such as your invoices. A successful backup is only the first step. IT Essentials checks a sample file quarterly, Care rotates monthly and Plus adds off-site full images for two named Windows PCs, monthly file checks and a quarterly isolated exercise alternating between them. A restore request can use support time or require a separate quote. Recovery time depends on the hardware, connection and data. " + localImageScope],
  ["support-banking", "Support banking", "For new Care and Plus agreements, use current time first. At month-end half the unused monthly time goes into the bank once, up to three monthly allowances. Use 20 of 60 Care minutes and save 20. With 170 already banked, only 10 fit. With a full bank, none do. Banked time never expires or earns more time. Care can use four hours including this month and Plus can use eight. Prepaying changes the service price only. Existing signed terms still apply."],
  ["device-limits", "Device limits", "Family covers two computers sharing 512 GB and 30 scheduled minutes. A payer or helper uses no slot and gets no automatic access. Personal can substitute a tablet for its computer. Tablets get guided help using your own cloud account, without a PC agent, monitoring, PC backup or an image. Smartphones are outside these plans."],
  ["optional-services", "Optional services", "At home, extra devices share your existing allowance. " + residentialExtras.map(item => item.name + " " + formatCents(item.price.amountCents) + "/month").join(" · ") + ". Setup costs " + formatCents(setupRates.device) + " per new computer or tablet and " + formatCents(setupRates.physicalServer) + " per physical server. A VM on that server adds no physical setup fee. Request a separate price for workloads, mailbox protection, unusual restores, hardware, repairs or migration."],
] as const;

export default async function Included({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const query = await searchParams;
  const term = billingTerm(typeof query.term === "string" ? query.term : null)?.id ?? "monthly";
  const home = residentialPlans.find(item => item.id === query.plan);
  const business = corePlans.find(item => item.id === query.plan);
  const plan = home ?? business;
  const back = home ? "/personal-family#" + home.id : business ? packageHref(business) : "/pricing#monthly-it-care";
  return <main id="main-content" className="shell plan-page included-guide">
    <Link className="text-link" href={billingHref(back, term)}>← Back to {plan?.name ?? "small business plans"}</Link>
    <h1>What’s included</h1>
    <p>Compare the checks we do, what we need from you and when an extra charge may apply.</p>
    <nav aria-label="Coverage topics">{topics.map(([id, heading]) => <a className="text-link" href={"#" + id} key={id}>{heading}</a>)}</nav>
    {topics.map(([id, heading, copy]) => <section className="content-section" id={id} tabIndex={-1} key={id}>
      <h2>{heading}</h2><p>{copy}</p>
    </section>)}
    <div className="care-links">
      {plan && <Link className="button button-primary" href={billingHref(offerContactHref(plan) + "#inquiry", term)}>Request a quote for {plan.name}</Link>}
      <Link className="text-link" href={billingHref("/personal-family", term)}>Personal &amp; Family</Link>
      <Link className="text-link" href={billingHref("/pricing#monthly-it-care", term)}>Small Business</Link>
    </div>
  </main>;
}
