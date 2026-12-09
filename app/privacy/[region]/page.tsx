import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { contactEmailLink } from "../../../components/site-shell";
import { privacyLinks } from "../../../lib/privacy-links";

const notices = {
  california: {
    title: "California privacy notice",
    description: "How RAW uses information about California visitors, referred contacts and partners, and how to exercise applicable California privacy rights.",
    lead: "If you live in California, you can contact Chris about information RAW received from you, from Google when you signed in, or from a partner who introduced you.",
  },
  eu: {
    title: "EU privacy notice",
    description: "How RAW handles inquiries and affiliate information from people in the EU, with contact details, analytics choices and rights under the GDPR where it applies.",
    lead: "Randall Automation Works LLC is based in Montrose, Colorado. We offer services to U.S. businesses. If you are in the EU and RAW holds information about you, you can contact Chris directly.",
  },
};

type RegionProps = { params: Promise<{ region: string }> };

function noticeFor(region: string) {
  if (region === "california" || region === "eu") return notices[region];
  notFound();
}

export function generateStaticParams() {
  return Object.keys(notices).map(region => ({ region }));
}

export async function generateMetadata({ params }: RegionProps): Promise<Metadata> {
  const { region } = await params;
  const { title, description } = noticeFor(region);
  const url = `/privacy/${region}`;
  return {
    title, description, alternates: { canonical: url },
    openGraph: { title, description, url, type: "website", images: ["/opengraph-image.png"] },
    twitter: { card: "summary_large_image", title, description, images: ["/opengraph-image.png"] },
  };
}

function CaliforniaDetails() {
  return <>
    <section className="content-section">
      <h2>What RAW collects and shares</h2>
      <p>Website and referral records can include names, email addresses, phone numbers, Google account identifiers, service interests, inquiries and messages. Partner records also include terms accepted, referral decisions, and commission and payout details. The main policy explains <Link href="/privacy#affiliate-portal">who can see each record</Link> and <Link href="/privacy#retention">how long it stays</Link>.</p>
      <p>RAW uses these records to respond, operate the program and keep financial records. Its website and portal do not offer these records for sale. Optional Google Analytics measures activity on public pages with advertising and ad personalization turned off. When the analytics choice appears, select Keep Google Analytics off in the footer to withdraw consent. Global Privacy Control disables optional Google Analytics and RAW’s separate event counts.</p>
    </section>
    <section className="content-section">
      <h2>Your California privacy choices</h2>
      <p>Where the California Consumer Privacy Act applies, you can ask to know what was collected, its sources and purposes, and who received it. You can request access, correction or deletion and exercise applicable rights to opt out of sale or sharing for cross-context behavioral advertising, or to limit certain uses of sensitive personal information. California law protects you from discrimination for exercising those rights.</p>
      <p>You or an authorized agent can make a request using the contact details on this page. Chris may need to verify your identity and the agent’s authority. You can ask about a referral even if you never opened a RAW account.</p>
    </section>
  </>;
}

function EuDetails() {
  return <>
    <section className="content-section">
      <h2>Why RAW uses the information</h2>
      <p>RAW is responsible for the information it collects through this website and the affiliate portal. We use contact details to answer questions and take steps you request before an agreement. We use partner records to administer the agreement and account for commissions. Protecting sign-ins, reviewing referrals and resolving disputes serve our legitimate interests. Some financial records may also be needed to meet legal obligations.</p>
      <p>Providing contact details lets Chris reply. A Google identity and verified email are needed to sign in to the portal. Chris reviews applications and referral credit. Optional Google Analytics on public pages relies on your choice. When the analytics choice appears, select Keep Google Analytics off in the footer. Global Privacy Control and Do Not Track disable optional Google Analytics.</p>
    </section>
    <section className="content-section">
      <h2>Information received and where it goes</h2>
      <p>We receive information from you, from Google for sign-in, or from a partner who says you agreed to an introduction. RAW handles inquiries and program records in the United States and uses service providers that may process information outside the EU. The main policy identifies <Link href="/privacy#providers">the providers and their roles</Link> and explains <Link href="/privacy#retention">retention and deletion</Link>. Ask Chris about the destination and safeguards applicable to your information or for a copy of any applicable transfer safeguards.</p>
    </section>
    <section className="content-section">
      <h2>Your GDPR rights</h2>
      <p>Where the GDPR applies, you may request access, correction, erasure, restriction or a portable copy of your data. You may object to processing based on legitimate interests and withdraw consent for future processing. You may also lodge a complaint with the data protection authority where you live or work, or where the alleged infringement occurred.</p>
    </section>
  </>;
}

export default async function RegionalPrivacyPage({ params }: RegionProps) {
  const { region } = await params;
  const notice = noticeFor(region);
  return <main id="main-content">
    <section className="page-hero">
      <div className="shell page-hero-inner">
        <div><p className="eyebrow">Privacy at RAW</p><h1>{notice.title}</h1></div>
        <p className="lead">{notice.lead}</p>
      </div>
    </section>
    <div className="page-body"><div className="shell content-grid">
      <aside className="page-aside">
        <p>Updated December 9, 2026</p>
        <nav className="aside-link-tree" aria-label="Privacy notices">
          {privacyLinks.map(({ href, label }) => <Link key={href} href={href} aria-current={href === `/privacy/${region}` ? "page" : undefined}>{label}</Link>)}
        </nav>
      </aside>
      <div className="content-sections">
        {region === "california" ? <CaliforniaDetails /> : <EuDetails />}
        <section className="content-section">
          <h2>Contact Chris about your information</h2>
          <p>Email <a href={contactEmailLink}>chris@randallautomationworks.com</a> or call <a href="tel:+19707872161">(970) 787-2161</a>. Tell Chris which inquiry, referral or account you mean. You can make a request without signing in. Please leave passwords, identity documents and sensitive financial details out of the initial request.</p>
        </section>
      </div>
    </div></div>
  </main>;
}
