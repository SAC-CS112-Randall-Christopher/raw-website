import Link from "next/link";
import { serializeStructuredData, siteUrl } from "../../../lib/discovery";
import { careGuideMetadata } from "../care-guide";
import { itCareGuides } from "../it-care-guides";

const guide = itCareGuides.offboarding;
const path = "/insights/" + guide.slug;
const published = guide.date;

export const metadata = careGuideMetadata(guide);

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
    dateModified: guide.dateModified,
    author: { "@id": siteUrl + "/#business" },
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
          <div className="article-byline"><span>Randall Automation Works</span><span aria-hidden="true">&bull;</span><time dateTime={published}>December 13, 2026</time></div>
        </div></header>
        <div className="shell article-layout">
          <aside className="article-toc" aria-label="Article contents">
            <p className="article-toc-title">In this guide</p>
            <nav><a href="#scope">Decide what stays</a><a href="#access">Close access and hand off work</a><a href="#test">Test the handoff</a><a href="#receipt">Verify before retiring the account</a></nav>
          </aside>
          <div className="article-body">
            <p>Working with a named outside accountant or vendor instead? Use the <Link href="/insights/external-file-sharing-checklist">external file sharing checklist</Link>.</p>
        <section id="scope">
          <h2>Decide what the business needs to keep</h2>
          <p>When an employee leaves, your IT provider should solve two separate problems: stop that person’s access at the agreed time, and keep approved work available to the people taking it over. Deleting a user or reclaiming a license does not, by itself, do both.</p>
          <p>Before the change, have the owner identify the mailbox threads, active customer files and calendar commitments that someone must pick up. Decide who should get each item and which records must be kept under company policy or an existing hold. If records are subject to a hold, ask the authorized record owner to approve the handling before moving, expiring or deleting them. Don’t hand a replacement employee an entire private mailbox just because a few customer conversations need attention.</p>
        </section>
        <section id="access">
          <h2>Close former access and hand off work separately</h2>
          <p>Have an authorized administrator follow the account’s identity setup and <a href="https://learn.microsoft.com/en-us/microsoft-365/admin/add-users/remove-former-employee">Microsoft’s employee offboarding sequence</a>, including blocking access, handling active sessions and reviewing device access when applicable. Ask for a timestamp and a check of how quickly changes take effect. If an identity is managed outside Microsoft 365 or access also exists in another app, record those separately.</p>
          <p>Choose how inbound email will be handled: a named delegate, an existing team mailbox or another approved approach. If retaining a mailbox in place is appropriate, Microsoft documents <a href="https://learn.microsoft.com/en-us/microsoft-365/admin/email/convert-user-mailbox-to-shared-mailbox">shared-mailbox conversion</a>; review licensing, retention, permissions and replies from the expected address before changing the license. Don’t use the departed employee’s sign-in or share a password.</p>
          <p>Hand off the specific active files to a location the business controls and have the new owner open them using their normal account. <a href="https://learn.microsoft.com/en-us/onedrive/retention-and-deletion">Microsoft’s OneDrive retention guidance</a> explains why the timing and recovery window can depend on tenant configuration and retention policy. Use the actual tenant settings, not a generic calendar reminder.</p>
        </section>
        <section id="test">
          <h2>Test the handoff from the new owner’s seat</h2>
          <p><strong>Synthetic example, not a client result:</strong> A six-person service business needs two open estimates, a Monday appointment and a reply path for a customer who emails the former coordinator. The office lead can open both estimate files from the team location, see who owns the appointment and send a reply through the approved office address. A test message sent from an outside mailbox arrives where the office expects. An unrelated mailbox folder stays restricted.</p>
          <p>For a dry run, use an approved test account and invented records to show that the former-user path is blocked without testing the actual former employee’s credentials. Treat an inaccessible file, a wrong reply address or a reply that only works for an administrator as unfinished work. Ask who fixes that exception before the old account is retired.</p>
        </section>
        <section id="receipt">
          <h2>Ask for proof before retiring the account or license</h2>
          <p>A useful closeout note records the access cutoff, approved mail and file destinations, who verified each business check, and any hold, license decision or follow-up still open. Keep passwords, private messages and recovery codes out of that note. Do not delete an identity that the approved mail arrangement still depends on; have the administrator confirm what can safely be removed.</p>
          <p>For a quote, ask your provider to separate the one-time handoff from ongoing support and backup. Compare <Link href="/it-services">RAW’s small-business IT support</Link> or <Link href="/contact?service=it">ask Chris about an upcoming transition</Link>. Changing vendors rather than employees? Use the <Link href="/insights/business-email-domain-handoff-checklist">business email and domain handoff checklist</Link> instead.</p>
        </section>
          </div>
        </div>
      </article>
    </main>
  );
}
