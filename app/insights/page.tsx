import type { Metadata } from "next";
import Link from "next/link";
import { itCareGuides } from "./it-care-guides";
import { PageHeroVisual } from "../../components/page-hero-visual";

const description = "Practical guides on IT support, backup recovery, cybersecurity, AI and field workflows for Western Colorado small businesses and utilities.";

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
              <h2>AI Assistant Approvals: Decide What It Can Do Before It Acts</h2>
              <p>Use a synthetic office-to-field handoff to review action boundaries, changed proposals and uncertain outcomes before accepting an assistant workflow.</p>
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
              <h2>Workflow Automation Audit: How to Find the Bottlenecks Worth Fixing First</h2>
              <p>Map handoffs, score recurring bottlenecks, choose the right level of technology and baseline the measures that will prove whether a pilot actually improved the work.</p>
              <span className="article-card-link">Read the guide <span aria-hidden="true">→</span></span>
            </div>
          </Link>

          <Link className="article-card" href="/insights/ai-automation-for-small-business">
            <div className="article-card-number" aria-hidden="true">02</div>
            <div>
              <p className="article-kicker"><time dateTime="2026-08-16">August 16, 2026</time> · 10 minute read</p>
              <h2>AI Automation for Small Business: 7 Workflows Worth Automating First</h2>
              <p>Evaluate seven practical workflow categories, decide where AI is justified, measure the real ROI and keep consequential decisions accountable.</p>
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
            <p className="eyebrow">The publishing standard</p>
            <h2>Useful enough to support a real decision.</h2>
            <p>Randall Automation Works publishes focused guidance grounded in operational questions—not thin city pages, manufactured statistics or filler written only to attract search traffic.</p>
          </aside>
        </div>
      </section>

      <section className="cta-section">
        <div className="shell cta-inner">
          <div>
            <p className="eyebrow eyebrow-light">Have a workflow in mind?</p>
            <h2>Bring the process that keeps causing friction.</h2>
            <p>An initial conversation can help determine whether it is ready for assessment—or whether a simpler improvement should come first.</p>
          </div>
          <Link className="button button-sand" href="/contact">Start a conversation</Link>
        </div>
      </section>
    </main>
  );
}
