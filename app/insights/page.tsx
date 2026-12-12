import type { Metadata } from "next";
import Link from "next/link";
import { itCareGuides } from "./it-care-guides";
import { PageHeroVisual } from "../../components/page-hero-visual";

const description = "Practical guides on IT support, backup recovery, cybersecurity, AI and field workflows for small businesses, utilities and field teams.";

export const metadata: Metadata = {
  title: { absolute: "IT Support, Recovery & AI Insights | Randall Automation Works" },
  description,
  alternates: { canonical: "/insights" },
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "Randall Automation Works",
    title: "IT Support, Recovery & AI Insights",
    description,
    url: "/insights",
    images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: "Randall Automation Works" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "IT Support, Recovery & AI Insights",
    description,
    images: ["/opengraph-image.png"],
  },
};

export default function InsightsPage() {
  return (
    <main id="main-content">
      <section className="page-hero insights-hero">
        <div className="shell page-hero-inner">
          <div>
            <p className="eyebrow">Insights & resources</p>
            <h1>Practical guidance before you choose a tool or vendor.</h1>
          </div>
          <div className="page-hero-side">
            <p className="lead">Learn what to ask about ongoing IT care, backups, security, practical AI and the tools connecting field work to the office.</p>
            <PageHeroVisual slug="insights" />
          </div>
        </div>
      </section>

      <section className="section insights-index">
        <div className="shell">
          <section aria-labelledby="it-care-guides"><h2 id="it-care-guides">IT support and recovery</h2>
            {Object.values(itCareGuides).map(guide => <Link className="article-card" key={guide.slug} href={"/insights/" + guide.slug}><div><h3>{guide.title}</h3><p>{guide.description}</p><span className="article-card-link">Read the guide</span></div></Link>)}
          </section>
          <div className="section-heading split-heading">
            <div>
              <p className="eyebrow">AI, business software and field operations</p>
              <h2>Send dispatch the work the customer approved.</h2>
            </div>
            <p>Check the service address, accepted revision and job scope before connecting estimating and scheduling.</p>
          </div>

          <Link className="article-card" href="/insights/quote-to-job-handoff-checklist"><div className="article-card-number" aria-hidden="true">12</div><div><p className="article-kicker"><time dateTime="2026-11-29">November 29, 2026</time> · Workflow handoffs</p><h2>A Quote-to-Job Handoff Checklist for Service Teams</h2><p>Make sure dispatch gets the accepted revision, service address and scope before connecting estimating and scheduling.</p><span className="article-card-link">Read the guide <span aria-hidden="true">→</span></span></div></Link>

          <Link className="article-card" href="/insights/offline-field-inspection-sync-checklist"><div className="article-card-number" aria-hidden="true">11</div><div><p className="article-kicker"><time dateTime="2026-11-22">November 22, 2026</time> · GIS field inspections</p><h2>How to Test Offline Field Inspections Before Rollout</h2><p>Test one map or survey with ordinary crew accounts, then verify the right asset, photo and office follow-up after sync.</p><span className="article-card-link">Read the guide <span aria-hidden="true">→</span></span></div></Link>

          <Link className="article-card" href="/insights/ai-assistant-pilot-acceptance-tests"><div className="article-card-number" aria-hidden="true">10</div><div><p className="article-kicker"><time dateTime="2026-11-15">November 15, 2026</time> · Pilot acceptance</p><h2>How to Test an AI Assistant Pilot Before You Roll It Out</h2><p>Prepare source-backed cases, preserve failures and measure review effort before making a bounded rollout decision.</p><span className="article-card-link">Read the guide <span aria-hidden="true">→</span></span></div></Link>

          <Link className="article-card" href="/insights/ai-assistant-action-approval">
            <div className="article-card-number" aria-hidden="true">09</div>
            <div>
              <p className="article-kicker"><time dateTime="2026-10-25">October 25, 2026</time></p>
              <h2>Which AI Assistant Actions Need Human Approval?</h2>
              <p>See who should approve a booking and what to check before a draft becomes a commitment to a customer.</p>
              <span className="article-card-link">Read the article <span aria-hidden="true">&rarr;</span></span>
            </div>
          </Link>

          <Link className="article-card" href="/insights/ai-integration-readiness-checklist">
            <div className="article-card-number" aria-hidden="true">08</div>
            <div>
              <p className="article-kicker"><time dateTime="2026-10-18">October 18, 2026</time></p>
              <h2>Before Connecting AI to Business Software: An Integration Readiness Checklist</h2>
              <p>A synthetic request-status workflow shows the access, freshness, retry and ownership evidence to ask for before accepting a pilot.</p>
              <span className="article-card-link">Read the article <span aria-hidden="true">&rarr;</span></span>
            </div>
          </Link>

          <Link className="article-card" href="/insights/local-vs-hosted-ai-assistants">
            <div className="article-card-number" aria-hidden="true">07</div>
            <div>
              <p className="article-kicker"><time dateTime="2026-10-11">October 11, 2026</time></p>
              <h2>Local vs Hosted AI: Where Should Your Office Assistant Run?</h2>
              <p>A synthetic office decision and six workflow checks help compare deployment options before buying hardware or connecting business records.</p>
              <span className="article-card-link">Read the article <span aria-hidden="true">&rarr;</span></span>
            </div>
          </Link>

          <Link className="article-card" href="/insights/prepare-sops-for-ai-assistant">
            <div className="article-card-number" aria-hidden="true">06</div>
            <div>
              <p className="article-kicker"><time dateTime="2026-10-04">October 4, 2026</time></p>
              <h2>Before an AI assistant reads your SOPs, name the current version</h2>
              <p>Identify approved instructions, assign a content owner and test what happens when a document changes before connecting more files.</p>
              <span className="article-card-link">Read the article <span aria-hidden="true">&rarr;</span></span>
            </div>
          </Link>

          <Link className="article-card" href="/insights/route-first-reason-when-needed">
            <div className="article-card-number" aria-hidden="true">05</div>
            <div>
              <p className="article-kicker"><time dateTime="2026-09-30">September 30, 2026</time></p>
              <h2>Route first, reason when needed</h2>
              <p>A generic office example shows how known capabilities, permission checks and model fallback fit together. Measure the whole workflow before adding a router.</p>
              <span className="article-card-link">Read the article <span aria-hidden="true">&rarr;</span></span>
            </div>
          </Link>

          <Link className="article-card" href="/insights/ai-automation-consultant-small-business">
            <div className="article-card-number" aria-hidden="true">04</div>
            <div>
              <p className="article-kicker"><time dateTime="2026-09-13">September 13, 2026</time> · 12 minute read</p>
              <h2>AI Automation Consultant for Small Business: What to Expect Before You Hire</h2>
              <p>Compare software, integration and custom-build options; evaluate data and security boundaries; and demand a proposal tied to a measurable operating outcome.</p>
              <span className="article-card-link">Read the guide <span aria-hidden="true">→</span></span>
            </div>
          </Link>

          <Link className="article-card" href="/insights/workflow-automation-audit-small-business">
            <div className="article-card-number" aria-hidden="true">03</div>
            <div>
              <p className="article-kicker"><time dateTime="2026-08-30">August 30, 2026</time> · 11 minute read</p>
              <h2>Workflow Automation Audit for Small Businesses</h2>
              <p>Use a 30-minute worksheet to find delays and decide whether a change in responsibilities or a software connection would help.</p>
              <span className="article-card-link">Read the guide <span aria-hidden="true">→</span></span>
            </div>
          </Link>

          <Link className="article-card" href="/insights/ai-automation-for-small-business">
            <div className="article-card-number" aria-hidden="true">02</div>
            <div>
              <p className="article-kicker"><time dateTime="2026-08-16">August 16, 2026</time> · 10 minute read</p>
              <h2>7 Small Business Tasks to Automate With or Without AI</h2>
              <p>Compare lead follow-up, scheduling, document processing and field reports. Learn how to measure time spent fixing errors.</p>
              <span className="article-card-link">Read the guide <span aria-hidden="true">→</span></span>
            </div>
          </Link>

          <Link className="article-card" href="/insights/first-ai-automation-project">
            <div className="article-card-number" aria-hidden="true">01</div>
            <div>
              <p className="article-kicker"><time dateTime="2026-07-18">July 18, 2026</time> · 9 minute read</p>
              <h2>How to Choose a Practical First AI Automation Project for a Small Organization</h2>
              <p>Use six practical tests to find a bounded, measurable pilot—and recognize the projects that should wait.</p>
              <span className="article-card-link">Read the guide <span aria-hidden="true">→</span></span>
            </div>
          </Link>

          <aside className="editorial-promise">
            <h2>Put a guide to work</h2>
            <p>Use the checklists to compare IT support plans, test a backup restore or decide where software and AI can help your team.</p>
          </aside>
        </div>
      </section>

      <section className="cta-section">
        <div className="shell cta-inner">
          <div>
            <h2>Talk through a question from your business</h2>
            <p>Bring an IT problem, a backup or recovery question, a software need or a workflow you’d like to improve.</p>
          </div>
          <Link className="button button-sand" href="/contact">Start a conversation</Link>
        </div>
      </section>
    </main>
  );
}
