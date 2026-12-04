import type { Metadata } from "next";
import Link from "next/link";
import { publicSearchRobots } from "../../lib/discovery";
import "./partners.css";

const title = "Technology Partners";
const description = "Technology partners of Randall Automation Works and how we help Western Colorado businesses plan and manage cloud hosting.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/partners" },
  robots: publicSearchRobots,
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "Randall Automation Works",
    title,
    description,
    url: "/partners",
    images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: "Randall Automation Works" }],
  },
  twitter: { card: "summary_large_image", title, description, images: ["/opengraph-image.png"] },
};

const partners = [
  {
    name: "DigitalOcean",
    relationship: "Registered Channel Partner",
    service: "Cloud infrastructure",
    description: "We can help you plan and manage DigitalOcean cloud infrastructure for websites and business applications.",
    href: "/cloud-backups",
    linkLabel: "Explore cloud and backup services",
  },
];

export default function PartnersPage() {
  return (
    <main id="main-content">
      <section className="page-hero">
        <div className="shell page-hero-inner">
          <h1>Technology partners</h1>
          <p className="lead">Meet the technology providers we work with and see where Randall Automation Works can help.</p>
        </div>
      </section>

      <div className="shell partners-layout">
        <section aria-label="Partner directory">
          <ul className="partners-list">
            {partners.map((partner) => (
              <li className="partner-profile" key={partner.name}>
                <p className="partner-service">{partner.service}</p>
                <h2>{partner.name}</h2>
                <p className="partner-relationship">{partner.relationship}</p>
                <p className="partner-description">{partner.description}</p>
                <Link className="text-link" href={partner.href}>{partner.linkLabel}</Link>
              </li>
            ))}
          </ul>
        </section>

        <aside className="partner-project" aria-labelledby="partner-project-heading">
          <h2 id="partner-project-heading">Planning a hosting project?</h2>
          <p>Before setup, we’ll agree with you on:</p>
          <ul>
            <li>Who owns the accounts and manages access</li>
            <li>Which hosting and support costs to expect</li>
            <li>Who handles backups and recovery</li>
          </ul>
          <Link className="button button-primary" href="/contact?service=cloud">Talk to Chris about hosting</Link>
        </aside>
      </div>
    </main>
  );
}
