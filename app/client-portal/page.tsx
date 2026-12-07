import Link from "next/link";
import { demoMetadata } from "../../lib/demo-metadata";
import { demos } from "../../lib/public-demo-data";
import styles from "./page.module.css";

export const metadata = demoMetadata(
  "/client-portal",
  "Illustrative Workspace Examples",
  "See fictional workspace layouts and sample responses for a small business, utility and community organization.",
);

export default function ClientPortalGallery() {
  return (
    <main id="main-content" className={styles.page}>
      <section className={styles.hero}>
        <div className="shell">
          <p className={styles.eyebrow}>Fictional workspace demonstrations</p>
          <h1>Workspace examples for different organizations.</h1>
          <p className={styles.lead}>These illustrative workspaces use fictional information. They show example layouts and responses and do not accept or process requests. Contact Chris to discuss software and integrations for your business.</p>
        </div>
      </section>
      <section className={styles.section}>
        <div className="shell">
          <div className={styles.notice}><strong>Demonstration boundary:</strong> every company, organization, person, metric, task, source, and response shown here is invented.</div>
          <div className={styles.grid}>
            {demos.map((demo) => {
              const href = demo.slug === "small-business" ? "/demo-portal" : `/demo-portal/${demo.slug}`;
              return <article key={demo.slug} className={styles.card}><span>{demo.initials}</span><p>{demo.sector}</p><h2>{demo.name}</h2><p>{demo.summary}</p><ul><li>No login or data entry</li><li>Read-only and draft-first concepts</li><li>Fictional usage and activity examples</li></ul><Link href={href}>Open public demo</Link></article>;
            })}
          </div>
          <div className={styles.architecture}>
            <h2>About these examples</h2>
            <div><p>These demonstrations are separate from customer systems. Talk with Chris about the software, access and integrations your team needs.</p>
              <Link className="text-link" href="/contact?service=software&amp;engagement=project">Discuss your software project</Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
