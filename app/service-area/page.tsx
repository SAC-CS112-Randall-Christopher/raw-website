import type { Metadata } from "next";
import Link from "next/link";
import { TerrainPreload } from "../../components/terrain-preload";
import { publicSearchRobots, serviceTowns } from "../../lib/discovery";
import { customPackageHref } from "../../lib/service-catalog";

const title = "Small-business IT support across Western Colorado | RAW";
const description = "Based in Montrose, RAW offers remote IT care and scheduled on-site visits to Western Colorado communities including Grand Junction, Fruita, Clifton, Gunnison and Telluride.";
export const metadata: Metadata = {
  title: { absolute: title }, description, alternates: { canonical: "/service-area" }, robots: publicSearchRobots,
  openGraph: { type: "website", title, description, url: "/service-area", images: ["/opengraph-image.png"] },
  twitter: { card: "summary_large_image", title, description, images: ["/opengraph-image.png"] },
};

export default function ServiceAreaPage() {
  return <main id="main-content">
    <TerrainPreload />
    <header className="raw-hero care-hero"><div className="shell">
      <p className="eyebrow">Areas we serve</p><h1>IT support in Montrose and across Western Colorado.</h1>
      <p className="raw-hero-intro">Work directly with Chris Randall for remote troubleshooting, ongoing IT care and scheduled visits to your business.</p>
      <div className="button-row"><a className="button button-primary" href="#communities">Find your community</a><Link className="raw-hero-link" href="/pricing#monthly-it-care">Compare IT care plans</Link></div>
    </div></header>
    <div className="shell care-body">
      <section id="communities" className="content-section"><h2>Where we work</h2>
        <p>We schedule on-site work in communities within about a two-hour drive of Montrose. Choose your community to start an enquiry with your location already selected.</p>
        <ul className="care-towns">{serviceTowns.map(town => <li key={town}><Link href={`/contact?location=${encodeURIComponent(town)}`}>{town}<span aria-hidden="true"> ↗</span></Link></li>)}</ul>
        <Link className="text-link" href="/contact">Ask about another location</Link>
      </section>
      <section className="content-section care-explainer"><h2>Remote help or a visit?</h2>
        <h3>When can you help remotely?</h3><p>Account access, software issues and backup checks can often be handled over a remote session. We agree on access before connecting to your computer.</p>
        <h3>Can you come to our office?</h3><p>For Wi-Fi, equipment or work that needs someone on-site, Chris checks the route to your address and confirms the appointment and travel cost with you. Weather and mountain road conditions can affect scheduling.</p>
        <h3>What if we already have IT tools?</h3><p>Start with the devices, accounts and backups you already use. We’ll agree which work RAW takes on, who handles alerts and what it costs.</p>
        <div className="care-links"><Link className="text-link" href={customPackageHref}>Build a custom package</Link><Link className="text-link" href="/contact?engagement=one-time">Request one-time help</Link></div>
      </section>
    </div>
  </main>;
}
