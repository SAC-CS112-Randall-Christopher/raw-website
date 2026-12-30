import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { publicSearchRobots } from "../../lib/discovery";
import { pax8Storefront } from "../../lib/storefront";
import "./partners.css";

const title = "Trusted Partners";
const description = "Meet the technology partners and providers we work with for business computers, software licensing, cloud hosting, backup, and cybersecurity.";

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

const providers = [
  {
    name: "DigitalOcean",
    relationship: "Registered Channel Partner",
    description: "We help small businesses plan and manage DigitalOcean cloud hosting for websites and business applications.",
    href: "/cloud-backups",
    linkLabel: "Explore cloud hosting",
    // Standard horizontal RGB logo from DigitalOcean's official logo suite.
    logo: { src: "/partners/digitalocean.png", width: 834, height: 146, includesName: true },
  },
  {
    name: "Google Cloud",
    relationship: "Member of the Google Cloud Partner Network",
    description: "We help small businesses set up Google Workspace, move business email, and organize shared files and staff access.",
    href: "/microsoft-365-google-workspace#google-workspace",
    linkLabel: "Explore Google Workspace support",
    logo: null,
  },
  {
    name: "Microsoft",
    relationship: "Member of the Microsoft AI Cloud Partner Program",
    description: "We help you compare Microsoft 365 plans, move email to Exchange Online, and set up OneDrive and SharePoint so staff can share files securely.",
    href: "/microsoft-365-google-workspace#microsoft-365",
    linkLabel: "Explore Microsoft 365 support",
    logo: null,
  },
  {
    name: "Dell Technologies",
    relationship: "Member of the Dell Technologies Partner Program",
    description: "We help you choose laptops, desktops, and workstations that fit your team’s software and budget, then plan setup and file transfers.",
    href: "/it-services",
    linkLabel: "Explore computer setup and support",
    logo: null,
  },
  {
    name: "Pax8",
    relationship: "Member of the Pax8 Voyager Alliance",
    description: "Browse Microsoft 365, Google Workspace, backup and security tools in RAW’s public catalog. Ask Chris for pricing and help choosing licenses.",
    href: pax8Storefront,
    linkLabel: "Browse RAW’s Pax8 storefront",
    logo: null,
  },
  {
    name: "Veeam",
    relationship: "Member of the Veeam Value-Added Reseller program and the Veeam Cloud & Service Provider program",
    description: "We help you compare Veeam licenses for managed backups, choose how long to keep copies, and test that you can restore files from workstations and servers.",
    href: "/cloud-backups",
    linkLabel: "Explore backup and recovery",
    // Unmodified RGB wordmark from the official Veeam logo kit.
    logo: { src: "/partners/veeam.png", width: 1737, height: 787, includesName: true },
  },
  {
    name: "Arrow Electronics",
    relationship: "Distributor for RAW’s Veeam licensing",
    description: "We source Veeam rental licenses through Arrow. When you add a computer or server, we can review the backup coverage and licensing it needs.",
    href: "/cloud-backups",
    linkLabel: "Review backup options",
    logo: null,
  },
  {
    name: "Backblaze",
    relationship: "Backblaze B2 Cloud Storage MSP",
    description: "We help small businesses use Backblaze B2 Cloud Storage for off-site copies of their backups and plan how to recover them.",
    href: "/cloud-backups",
    linkLabel: "Explore cloud backup",
    // Official horizontal red-and-navy wordmark from Backblaze Partner Resources.
    logo: { src: "/partners/backblaze.png", width: 3000, height: 715, includesName: true },
  },
  {
    name: "Level.io",
    relationship: "Level Affiliate",
    description: "We’ve selected Level for device monitoring, patch management, and remote support on computers we’re authorized to manage.",
    href: "/it-services",
    linkLabel: "Explore managed IT support",
    // Product mark from Level's official site. This is not a partner badge.
    logo: { src: "/partners/level.png", width: 180, height: 180, includesName: false },
  },
  {
    name: "Huntress",
    relationship: "Huntress MSP Partner",
    description: "RAW sets up Huntress Managed EDR for supported business computers. Huntress analysts monitor enrolled devices around the clock and investigate potential threats.",
    href: "/cybersecurity",
    linkLabel: "Explore managed cybersecurity",
    // Official teal wordmark from the Huntress partner website.
    logo: { src: "/partners/huntress.png", width: 718, height: 205, includesName: true },
  },
  {
    name: "Fortinet",
    relationship: "Fortinet Engage Advocate Partner · Integrator",
    description: "We help small businesses choose, configure, and maintain FortiGate® firewalls, including secure remote access and guest Wi-Fi separation.",
    href: "/cybersecurity",
    linkLabel: "Explore firewall and network security",
    // Fortinet’s official black-and-red RGB wordmark, supplied by Chris.
    logo: { src: "/partners/fortinet.png", width: 2421, height: 667, includesName: true },
  },
];

export default function PartnersPage() {
  return (
    <main id="main-content">
      <section className="page-hero">
        <div className="shell page-hero-inner">
          <h1>Trusted partners</h1>
          <p className="lead">{description}</p>
        </div>
      </section>

      <div className="shell partners-layout">
        <ul className="partners-list" role="list" aria-label="Technology partners and providers">
          {providers.map((provider) => (
            <li className="partner-profile" key={provider.name}>
              <h2 className="partner-identity">
                {provider.logo && (
                  <Image
                    src={provider.logo.src}
                    width={provider.logo.width}
                    height={provider.logo.height}
                    className={provider.logo.includesName ? "partner-wordmark" : "partner-mark"}
                    alt={provider.logo.includesName ? provider.name : ""}
                    unoptimized
                  />
                )}
                {!provider.logo?.includesName && provider.name}
              </h2>
              <p className="partner-relationship">{provider.relationship}</p>
              <p className="partner-description">{provider.description}</p>
              {provider.href === pax8Storefront
                ? <a className="text-link" href={provider.href}>{provider.linkLabel} ↗</a>
                : <Link className="text-link" href={provider.href}>{provider.linkLabel}</Link>}
            </li>
          ))}
        </ul>
        <p className="partner-trademark">Fortinet® and FortiGate® are trademarks of Fortinet, Inc. Veeam is a registered trademark of Veeam Software.</p>

        <section className="partner-project" aria-labelledby="partner-project-heading">
          <div>
            <h2 id="partner-project-heading">Planning an IT project?</h2>
            <p>We’ll discuss who owns the accounts, what the service costs, and who handles ongoing support.</p>
          </div>
          <Link className="button button-primary" href="/contact">Talk to Chris</Link>
        </section>
      </div>
    </main>
  );
}
