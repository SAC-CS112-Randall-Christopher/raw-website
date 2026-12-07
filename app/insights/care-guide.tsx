import type { Metadata } from "next";
import Link from "next/link";
import { publicSearchRobots, serializeStructuredData, siteUrl } from "../../lib/discovery";
import type { ItCareGuide } from "./it-care-guides";

export function careGuideMetadata(guide: ItCareGuide): Metadata {
  const url = `/insights/${guide.slug}`;
  return {
    title: guide.title, description: guide.description, alternates: { canonical: url }, robots: publicSearchRobots,
    twitter: { card: "summary_large_image", title: guide.title, description: guide.description, images: ["/opengraph-image.png"] },
    openGraph: { type: "article", title: guide.title, description: guide.description, url, images: ["/opengraph-image.png"] },
  };
}

export function CareGuide({ guide }: { guide: ItCareGuide }) {
  const url = `${siteUrl}/insights/${guide.slug}`;
  const article = {
    "@context": "https://schema.org", "@type": "Article", "@id": `${url}#article`, mainEntityOfPage: url,
    headline: guide.title, description: guide.description, datePublished: guide.date, dateModified: "dateModified" in guide ? guide.dateModified : guide.date,
    author: { "@id": `${siteUrl}/about#chris-randall` }, publisher: { "@id": `${siteUrl}/#business` },
  };
  return <main id="main-content">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeStructuredData(article) }} />
    <section className="article-hero"><div className="shell">
      <p className="eyebrow">{guide.category}</p><h1>{guide.title}</h1><p className="lead">{guide.description}</p>
    </div></section>
    <article className="page-body"><div className="shell">
      {guide.sections.map(section => <section className="content-section" key={section.title}><h2>{section.title}</h2><p>{section.text}</p></section>)}
      <div className="raw-inline-links"><Link className="text-link" href={guide.next.href}>{guide.next.label}</Link><Link className="text-link" href="/insights">All insights</Link></div>
    </div></article>
  </main>;
}
