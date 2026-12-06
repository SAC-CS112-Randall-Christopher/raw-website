import type { Metadata } from "next";
import Link from "next/link";
import { publicSearchRobots, serializeStructuredData, siteUrl } from "../../../lib/discovery";
import { itCareGuides } from "../it-care-guides";

const guide = itCareGuides.emailHandoff;
const path = "/insights/" + guide.slug;
const published = guide.date;

export const metadata: Metadata = {
  title: guide.title,
  description: guide.description,
  alternates: { canonical: path },
  robots: publicSearchRobots,
  openGraph: { type: "article", title: guide.title, description: guide.description, url: path, images: ["/opengraph-image.png"] },
};

export default function Page() {
  const url = siteUrl + path;
  const article = {
    "@context": "https://schema.org",
    "@type": "Article",
    "@id": url + "#article",
    mainEntityOfPage: url,
    headline: guide.title,
    description: guide.description,
    datePublished: published,
    dateModified: published,
    author: { "@id": siteUrl + "/about#chris-randall" },
    publisher: { "@id": siteUrl + "/#business" },
  };

  return (
    <main id="main-content">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeStructuredData(article) }} />
      <article>
        <header className="article-hero"><div className="shell article-hero-inner">
          <nav className="breadcrumbs" aria-label="Breadcrumb"><Link href="/">Home</Link><span aria-hidden="true">/</span><Link href="/insights">Insights</Link></nav>
          <p className="eyebrow">{guide.category}</p>
          <h1>{guide.title}</h1>
          <p className="article-deck">{guide.description}</p>
          <div className="article-byline"><span>Randall Automation Works</span><span aria-hidden="true">&bull;</span><time dateTime={published}>December 6, 2026</time></div>
        </div></header>
        <div className="shell article-layout">
          <aside className="article-toc" aria-label="Article contents">
            <p className="article-toc-title">In this guide</p>
            <nav><a href="#scope">What needs to move</a><a href="#access">Three places to verify access</a><a href="#test">Run a functional test</a><a href="#receipt">Record the handoff</a></nav>
          </aside>
          <div className="article-body">
        <section id="scope">
          <h2>First, decide what actually needs to move</h2>
          <p>Replacing your IT provider may only mean changing who has administrative access. Rebuilding a website may only mean pointing the web address at a different host. Moving email to another service can involve mailboxes, shared addresses, calendars, archives and changes to where new mail is delivered. None of those automatically requires transferring the domain registration. Ask your provider to list what stays, what moves and what must not change.</p>
        </section>
        <section id="access">
          <h2>Prove access in three places</h2>
            <h3>Domain registration</h3>
            <p>Identify the registrar or reseller, who is listed as the domain holder, where renewal notices go and who can reach the account. Paying the renewal is not the same as being able to manage the domain. If the provider registered it for you, ask for the registration details and verify the handoff process with the <a href="https://www.icann.org/resources/pages/name-holder-faqs-2017-10-10-en">ICANN registrant guide</a>.</p>
            <h3>DNS hosting</h3>
            <p>Identify where the live settings for the website, incoming mail and sender verification are managed. Confirm your business has authorized access and can obtain a copy of the current records. Don’t assume it’s the same login as the registrar.</p>
            <h3>Email administration</h3>
            <p>Confirm who can administer the organization’s email account, not just open their inbox. Have an agreed business-controlled recovery path that doesn’t depend on the outgoing vendor. For Microsoft 365, ask how the provider will implement and verify <a href="https://learn.microsoft.com/en-us/entra/identity/role-based-access-control/security-emergency-access">Microsoft’s emergency-access guidance</a>.</p>
          <p>Keep account names, responsibilities and recovery instructions in a restricted company record. Keep passwords and recovery codes in your approved secure system, not in the handoff document or email.</p>
        </section>
        <section id="test">
          <h2>Test a real office workflow before closing the old service</h2>
          <p><strong>Example, not a client result:</strong> A three-person contractor keeps its current email service while a new provider takes over support. The owner confirms they can reach the registrar and the email admin tools. A staff member sends a sample quote request from an outside address to the shared office inbox; the office opens it and replies from the expected address. The team also checks that the website inquiry arrives where expected. In this example the handoff needs no mail-routing change, so none is scheduled.</p>
          <p>If email itself is moving, add an agreed sample of older mail and calendars to the test. For a change to live mail routing, ask for a change window, a named person able to restore the prior settings, and the condition for stopping or rolling back. Agree on when the old vendor’s access can be removed and when the old service may be canceled; those need not be the same day.</p>
        </section>
        <section id="receipt">
          <h2>Ask for a handoff receipt, not a list of passwords</h2>
          <p>A useful handoff records the system and business owner, confirmed access, who can make future changes, what was tested and the date, and any remaining item with an owner and deadline. If only the outgoing provider can sign in, or nobody has tested the main shared mailbox from outside the company, record that as open rather than calling the handoff complete.</p>
          <p>When comparing quotes, ask which account ownership checks and functional tests are included. Review RAW’s <Link href="/it-services">small-business IT support</Link> or <Link href="/contact?service=it">ask Chris about your handoff</Link> before scheduling any changes.</p>
          <p>Related guide: <Link href="/insights/small-business-it-support-plans">How to choose a small-business IT support plan</Link>.</p>
        </section>
          </div>
        </div>
      </article>
    </main>
  );
}
