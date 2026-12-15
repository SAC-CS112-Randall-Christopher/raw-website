import type { Metadata } from "next";
import Link from "next/link";
import { bookingLink, contactEmailLink } from "../components/site-shell";
import { LaunchPromotion } from "../components/launch-promotion";
import { TerrainPreload } from "../components/terrain-preload";
import { inquiryHref } from "../lib/contact-services";
import { publicSearchRobots, smallBusinessDescription, smallBusinessTitle } from "../lib/discovery";

export const metadata: Metadata = {
  title: { absolute: smallBusinessTitle },
  description: smallBusinessDescription,
  alternates: { canonical: "/" },
  robots: publicSearchRobots,
  openGraph: {
    type: "website", locale: "en_US", siteName: "Randall Automation Works", url: "/",
    title: smallBusinessTitle,
    description: smallBusinessDescription,
    images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: "RAW — AI & IT Services for Small Businesses" }],
  },
  twitter: {
    card: "summary_large_image", title: smallBusinessTitle,
    description: smallBusinessDescription, images: ["/opengraph-image.png"],
  },
};

const services = [
  {
    id: "it", title: "IT Setup & Support", href: "/it-services", link: "Explore IT services",
    text: "Get the everyday technology your business depends on working properly.",
    examples: ["Computers, printers and new employee setup", "Wi-Fi, networks and troubleshooting", "Business email, Microsoft 365 and Google Workspace"],
  },
  {
    id: "ai", title: "AI Setup & Training", href: "/ai-services", link: "Explore AI services",
    text: "Set up useful AI for tasks such as drafting, finding documents and getting routine work started.",
    examples: ["AI tool selection and account setup", "Practical training for you and your team", "Assistants, document search and routine office tasks"],
  },
  {
    id: "cloud", title: "Cloud & Backups", href: "/cloud-backups", link: "Explore cloud & backup services",
    text: "Make files easier to share. Check that you can recover the files or systems covered by your backup plan.",
    examples: ["Cloud storage, file sharing and migrations", "Backup setup and recovery checks", "Account security and application hosting"],
  },
  {
    id: "software", title: "Business Software", href: "/business-software", link: "Explore software services",
    text: "Get more from your existing software, or build a tool for the job you need done.",
    examples: ["Business app setup and software connections", "Reports, dashboards and less duplicate entry", "Custom tools, GIS and field applications"],
  },
  {
    id: "website", title: "Website Design", href: "/website-design", link: "See website design examples",
    text: "Give customers a website that shows your work and makes it easy to get in touch.",
    examples: ["New websites and redesigns", "Layouts that work on phones", "Quote forms, booking links and launch support"],
  },
  {
    id: "security", title: "Cybersecurity", href: "/cybersecurity", link: "Explore cybersecurity services",
    text: "Protect the accounts, computers and files your team depends on.",
    examples: ["Stronger sign-ins and account access", "FortiGate firewalls and network-wide security", "Managed threat detection and response"],
  },
];

function ServiceIcon({ kind }: { kind: string }) {
  return (
    <svg className="raw-service-icon" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {kind === "it" && <><rect x="5" y="5" width="22" height="16" rx="2" /><path d="M11 27h10M16 21v6M10 16h12" /></>}
      {kind === "ai" && <><rect x="10" y="10" width="12" height="12" rx="3" /><path d="M13 3v7m6-7v7M13 22v7m6-7v7M3 13h7m-7 6h7m12-6h7m-7 6h7" /><path d="m13 17 3-4 3 4m-5-1h4" /></>}
      {kind === "cloud" && <><path d="M10 24H8a6 6 0 0 1-.6-12A9 9 0 0 1 25 10.5 6.8 6.8 0 0 1 24 24h-2" /><path d="M16 15v14m-5-9 5-5 5 5" /></>}
      {kind === "software" && <><rect x="4" y="5" width="24" height="22" rx="2" /><path d="M4 11h24m-18 6-3 3 3 3m12-6 3 3-3 3m-5-7-2 8" /></>}
      {kind === "website" && <><rect x="4" y="5" width="24" height="22" rx="2" /><path d="M4 11h24M9 16h14M9 21h9" /></>}
      {kind === "security" && <><path d="M16 4c4 3 8 4 11 5v7c0 6-5 10-11 13-6-3-11-7-11-13V9c3-1 7-2 11-5Z" /><path d="m11 16 3 3 7-7" /></>}
    </svg>
  );
}

export default function Home() {
  return (
    <main id="main-content">
      <TerrainPreload />
      <section className="raw-hero raw-home-hero" aria-labelledby="home-title">
        <div className="shell raw-hero-copy">
          <p className="eyebrow">IT, AI &amp; Cybersecurity for Small Businesses</p>
          <h1 id="home-title">Small-town service. <span>Big-business standards.</span></h1>
          <p className="raw-hero-intro">RAW is your one-stop shop for IT, AI, and cybersecurity—with the personal attention your small business deserves.</p>
          <p className="raw-hero-coverage">Remote support nationwide. On-site service in Western Colorado.</p>
          <p className="raw-hero-identity">Based in Montrose, Colorado. Work directly with Chris Randall from anywhere in the United States.</p>
          <div className="button-row">
            <Link className="button button-primary" href={inquiryHref("/contact", { service: "it", engagement: "one-time", delivery: "remote" })}>Get remote IT help</Link>
            <Link className="raw-hero-link" href="/pricing#monthly-it-care">Compare monthly IT plans</Link>
            <Link className="raw-hero-link" href={inquiryHref("/contact", { delivery: "on-site" })}>Request a local visit</Link>
          </div>
          <p className="raw-hero-scope">Accepting small-business clients for one-time help, ongoing IT care and technology projects.</p>
        </div>
      </section>

      <LaunchPromotion />

      <section className="section raw-services" id="services" aria-labelledby="services-heading">
        <div className="shell">
          <div className="raw-section-heading">
            <div><p className="eyebrow">Practical help for your business</p><h2 id="services-heading">What do you need<br />help with?</h2></div>
            <p>Get your computers and business email working, protect accounts and devices, and know what you can recover from backups. Start with a fix or get help choosing AI for repetitive work.</p>
          </div>
          <div className="raw-service-grid">
            {services.map(service => (
              <article className="raw-service" key={service.id}>
                <ServiceIcon kind={service.id} />
                <h3><Link href={service.href}>{service.title}</Link></h3>
                <p>{service.text}</p>
                <ul>{service.examples.map(example => <li key={example}>{example}</li>)}</ul>
                <Link className="text-link" href={service.href}>{service.link}</Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="raw-support-section" aria-labelledby="support-heading">
        <div className="shell raw-support-inner">
          <div><p className="eyebrow">Help that fits</p><h2 id="support-heading">A single fix or a familiar<br />person to call.</h2></div>
          <div><p>Arrange one-time help, agree on a project or choose ongoing care for the devices and systems your team depends on. Compare what each plan covers.</p><div className="raw-inline-links"><Link className="text-link" href="/pricing">See rates &amp; monthly plans</Link><Link className="text-link" href="/packages/personal-care">Personal Care for one computer</Link><Link className="text-link" href="/how-engagements-work">How working with RAW works</Link></div></div>
        </div>
      </section>

      <section className="section raw-approach" aria-labelledby="approach-heading">
        <div className="shell raw-approach-grid">
          <div>
            <p className="eyebrow">Why work with RAW</p>
            <h2 id="approach-heading">Hi, I’m Chris.</h2>
            <p>My experience spans hands-on trades, customer service, office operations, IT and GIS. I understand how much the everyday tools matter when you’re trying to run a business.</p>
            <p>Tell me what you need working. I’ll help you find a practical way forward.</p>
            <Link className="text-link" href="/about">Meet the person behind RAW</Link>
          </div>
          <ul className="raw-steps">
            <li><h3>Work directly with Chris.</h3><p>Talk to the person doing the work, from the first conversation through testing and handoff.</p></li>
            <li><h3>Get practical advice in plain language.</h3><p>Tell me what’s slowing you down. I’ll explain your options and leave clear next steps your team can use.</p></li>
            <li><h3>Agree on scope and price up front.</h3><p>Know what’s included, when the work will happen and what it will cost. Complex work may begin with a paid assessment.</p></li>
          </ul>
        </div>
      </section>

      <section className="raw-software-feature" aria-labelledby="software-heading">
        <div className="shell raw-software-inner">
          <div><p className="eyebrow">When your business needs more</p><h2 id="software-heading">Software that fits<br />the way you work.</h2></div>
          <div><p>Connect your existing tools, improve reporting or discuss a custom application. Connected Frontiers, a business workspace by RAW, is another option for bringing your team’s work together.</p><div className="raw-inline-links"><Link className="text-link" href="/business-software">Business software services</Link><a className="text-link" href="https://connectedfrontiers.com/">Explore Connected Frontiers</a></div></div>
        </div>
      </section>

      <section className="raw-feedback" id="reviews" aria-labelledby="reviews-heading">
        <div className="shell raw-feedback-inner">
          <div>
            <h2 id="reviews-heading">Reviews &amp; feedback</h2>
            <p>Worked with RAW? Share an honest review on Google or send feedback directly.</p>
          </div>
          <div className="raw-feedback-actions">
            <a className="button button-primary" href="https://search.google.com/local/writereview?placeid=ChIJ8SSqtPP5qakRrbprto8x5bc">Leave a Google review</a>
            <a className="button button-secondary" href={`${contactEmailLink}?subject=Feedback%20for%20RAW`} data-feedback-link="">
              Email feedback
            </a>
          </div>
        </div>
      </section>

      <section className="cta-section">
        <div className="shell cta-inner">
          <div><p className="eyebrow eyebrow-light">Let’s get it working</p><h2>What can RAW<br />help you with?</h2><p>Tell Chris what you need. We’ll work out the next step together.</p></div>
          <div className="raw-cta-actions"><Link className="button button-sand" href="/contact">Contact Chris</Link><a href={bookingLink} target="_blank" rel="noreferrer">Book a free consultation</a></div>
        </div>
      </section>
    </main>
  );
}
