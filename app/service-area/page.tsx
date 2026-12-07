import type { Metadata } from "next";
import Link from "next/link";
import { TerrainPreload } from "../../components/terrain-preload";
import { contactServiceLabel, inquiryHref, inquiryQuery, inquirySelection, isOutsideOnSiteArea, type InquirySearchParams } from "../../lib/contact-services";
import { coverageStatement, onSiteServiceArea, publicSearchRobots, remoteServiceArea, serializeStructuredData, serviceTowns, siteUrl } from "../../lib/discovery";
import { billingHref } from "../../lib/launch-offer";
import { quoteOptionById } from "../../lib/service-catalog";

const title = "Nationwide Remote IT & Western Colorado On-Site Services | RAW";
const description = "Work directly with Chris Randall for remote small-business IT, AI and cybersecurity across the United States or schedule an on-site visit in Western Colorado.";
export const metadata: Metadata = {
  title: { absolute: title }, description, alternates: { canonical: "/service-area" }, robots: publicSearchRobots,
  openGraph: { type: "website", title, description, url: "/service-area", images: ["/opengraph-image.png"] },
  twitter: { card: "summary_large_image", title, description, images: ["/opengraph-image.png"] },
};

const areaUrl = siteUrl + "/service-area";
const provider = { "@id": siteUrl + "/#business" };
const coverageData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Service",
      "@id": areaUrl + "#remote-service",
      url: areaUrl + "#remote",
      name: "Remote IT, AI and cybersecurity support",
      description: "Remote troubleshooting, supported IT care, account and device security, backups, software, websites, AI and GIS support.",
      areaServed: remoteServiceArea,
      provider,
    },
    {
      "@type": "Service",
      "@id": areaUrl + "#on-site-service",
      url: areaUrl + "#on-site",
      name: "Scheduled on-site IT and field services",
      description: "Scheduled visits for equipment, office networks, hands-on troubleshooting and GIS field work in Western Colorado.",
      areaServed: onSiteServiceArea,
      provider,
    },
  ],
};

type Props = { searchParams: Promise<InquirySearchParams> };

export default async function ServiceAreaPage({ searchParams }: Props) {
  const selection = inquirySelection(inquiryQuery(await searchParams));
  const selectedService = quoteOptionById(selection.offer)?.name ?? (selection.service ? contactServiceLabel(selection.service) : "");
  const remoteHref = inquiryHref("/contact", { ...selection, delivery: "remote" });
  const outsideOnSiteArea = isOutsideOnSiteArea(selection.location);
  const onSiteHref = inquiryHref("/contact", { ...selection, delivery: outsideOnSiteArea ? "discuss" : "on-site" });
  const anotherLocationHref = inquiryHref("/contact", { ...selection, location: "", delivery: "discuss" });
  return <main id="main-content">
    <TerrainPreload />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeStructuredData(coverageData) }} />
    <header className="raw-hero care-hero"><div className="shell">
      <p className="eyebrow">Areas we serve</p>
      <h1>Remote support nationwide. On-site service in Western Colorado.</h1>
      <p className="raw-hero-intro">{coverageStatement}</p>
      {selectedService && <p className="raw-hero-scope">Asking about <strong>{selectedService}</strong>? Choose how you’d like to get help.</p>}
      <div className="button-row">
        <a className="button button-primary" href="#remote">Explore remote services</a>
        <a className="raw-hero-link" href="#on-site">Find local on-site support</a>
      </div>
    </div></header>
    <div className="shell care-body">
      <section id="remote" className="content-section">
        <h2>Remote services across the United States</h2>
        <p>Work directly with Chris Randall from wherever your small business operates in the United States, including Western Colorado. You agree on the work, price, timing and access before a session. Chris then explains what changed and any next steps.</p>
        <ul className="content-list">
          <li>Computer, account and application troubleshooting, plus ongoing care for supported devices.</li>
          <li>Account and device security, cloud services, backups and agreed recovery checks.</li>
          <li>Business email and account administration for Microsoft 365 and Google Workspace.</li>
          <li>Software setup, integrations, reporting, website design, AI setup and online training.</li>
          <li>GIS configuration, data cleanup, maps and reporting that Chris can deliver remotely.</li>
        </ul>
        <div className="care-links">
          <Link className="button button-primary" href={remoteHref}>Request remote service</Link>
          <Link className="text-link" href={billingHref("/pricing#billing-term", selection.term)}>Compare small-business IT plans</Link>
        </div>
      </section>
      <section id="on-site" className="content-section">
        <h2>Scheduled on-site service in Western Colorado</h2>
        <p>Chris schedules visits generally within about a two-hour drive of Montrose. We agree on the route, date and travel costs before booking. Weather and mountain road conditions can affect scheduling.</p>
        <p>On-site work can include equipment installation, cabling, hardware replacement, hands-on troubleshooting, GPS collection and other field work. If you’re outside the on-site area and need hands-on help, Chris can explain what’s needed and agree on next steps with you or your chosen local technician.</p>
        <Link className="button button-primary" href={onSiteHref}>{outsideOnSiteArea ? "Discuss hands-on work" : "Request an on-site visit"}</Link>
        <h3 id="communities">Communities RAW visits</h3>
        <p>Choose your community to start an inquiry with your town and on-site preference selected. You can choose remote help on the form if you prefer.</p>
        <ul className="care-towns">{serviceTowns.map(town => (
          <li key={town}><Link href={inquiryHref("/contact", { ...selection, location: town, delivery: "on-site" })}>{town}<span aria-hidden="true"> ↗</span></Link></li>
        ))}</ul>
        <Link className="text-link" href={anotherLocationHref}>Ask about another location</Link>
      </section>
    </div>
  </main>;
}
