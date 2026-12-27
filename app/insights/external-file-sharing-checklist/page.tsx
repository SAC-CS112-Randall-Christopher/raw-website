import Link from "next/link";
import { serializeStructuredData, siteUrl } from "../../../lib/discovery";
import { careGuideMetadata } from "../care-guide";
import { itCareGuides } from "../it-care-guides";

const guide = itCareGuides.externalSharing;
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
          <div className="article-byline"><span>Randall Automation Works</span><span aria-hidden="true">&bull;</span><time dateTime={published}>December 20, 2026</time></div>
        </div></header>
        <div className="shell article-layout">
          <aside className="article-toc" aria-label="Article contents">
            <p className="article-toc-title">In this guide</p>
            <nav><a href="#scope">Choose the boundary</a><a href="#permission">Check how access is granted</a><a href="#test">Test both sides</a><a href="#close">Close access after the work</a></nav>
          </aside>
          <div className="article-body">
            <section id="scope">
              <h2>Share the task, not the filing cabinet</h2>
              <p>If an outside accountant needs three months of statements, share those statements, not the company’s entire finance folder. Start with the person’s verified work email, the files they need, whether they must edit anything, and when the work should end.</p>
              <p>In a fictional small office, the accountant needs to read twelve statement PDFs and add comments to one reconciliation worksheet. Payroll and employee files stay internal. Give the accountant named access to a dedicated handoff area that contains only approved material, then grant editing on the worksheet only if comments are not enough. If you share copies, say which copy is authoritative and who will file the finished work.</p>
            </section>
            <section id="permission">
              <h2>Check what the link actually grants</h2>
              <p>In Microsoft 365, <a href="https://learn.microsoft.com/sharepoint/shareable-links-anyone-specific-people-organization">Microsoft distinguishes a Specific people link from an Anyone link</a>. A named link is not the same as handing out a link that can grant access to whoever receives it. Your organization and site settings can also limit whether outside sharing is available.</p>
              <p>In Google Drive, <a href="https://support.google.com/drive/answer/7166529?hl=en">Google explains Restricted access and direct sharing</a>. Restricted does not mean that nobody else can open a file: existing access must still be checked. Inspect access inherited from the parent folder or shared drive as well as the list on the item. If the existing folder is too broadly shared, use a separate approved location rather than assuming a narrower file link removes broader access.</p>
              <p>If policy blocks the outside account, ask your administrator for the approved sharing route. Do not turn on an organization-wide setting to get one transaction out the door.</p>
            </section>
            <section id="test">
              <h2>Test one allowed action and one denied action</h2>
              <ol>
                <li>Use harmless sample files and an approved test identity when setting up the workflow. Confirm a named recipient can open the intended PDF, and that only the intended worksheet allows editing if editing was approved.</li>
                <li>Check that another authorized test identity without the grant cannot open the handoff. Test the neighboring content from an approved test setup, too. A sender reopening their own link does not test either boundary.</li>
                <li>Write down the folder or file, named person, role, expected end date, owner and two test results. If you can’t do the outside-account check, mark it unverified instead of declaring the share safe.</li>
              </ol>
              <p>One useful result reads: “Accountant can open Sample Statement and comment on Sample Reconciliation; second test account is denied; owner will remove access after reconciliation sign-off.” Keep sensitive filenames or screenshots out of broadly shared tickets.</p>
            </section>
            <section id="close">
              <h2>Close access without losing the finished work</h2>
              <p>Once the recipient has finished, file the approved output where the business keeps its records. Then review the handoff links, direct grants and relevant group memberships. Remove only the sharing that is no longer needed, and confirm an internal owner can still open the finished work. Removing a link does not retract copies already downloaded; if the material should not leave the system, agree on an approved workflow before sharing.</p>
              <p>When comparing IT providers, ask them to demonstrate this from both sides with sample files: a guest who can do the job, a second account that cannot, and a closeout someone on your team owns. A written result is more useful than “we set permissions.”</p>
              <p><Link href="/insights/microsoft-365-employee-offboarding-checklist">Read the employee offboarding checklist</Link> if the assignment also involves transferring access or retaining a departing worker’s files.</p>
              <p>Visitors working from your office may also need internet access. Use the <Link href="/insights/business-guest-wifi-checklist">guest Wi-Fi checklist</Link> to plan a separate connection without altering file permissions.</p>
              <p><Link href={guide.next.href}>{guide.next.label}</Link> or <Link href="/contact">ask about a specific sharing workflow</Link>.</p>
            </section>
          </div>
        </div>
      </article>
    </main>
  );
}
