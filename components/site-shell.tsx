import Link from "next/link";
import Image from "next/image";
import { MobileNav } from "./mobile-nav";
import { GoogleAnalyticsPreference } from "./google-analytics-preference";
import { companyProfiles, publicServices } from "../lib/discovery";

const contactEmail = "chris@randallautomationworks.com";
export const contactEmailLink = `mailto:${contactEmail}`;
const contactPhone = "(970) 787-2161";
const contactPhoneLink = "tel:+19707872161";
export const bookingLink = "https://calendar.app.google/Qwnjw6tS5TdDo5Hh7";

export const primaryNav = [
  { href: "/it-services", label: "IT Services" },
  { href: "/pricing#monthly-it-care", label: "Monthly IT Care" },
  { href: "/services", label: "All Services" },
  { href: "/pricing", label: "Pricing" },
  { href: "/service-area", label: "Areas We Serve" },
  { href: "/about", label: "About" },
];

function Mark() {
  return <><Image className="brand-logo" src="/brand/raw-logo-horizontal-dark.svg" alt="" width={960} height={180} unoptimized /><span className="brand-compact" aria-hidden="true"><Image src="/brand/raw-mark.svg" alt="" width={420} height={220} unoptimized /><span>AI &amp; IT<br />Services</span></span></>;
}

export function Header() {
  return (
    <header className="site-header">
      <div className="shell header-inner">
        <Link className="brand" href="/" aria-label="Randall Automation Works home, AI &amp; IT Services">
          <Mark />
        </Link>
        <nav className="desktop-nav" aria-label="Primary navigation">
          {primaryNav.map((item) => (
            <Link key={item.href} href={item.href}>{item.label}</Link>
          ))}
          <Link className="nav-contact" href="/contact">Contact Chris</Link>
        </nav>
        <MobileNav items={primaryNav} bookingLink={bookingLink} />
      </div>
    </header>
  );
}

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="shell footer-grid">
        <div className="footer-brand">
          <Link className="brand brand-light" href="/" aria-label="Randall Automation Works home">
            <Mark />
          </Link>
          <p>AI &amp; IT services for small businesses.<br />Montrose · Western Colorado.</p>
          <div className="footer-contact">
            <a href={contactEmailLink}>{contactEmail}</a>
            <a href={contactPhoneLink}>{contactPhone}</a>
            <a href={bookingLink} target="_blank" rel="noreferrer">Book a free 30-minute consultation</a>
          </div>
          <p aria-label="RAW company profiles">{companyProfiles.map(({ label, url }, index) => <span key={url}>{index > 0 && " · "}<a href={url} rel="me">{label}</a></span>)}</p>
        </div>
        <div>
          <h2>Services</h2>
          {publicServices.map(({ href, label }) => <Link key={href} href={href}>{label}</Link>)}
          <Link href="/services">All services</Link>
        </div>
        <div>
          <h2>More ways to help</h2>
          <Link href="/small-businesses">Small businesses</Link>
          <Link href="/utilities-and-special-districts">Utilities & special districts</Link>
          <Link href="/gis-and-field-operations">GIS & GPS field work</Link>
          <Link href="/gis-modernization">GIS modernization</Link>
          <Link href="/responsible-ai-and-security">Custom AI Assistants</Link>
          <a href="https://connectedfrontiers.com/">Connected Frontiers</a>
        </div>
        <div>
          <h2>Working with RAW</h2>
          <Link href="/service-area">Areas We Serve</Link>
          <Link href="/about">About</Link>
          <Link href="/how-engagements-work">How it works</Link>
          <Link href="/pricing">Pricing</Link>
          <Link href="/frequently-asked-questions">Common questions</Link>
          <Link href="/workflow-automation-examples">Examples</Link>
          <Link href="/insights">Insights</Link>
          <Link href="/contact">Contact</Link>
          <Link href="/contact#existing-client-help">Existing-client help</Link>
          <Link href="/#reviews">Reviews &amp; feedback</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms & professional disclaimer</Link>
        </div>
      </div>
      <div className="shell footer-bottom">
        <span>Based in Montrose, serving Grand Junction and communities across Western Colorado.</span>
        <span>© {new Date().getFullYear()} Randall Automation Works</span>
      </div>
      <div className="shell"><GoogleAnalyticsPreference /></div>
    </footer>
  );
}
