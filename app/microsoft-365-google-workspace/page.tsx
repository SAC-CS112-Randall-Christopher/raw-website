import type { Metadata } from "next";
import Link from "next/link";
import { bookingLink } from "../../components/site-shell";
import { publicSearchRobots } from "../../lib/discovery";
import { pax8Storefront } from "../../lib/storefront";
import "./workplace.css";

const route = "/microsoft-365-google-workspace";
const title = "Microsoft 365 & Google Workspace for Small Businesses";
const description = "Compare business email, desktop apps and file storage. Get help with setup, migration and staff access across the US or on site in Western Colorado.";
export const metadata: Metadata = {
  title, description, alternates: { canonical: route }, robots: publicSearchRobots,
  openGraph: { type: "website", url: route, title, description, images: ["/opengraph-image.png"] },
  twitter: { card: "summary_large_image", title, description, images: ["/opengraph-image.png"] },
};

const suites = [
  {
    id: "microsoft-365",
    name: "Microsoft 365",
    summary: "Start here if your team works in Outlook, Word and Excel. Check who needs the installed apps before buying a desktop license for everyone.",
    source: "https://www.microsoft.com/en-us/microsoft-365/business/compare-all-microsoft-365-business-products",
    plans: [
      { name: "Business Basic", tag: "Browser and mobile", fit: "A field crew needs company email and access to files from phones or shared computers.", features: ["Business email and calendars", "Web and mobile Office apps", "OneDrive file storage"] },
      { name: "Business Standard", tag: "Desktop apps", fit: "Your office relies on installed Excel, Word or Outlook and needs to work with files offline.", features: ["Business Basic essentials", "Desktop Office apps", "Online and offline editing"] },
      { name: "Business Premium", tag: "Managed devices", fit: "Staff use company laptops and you want consistent device settings and sign-in rules.", features: ["Business Standard apps", "Intune device management", "Defender for Business"] },
    ],
  },
  {
    id: "google-workspace",
    name: "Google Workspace",
    summary: "Start here if your team uses Gmail and edits documents together in a browser. Storage is pooled across your organization, based on the number of users.",
    source: "https://workspace.google.com/pricing.html",
    plans: [
      { name: "Business Starter", tag: "Everyday email", fit: "A small team wants email at its own domain and a shared place for documents and schedules.", features: ["Gmail with your business domain", "Docs, Sheets and Meet", "30 GB pooled storage per user"] },
      { name: "Business Standard", tag: "Shared projects", fit: "You share large project folders or need to record meetings for colleagues who cannot attend.", features: ["Shared files in Drive", "Meeting recording in Meet", "2 TB pooled storage per user"] },
      { name: "Business Plus", tag: "Records and access", fit: "You need to retain and search business records or manage access on more devices.", features: ["Vault for retention and search", "Advanced endpoint management", "5 TB pooled storage per user"] },
    ],
  },
];

const services = [
  ["Move business email", "Inventory mailboxes, aliases and domain access. Plan the switch, move the agreed mail and calendars, then test sending and receiving.", "/insights/business-email-domain-handoff-checklist", "Check domain ownership"],
  ["Set up staff access", "Give each person access to the folders and accounts they need. Document who owns shared files and what to transfer when a staff member leaves.", "/insights/microsoft-365-employee-offboarding-checklist", "See the offboarding checklist"],
  ["Check recovery", "Decide which mailboxes and files need a separate backup. Restore a sample file and check that the right person can open it.", "/cloud-backups", "Explore backup services"],
  ["Try AI on one task", "Compare the AI features you already have with optional tools such as Copilot. Test a draft reply with sample data and agree who reviews it.", "/ai-services", "Explore AI setup and training"],
];

export default function WorkplacePage() {
  return <main id="main-content" className="workplace">
    <section className="wp-intro">
      <div className="shell wp-top">
        <div>
          <p className="wp-kicker">Business email &amp; collaboration</p>
          <h1>Microsoft 365 <span>&amp;</span><br /> Google Workspace</h1>
          <p className="wp-lede">Choose a plan for the way your team works. Chris can check your existing licenses, move your email and help everyone get signed in.</p>
          <div className="wp-actions">
            <a className="wp-action" href={pax8Storefront}>Browse RAW’s Pax8 storefront <span aria-hidden="true">↗</span></a>
            <a href={bookingLink} target="_blank" rel="noreferrer">Book a free 30-minute call <span aria-hidden="true">↗</span></a>
          </div>
        </div>
        <nav aria-label="Compare plans and services" className="wp-guide">
          <h2>What do you need?</h2>
          <a href="#microsoft-365"><span>Outlook and Office apps<small>Compare Microsoft 365 plans</small></span><span aria-hidden="true">↓</span></a>
          <a href="#google-workspace"><span>Gmail and shared files<small>Compare Google Workspace plans</small></span><span aria-hidden="true">↓</span></a>
          <a href="#setup"><span>Help with an existing plan<small>Migration, access, backups and AI</small></span><span aria-hidden="true">↓</span></a>
        </nav>
      </div>
    </section>

    {suites.map(suite => <section key={suite.id} id={suite.id} className="wp-suite" aria-labelledby={suite.id + "-heading"}>
      <div className="shell">
        <div className="wp-summary">
          <div><h2 id={suite.id + "-heading"}>{suite.name}</h2><p>{suite.summary}</p></div>
          <a href={suite.source} target="_blank" rel="noreferrer">View {suite.name} pricing <span aria-hidden="true">↗</span></a>
        </div>
        <div className="wp-plans">
          {suite.plans.map(plan => <article key={plan.name}>
            <p className="wp-kicker">{plan.tag}</p>
            <h3>{plan.name}</h3>
            <p>{plan.fit}</p>
            <ul>{plan.features.map(feature => <li key={feature}>{feature}</li>)}</ul>
          </article>)}
        </div>
        {suite.id === "microsoft-365" && (
          <p className="wp-note"><strong>Only need a mailbox?</strong> Compare <a href="https://www.microsoft.com/en-us/microsoft-365/exchange/compare-microsoft-exchange-online-plans">Exchange Online Plan 1</a> before paying for a full suite.</p>
        )}
        <p className="wp-note">Randall Automation Works is a <Link href="/partners">{suite.id === "microsoft-365"
          ? "member of the Microsoft AI Cloud Partner Program"
          : "member of the Google Cloud Partner Network"}</Link>.</p>
      </div>
    </section>)}

    <section id="setup" className="wp-help">
      <div className="shell">
        <p className="wp-kicker">Setup &amp; ongoing support</p>
        <h2>Already have a subscription?</h2>
        <p className="wp-lede">Before adding backup, device protection or Copilot, check what your plan already includes. RAW quotes migration, setup and ongoing support separately from software subscriptions.</p>
        <div className="wp-services">
          {services.map(([name, detail, href, label]) => <article key={name}>
            <h3>{name}</h3><p>{detail}</p><Link href={href}>{label} <span aria-hidden="true">→</span></Link>
          </article>)}
        </div>
        <div className="wp-close">
          <div><h3>Talk through your setup with Chris</h3><p>Remote support across the US. On-site visits in Western Colorado.</p></div>
          <Link className="wp-action" href="/contact?service=it">Ask about your setup <span aria-hidden="true">→</span></Link>
        </div>
      </div>
    </section>
  </main>;
}
