import type { Metadata } from "next";
import Link from "next/link";
import { bookingLink, contactEmailLink } from "../components/site-shell";
import { HomeHeroPreload } from "../components/home-hero-preload";
import { publicSearchRobots } from "../lib/discovery";

const description = "Practical IT support for small businesses in Montrose and Western Colorado. One-time help, monthly IT care, security, backups, website design, software and AI.";

export const metadata: Metadata = {
  title: { absolute: "Small Business IT Support in Montrose, CO | Randall Automation Works" },
  description,
  alternates: { canonical: "/" },
  robots: publicSearchRobots,
  openGraph: {
    type: "website", locale: "en_US", siteName: "Randall Automation Works", url: "/",
    title: "Practical IT Support for Small Businesses | RAW",
    description,
    images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: "RAW — AI & IT Services for Small Businesses" }],
  },
  twitter: {
    card: "summary_large_image", title: "Practical IT Support for Small Businesses | RAW",
    description, images: ["/opengraph-image.png"],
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
    text: "Choose useful AI tools, set them up for your business and learn how to use them.",
    examples: ["AI tool selection and account setup", "Practical training for you and your team", "Assistants, document search and routine office tasks"],
  },
  {
    id: "cloud", title: "Cloud & Backups", href: "/cloud-backups", link: "Explore cloud & backup services",
    text: "Make business files easier to access, protect and recover.",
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
      <HomeHeroPreload />
      <section className="raw-hero" aria-labelledby="home-title">
        <div className="shell raw-hero-copy">
          <p className="eyebrow">Montrose · Western Colorado</p>
          <h1 id="home-title">Practical IT support<br /><span>for your whole business.</span></h1>
          <p className="raw-hero-intro">Get help with computers, networks, accounts, backups, websites, business software and useful AI. Work directly with Chris Randall in Montrose.</p>
          <div className="button-row">
            <Link className="button button-primary" href="/pricing#monthly-it-care">Compare monthly IT care</Link>
            <Link className="raw-hero-link" href="/contact?service=it&engagement=one-time">Get one-time help</Link>
            <Link className="raw-hero-link" href="/contact?engagement=project">Discuss a project</Link>
          </div>
          <p className="raw-hero-scope">Accepting new clients in Western Colorado.</p>
        </div>
      </section>

      <section className="section raw-services" id="services" aria-labelledby="services-heading">
        <div className="shell">
          <div className="raw-section-heading">
            <div><p className="eyebrow">Practical help for your business</p><h2 id="services-heading">What do you need<br />help with?</h2></div>
            <p>Start with one computer, a new tool or a recurring problem. RAW can help you get it set up, sort it out and keep it useful.</p>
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
          <div><p>Book an appointment for an immediate need, agree on a defined project or choose ongoing care with scheduled updates, backup checks and clear monthly reports.</p><div className="raw-inline-links"><Link className="text-link" href="/pricing">See rates &amp; monthly plans</Link><Link className="text-link" href="/how-engagements-work">How working with RAW works</Link></div></div>
        </div>
      </section>

      <section className="section raw-approach" aria-labelledby="approach-heading">
        <div className="shell raw-approach-grid">
          <div>
            <p className="eyebrow">Local help. A direct conversation.</p>
            <h2 id="approach-heading">Hi, I’m Chris.</h2>
            <p>My experience spans hands-on trades, customer service, office operations, IT and GIS. I understand how much the everyday tools matter when you’re trying to run a business.</p>
            <p>Tell me what you need working. I’ll help you find a practical way forward.</p>
            <Link className="text-link" href="/about">Meet the person behind RAW</Link>
          </div>
          <ol className="raw-steps">
            <li><span>01</span><div><h3>Tell me what you need.</h3><p>Send a message or book a free 30-minute consultation. A problem, a question or an idea is enough to start.</p></div></li>
            <li><span>02</span><div><h3>Get a clear plan and price.</h3><p>Agree on the scope, timing and ongoing costs. Complex work may begin with a paid assessment.</p></div></li>
            <li><span>03</span><div><h3>Get it working. Know how to use it.</h3><p>Set up and test the solution, explain it to your team and agree on any support you need.</p></div></li>
          </ol>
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
