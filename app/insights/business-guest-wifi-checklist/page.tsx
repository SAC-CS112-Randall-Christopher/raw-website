import Link from "next/link";
import { serializeStructuredData, siteUrl } from "../../../lib/discovery";
import { careGuideMetadata } from "../care-guide";
import { itCareGuides } from "../it-care-guides";

const guide = itCareGuides.guestWifi;
const path = "/insights/" + guide.slug;
const published = guide.date;

export const metadata = careGuideMetadata(guide);

export default function Page() {
  const url = siteUrl + path;
  const article = {
    "@context": "https://schema.org",
    "@type": "Article",
    "@id": url + "#article",
    mainEntityOfPage: url,
    headline: guide.title,
    description: guide.description,
    datePublished: published,
    dateModified: published,
    author: { "@id": siteUrl + "/#business" },
    publisher: { "@id": siteUrl + "/#business" },
  };

  return (
    <main id="main-content">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeStructuredData(article) }} />
      <article>
        <header className="article-hero"><div className="shell article-hero-inner">
          <nav className="breadcrumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><Link href="/insights">Insights</Link></nav>
          <p className="eyebrow">{guide.category}</p>
          <h1>{guide.title}</h1>
          <p className="article-deck">{guide.description}</p>
          <div className="article-byline"><span>Randall Automation Works</span><span aria-hidden="true">&bull;</span><time dateTime={published}>December 27, 2026</time></div>
        </div></header>
        <div className="shell article-layout">
          <aside className="article-toc" aria-label="Article contents">
            <p className="article-toc-title">In this guide</p>
            <nav><a href="#scope">List devices</a><a href="#boundary">Agree on boundaries</a><a href="#test">Test before reopening</a><a href="#handoff">Keep a handoff</a></nav>
          </aside>
          <div className="article-body">
            <section id="scope">
              <h2>Start with what must keep working</h2>
              <p>Before replacing a router or opening Wi-Fi to customers, list the devices that rely on it. A small office might have staff laptops, a shared printer, a network storage device and a visitor’s phone. A restaurant or shop may also have payment terminals, cameras or equipment that needs a specific vendor configuration. Do not move these devices without checking their requirements and agreeing on an interruption window.</p>
              <p>Synthetic example: a four-person office wants visitors to reach the internet but not its printer, shared storage or router controls. Employees need internet and their approved printer and storage access. Write these requirements down rather than choosing a new router first.</p>
            </section>
            <section id="boundary">
              <h2>A guest network name alone is not enough</h2>
              <p>The <a href="https://www.ftc.gov/business-guidance/small-businesses/cybersecurity">FTC’s small-business cybersecurity guidance</a> recommends keeping guest Wi-Fi separate from the business network. A separate Wi-Fi name helps people choose the intended connection, but a name by itself does not prove traffic is isolated. Ask your IT provider to check the router or firewall rules and wireless access-point configuration and confirm whether the equipment supports the intended separation.</p>
              <p>Keep business devices on an approved, protected network and guest devices on an internet-only connection where appropriate. Use supported encryption and an agreed administrative access method. If a visitor needs a work document, share that file through its approved account and permissions instead of giving the visitor business Wi-Fi credentials.</p>
              <p>For equipment that cannot use the existing guest network, discuss a separate, supported setup rather than broadening access across the office. A payment environment may require its own controls and provider review; a guest network test is not a payment-security compliance assessment.</p>
            </section>
            <section id="test">
              <h2>Ask for an allowed and a denied test</h2>
              <ol>
                <li>Schedule changes outside critical business activity and preserve a verified configuration backup and rollback plan. Use approved test devices and test targets, not active payment terminals or customer records.</li>
                <li>From the guest test device, open a normal public website. Then have the provider verify that the test device cannot connect to an approved representative business-network test endpoint or the router’s internal management interface. A failed attempt alone does not establish isolation: confirm the target is available from the authorized test network.</li>
                <li>From an authorized staff device, confirm approved internet access and the required business workflow using harmless sample data. Record which access was intended and which was denied. If a required connection fails, stop and restore the approved previous configuration or ask the responsible provider to investigate.</li>
              </ol>
              <p>For the fictional office, a useful acceptance record says: guest web access works; guest access to the known test printer endpoint and management interface is denied; approved staff printer and sample file access still work. These checks demonstrate only the paths tested. Additional devices, wireless mesh nodes and future changes may need their own checks.</p>
            </section>
            <section id="handoff">
              <h2>Keep a record your business can use later</h2>
              <p>Ask for a private handoff listing the device owner, Wi-Fi names and purposes, authorized administration method, approved routes, test outcomes, backup location and person responsible for future changes. Store credentials separately in an approved password manager, not in the handoff or a broadly shared ticket. If you change access points or firewall settings, repeat the relevant checks.</p>
              <p>If visitors also need a particular cloud file, read the <Link href="/insights/external-file-sharing-checklist">external file sharing checklist</Link>. Network separation is not a replacement for account permissions.</p>
              <p><Link href={guide.next.href}>{guide.next.label}</Link>, review <Link href="/packages/office-network-care">ongoing firewall management</Link>, or <Link href="/contact?service=it">ask about your current setup</Link>.</p>
            </section>
          </div>
        </div>
      </article>
    </main>
  );
}
