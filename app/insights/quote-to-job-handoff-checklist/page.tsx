import type { Metadata } from "next";
import Link from "next/link";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://randallautomationworks.com";
const canonicalPath = "/insights/quote-to-job-handoff-checklist";
const title = "A Quote-to-Job Handoff Checklist for Service Teams";
const description = "Test a quote-to-job handoff before connecting estimating and scheduling. Keep the approved revision, service address and job scope intact.";
const publicationDate = "2026-11-29";

export const metadata: Metadata = {
  title: { absolute: "Quote-to-Job Handoff Checklist | Randall Automation Works" }, description,
  alternates: { canonical: canonicalPath }, robots: { index: true, follow: true },
  openGraph: { type: "article", locale: "en_US", siteName: "Randall Automation Works", title, description, url: canonicalPath,
    publishedTime: publicationDate, modifiedTime: publicationDate, authors: ["Randall Automation Works"],
    images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: "Randall Automation Works" }] },
  twitter: { card: "summary_large_image", title, description, images: ["/opengraph-image.png"] },
};
const articleData = {
  "@context": "https://schema.org", "@type": "Article", headline: title, description,
  datePublished: publicationDate, dateModified: publicationDate,
  mainEntityOfPage: `${siteUrl}${canonicalPath}`, image: `${siteUrl}/opengraph-image.png`,
  author: { "@type": "Organization", "@id": `${siteUrl}/#business`, name: "Randall Automation Works" },
  publisher: { "@type": "Organization", "@id": `${siteUrl}/#business`, name: "Randall Automation Works",
    logo: { "@type": "ImageObject", url: `${siteUrl}/logo-horizontal.svg` } },
};
const breadcrumbData = {
  "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
    { "@type": "ListItem", position: 2, name: "Insights", item: `${siteUrl}/insights` },
    { "@type": "ListItem", position: 3, name: title, item: `${siteUrl}${canonicalPath}` },
  ],
};

export default function QuoteToJobGuide() {
  return (
    <main id="main-content">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleData) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbData) }} />
      <article>
        <header className="article-hero"><div className="shell article-hero-inner">
          <nav className="breadcrumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><Link href="/insights">Insights</Link></nav>
          <p className="eyebrow">Small business automation</p>
          <h1>{title}</h1>
          <p className="article-deck">Before you pay to connect estimating and scheduling, check that the dispatcher gets the work the customer approved, at the right address.</p>
          <div className="article-byline"><span>Randall Automation Works</span><span aria-hidden="true">&bull;</span><time dateTime={publicationDate}>November 29, 2026</time></div>
        </div></header>
        <div className="shell article-layout">
          <aside className="article-toc" aria-label="Article contents"><p className="article-toc-title">In this guide</p><nav>
            <a href="#map">Map the fields</a>
            <a href="#test">Run four handoff tests</a>
            <a href="#choose">Choose what to buy</a>
          </nav></aside>
          <div className="article-body">
            <p className="article-intro">The quote says two units at the north building. The dispatcher sees three at the billing address. Both screens have the same customer name, and neither tells the crew which revision was accepted. That is the handoff to fix before you automate scheduling.</p>
            <p>If you run a small service crew in Western Colorado, start with one job type that already moves from a quote into a dispatch board or calendar. Decide what the office retypes today and what the crew needs before leaving the shop. Leave invoicing and customer notifications outside the first test.</p>

            <h2 id="map">Map six pieces of information before connecting the tools</h2>
            <ul>
              <li><strong>Quote reference and revision:</strong> carry both the quote ID and the accepted version. A link to a quote that can still change is not enough.</li>
              <li><strong>Customer and service location:</strong> match the customer by its record ID, then match the selected service site separately. Keep the billing address out of the dispatch address field unless they really are the same.</li>
              <li><strong>Approved scope:</strong> distinguish included work, declined options and exclusions. Keep quantities and units together.</li>
              <li><strong>Approval evidence:</strong> give authorized staff a reference to the accepted record or signed quote. Do not copy the entire quote, financial details or private notes into a shared calendar.</li>
              <li><strong>Scheduling constraints:</strong> keep an earliest service date or access window distinct from a confirmed appointment. Let dispatch choose the actual slot.</li>
              <li><strong>Job reference and status:</strong> return the destination job ID and a plain status the office can check: ready for dispatch, already handed off, or needs review.</li>
            </ul>

            <h2 id="test">Run four handoff tests with an estimator and dispatcher</h2>
            <p><strong>Fictional example:</strong> Quote Q-184 revision 1 had three units at a warehouse. The customer accepted revision 2 for two units at its north building, with the lift rental declined. The billing office is at a third address. The expected result is one draft job at the north building for two units. It references revision 2, omits the declined rental, and has no appointment until dispatch confirms one.</p>
            <ol>
              <li><strong>Normal acceptance:</strong> inspect the draft as the dispatcher, not as an administrator. Check the job address, quantities, approved revision and what the crew can actually see.</li>
              <li><strong>Missing service location:</strong> remove the site selection. Expect a review item assigned to the estimator, not a job at the billing address. Have the estimator correct the source, then rerun the handoff.</li>
              <li><strong>Repeated delivery:</strong> deliver the same acceptance twice. Expect the same job ID and no second job or customer notification. If the first run reports an error after saving the draft, check the destination before retrying.</li>
              <li><strong>Revision after dispatch:</strong> accept revision 3 after an appointment already exists. Expect dispatch to see what changed and decide whether to update the job. No silent overwrite of the appointment and no second dispatch.</li>
            </ol>
            <p>For each run, write down the expected job count, service address, scope revision and exception owner. Record the observed result in the destination and note which steps staff still had to do. A success message from the connector does not substitute for that check.</p>

            <h2 id="choose">Buy the smallest change that passes the handoff</h2>
            <p>Use your existing tool if its native quote-to-job action can keep these distinctions. Ask for an integration if both systems have stable record IDs and one defined mapping can do the work. If staff cannot yet agree which quote is accepted or which location to schedule, fix the handoff with a short manual checklist first. AI can help review messy notes later; it does not need to decide which approved revision or address to use.</p>
            <p>Show a vendor one redacted quote, one expected draft job and the four test cases above. Ask them to demonstrate who handles a missing field, how staff know a job was created and how a post-approval change reaches dispatch. Put those answers in the proposal before pricing a bigger rollout.</p>
            <p>See the <Link href="/insights/ai-integration-readiness-checklist">integration readiness checklist</Link> for access and ownership checks, or explore <Link href="/small-businesses">workflow automation for small businesses</Link> if your estimating and scheduling tools do not agree.</p>
            <div className="article-cta"><h2>Bring one quote handoff to review</h2><p>Show us where the office retypes an accepted quote and what a dispatcher needs to keep the right job moving.</p><Link className="button button-primary" href="/contact?service=automation&amp;from=small-business">Discuss a quote-to-job workflow</Link></div>
          </div>
        </div>
      </article>
    </main>
  );
}

