import type { Metadata } from "next";
import Link from "next/link";
import { AffiliatePortalSignIn } from "../../components/affiliate-portal-sign-in";
import { affiliateCommissions, affiliateInstallments, affiliateProgramPath, affiliateTermsDate, affiliateTermsVersion } from "../../lib/affiliate-program";
import { publicSearchRobots } from "../../lib/discovery";
import { formatCents } from "../../lib/launch-offer";
import "./affiliate-program.css";

const title = "Affiliate Program";
const description = "Earn a referral commission when a business you introduce becomes a paying Randall Automation Works customer. See the terms and apply to join.";
const email = "chris@randallautomationworks.com";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: affiliateProgramPath },
  robots: publicSearchRobots,
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "Randall Automation Works",
    title,
    description,
    url: affiliateProgramPath,
    images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: "Randall Automation Works" }],
  },
  twitter: { card: "summary_large_image", title, description, images: ["/opengraph-image.png"] },
};

function ApplyToJoinLink() {
  // The Worker serves the portal outside the website's Next router.
  // eslint-disable-next-line @next/next/no-html-link-for-pages
  return <a className="button button-primary" href="/portal">Apply to join</a>;
}

export default function AffiliateProgramPage() {
  return (
    <main id="main-content">
      <section className="page-hero">
        <div className="shell page-hero-inner">
          <h1>Affiliate Program</h1>
          <div className="affiliate-hero-copy">
            <p className="lead">Introduce a small business to RAW. Earn a commission when it signs up and pays for an eligible recurring IT service plan.</p>
            <ApplyToJoinLink />
            <AffiliatePortalSignIn />
          </div>
        </div>
      </section>

      <div className="shell affiliate-layout">
        <section id="program-terms" className="affiliate-terms" aria-labelledby="affiliate-terms-heading">
          <h2 id="affiliate-terms-heading">Referral Partner Terms</h2>
          <p className="form-note">Randall Automation Works LLC. Version {affiliateTermsVersion}, {affiliateTermsDate}.</p>
          <p>Choose when and how to make introductions. RAW handles consultations, quotes, agreements, billing, and service delivery. Apply through the affiliate portal with your name and acceptance of these terms. RAW confirms enrollment and payout arrangements in writing before you begin making referrals.</p>

          <h3 id="affiliate-commission-heading">What you can earn</h3>
          <table className="affiliate-rates" aria-labelledby="affiliate-commission-heading">
            <thead>
              <tr><th scope="col">Eligible plan</th><th scope="col">Total commission</th><th scope="col">Each of first four paid months</th></tr>
            </thead>
            <tbody>
              {affiliateCommissions.map(({ plan, totalCents }) => (
                <tr key={plan}>
                  <th scope="row">{plan}</th>
                  <td>{formatCents(totalCents)}</td>
                  <td>{formatCents(totalCents / affiliateInstallments)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p><strong>Monthly billing.</strong> Earn one installment after each of the first four monthly service payments clears while the account is active and current. Future unearned installments stop if the customer cancels or stops paying. A fixed-term agreement billed monthly uses the same schedule.</p>
          <p><strong>Six or twelve months prepaid.</strong> Earn the full commission once the upfront payment clears. The commission covers the original referral. Renewals carry no automatic commission.</p>
          <p>An approved discount on a named plan keeps its commission tier. RAW may approve a comparable recurring package and will confirm its tier in writing before the customer accepts it. Hardware, onboarding, taxes, and pass-through charges are excluded when evaluating a comparable plan.</p>
          <p>For example, a Business Care customer who cancels after two paid months earns you $75. An eligible six-month prepayment earns the full $150 once it clears.</p>

          <h3>How to refer a business</h3>
          <ol className="affiliate-steps">
            <li>Ask the prospect if they’d like an introduction to RAW.</li>
            <li>Email Chris with the business name, contact name, business email, and the service they’re interested in. Copy the prospect on the introduction.</li>
            <li>Wait for RAW to confirm referral credit. One commission is available per new business account. The first eligible introduction gets credit if referrals overlap. Existing customers and active RAW prospects are ineligible.</li>
          </ol>

          <h3>How to promote RAW</h3>
          <p>Use current RAW service information and share it accurately. RAW provides links and copy you can share and handles pricing, discounts, support commitments, and service questions. Collect only the contact details needed for a referral and share them with the prospect’s permission.</p>
          <p>Disclose your commission clearly near your recommendation or link. Disclose a family or other relationship with RAW when readers would not expect it. For example, “I may earn a referral commission if you sign up through my introduction to RAW.” <a href="https://search.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking">FTC guidance on paid endorsements</a></p>

          <h3>Payments and participation</h3>
          <p>RAW confirms the payout method and provides a summary of referrals credited and commissions paid. Either party may end participation in writing. Earned commissions remain payable, and accepted referrals that are already paying continue under their original payout rules.</p>
          <p>Questions or referral updates? <a href={"mailto:" + email}>Email Chris</a>, or <Link href="/pricing#monthly-it-care">explore the eligible IT care plans</Link>.</p>
        </section>
        <section id="apply" className="affiliate-apply" aria-labelledby="affiliate-apply-heading">
          <h2 id="affiliate-apply-heading">Apply to join</h2>
          <p>Sign in with Google to apply. You can check the status of your application in the portal.</p>
          <ApplyToJoinLink />
          <p>If Google sign-in is unavailable, <a href={"mailto:" + email}>email Chris</a> with your name and acceptance of the referral partner terms.</p>
        </section>
      </div>
    </main>
  );
}
