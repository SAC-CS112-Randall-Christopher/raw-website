import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ContactForm } from "../../components/contact-form";
import { PageHeroVisual } from "../../components/page-hero-visual";
import { WebsitePortfolio } from "../../components/website-portfolio";
import { publicServices as servicePages, publicSearchRobots, serializeStructuredData, serviceArea, siteUrl } from "../../lib/discovery";
import { pageBySlug, pages } from "../page-content";

const contactEmail = "chris@randallautomationworks.com";
const contactEmailLink = `mailto:${contactEmail}`;
const contactPhone = "(970) 787-2161";
const contactPhoneLink = "tel:+19707872161";
const bookingLink = "https://calendar.app.google/Qwnjw6tS5TdDo5Hh7";
const aiSystemPages = [
  { href: "/ai-services", label: "AI setup & training" },
  { href: "/responsible-ai-and-security", label: "AI setup overview" },
  { href: "/local-ai-deployments", label: "Local AI setup" },
  { href: "/hosted-ai-deployments", label: "Hosted & managed AI" },
];

export function generateStaticParams() {
  return pages.map((page) => ({ slug: page.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const page = pageBySlug[slug];
  if (!page) return {};
  return {
    title: { absolute: page.metaTitle },
    description: page.metaDescription,
    alternates: { canonical: `/${page.slug}` },
    robots: page.indexable === false ? { index: false, follow: true } : publicSearchRobots,
    openGraph: {
      type: "website",
      locale: "en_US",
      siteName: "Randall Automation Works",
      title: page.metaTitle,
      description: page.metaDescription,
      url: `/${page.slug}`,
      images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: "Randall Automation Works" }],
    },
    twitter: {
      card: "summary_large_image",
      title: page.metaTitle,
      description: page.metaDescription,
      images: ["/opengraph-image.png"],
    },
  };
}

export default async function InteriorPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = pageBySlug[slug];
  if (!page) notFound();
  const isAiSystemPage = aiSystemPages.some((item) => item.href === `/${slug}`);
  const isAiSystemChild = slug === "local-ai-deployments" || slug === "hosted-ai-deployments";
  const servicePage = servicePages.find((item) => item.href === `/${slug}`);
  const isWebsiteDesign = slug === "website-design";
  const isCybersecurity = slug === "cybersecurity";
  const contactHref = servicePage ? `/contact?service=${servicePage.contact}${isWebsiteDesign ? "&from=website-design" : ""}` : "/contact";
  const isCorePage = Boolean(servicePage) || ["pricing", "services", "small-businesses", "workflow-automation-examples", "about", "contact", "how-engagements-work", "frequently-asked-questions"].includes(slug);
  const pageUrl = `${siteUrl}/${page.slug}`;
  const hasFaqs = Boolean(page.faqs?.length);

  const breadcrumbData = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "@id": `${pageUrl}#breadcrumb`,
    itemListElement: isAiSystemChild
      ? [
          { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
          { "@type": "ListItem", position: 2, name: "AI Setup", item: `${siteUrl}/responsible-ai-and-security` },
          { "@type": "ListItem", position: 3, name: page.navLabel, item: `${siteUrl}/${page.slug}` },
        ]
      : [
          { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
          { "@type": "ListItem", position: 2, name: page.navLabel, item: `${siteUrl}/${page.slug}` },
        ],
  };

  const pageData = {
    "@context": "https://schema.org",
    "@type": slug === "about" ? "AboutPage" : slug === "contact" ? "ContactPage" : "WebPage",
    "@id": `${pageUrl}#webpage`,
    url: pageUrl,
    name: page.metaTitle,
    description: page.lead,
    inLanguage: "en-US",
    isPartOf: { "@id": `${siteUrl}/#website` },
    publisher: { "@id": `${siteUrl}/#business` },
    breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
    about: { "@id": slug === "about" ? `${siteUrl}/about#chris-randall` : `${siteUrl}/#business` },
    ...(servicePage ? { mainEntity: { "@id": `${pageUrl}#service` } } : {}),
    ...(hasFaqs ? { hasPart: { "@id": `${pageUrl}#faq` } } : {}),
  };
  const serviceData = servicePage && {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${pageUrl}#service`,
    name: servicePage.label,
    serviceType: servicePage.label,
    url: pageUrl,
    description: page.lead,
    provider: { "@id": `${siteUrl}/#business` },
    areaServed: serviceArea,
    mainEntityOfPage: { "@id": `${pageUrl}#webpage` },
  };
  // The same entries are rendered below. This describes visible answers; it is
  // not a promise of a search feature or placement in an AI-generated answer.
  const faqData = hasFaqs && {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "@id": `${pageUrl}#faq`,
    url: `${pageUrl}#faq`,
    isPartOf: { "@id": `${pageUrl}#webpage` },
    mainEntity: page.faqs!.map(({ question, answer }) => ({
      "@type": "Question",
      name: question,
      acceptedAnswer: { "@type": "Answer", text: answer },
    })),
  };

  return (
    <main id="main-content">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeStructuredData(breadcrumbData) }}
      />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeStructuredData(pageData) }} />
      {serviceData && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeStructuredData(serviceData) }} />}
      {faqData && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeStructuredData(faqData) }} />}
      <section className="page-hero">
        <div className="shell page-hero-inner">
          <div><p className="eyebrow">{page.eyebrow}</p><h1>{page.title}</h1></div>
          <div className="page-hero-side">
            <p className="lead">{page.lead}</p>
            {isWebsiteDesign ? (
              <div className="website-design-actions">
                <Link className="button button-primary" href={contactHref}>Request a website quote</Link>
                <a className="text-link" href="#website-examples">See websites I’ve built</a>
              </div>
            ) : isCybersecurity ? (
              <div className="raw-inline-links"><Link className="button button-primary" href={contactHref}>Discuss your security setup</Link></div>
            ) : servicePage && <div className="raw-inline-links"><Link className="text-link" href={contactHref}>Ask Chris about this service</Link><Link className="text-link" href="/pricing">View pricing</Link></div>}
            {slug === "pricing" && <Link className="text-link" href="/contact">Request a quote</Link>}
            {!isCorePage && <PageHeroVisual slug={slug} />}
          </div>
        </div>
      </section>
      {isWebsiteDesign && <WebsitePortfolio />}
      <section className="page-body">
        <div className="shell">
          {slug === "contact" ? (
            <div className="contact-layout">
              <aside className="contact-context">
                <p className="eyebrow eyebrow-light">Your local contact at RAW</p>
                <h2>Talk to Chris.</h2>
                <p>Use the form to describe what you need help with. If you prefer a conversation, choose a time for a free 30-minute consultation.</p>
                <a className="button button-sand" href={bookingLink} target="_blank" rel="noreferrer">Book a free consultation</a>
                <p>A few useful details:</p>
                <ul><li>What needs fixing, setting up or improving</li><li>The computers, software or tools involved</li><li>Your business location</li><li>When you need help</li></ul>
                <div className="contact-details">
                  <a href={contactEmailLink}>{contactEmail}</a>
                  <a href={contactPhoneLink}>{contactPhone}</a>
                </div>
                <p>{page.aside}</p>
              </aside>
              <ContactForm />
            </div>
          ) : (
            <div className="content-grid">
              <aside className="page-aside">
                <p>{page.aside}</p>
                {(servicePage || slug === "services" || slug === "pricing") && (
                  <nav className="aside-link-tree" aria-label="RAW services">
                    <strong>How RAW can help</strong>
                    {servicePages.map(item => <Link aria-current={item.href === `/${slug}` ? "page" : undefined} href={item.href} key={item.href}>{item.label}</Link>)}
                    <Link aria-current={slug === "pricing" ? "page" : undefined} href="/pricing">Pricing</Link>
                  </nav>
                )}
                {isAiSystemPage && !servicePage && (
                  <nav className="aside-link-tree" aria-label="AI systems pages">
                    <strong>Explore AI setup</strong>
                    {aiSystemPages.map((item) => (
                      <Link aria-current={item.href === `/${slug}` ? "page" : undefined} href={item.href} key={item.href}>
                        {item.label}
                      </Link>
                    ))}
                  </nav>
                )}
                {slug === "services" && (
                  <Link className="aside-resource-link" href="/insights/first-ai-automation-project">
                    Read the first AI project guide
                  </Link>
                )}
              </aside>
              <div className="content-sections">
                {page.sections.map((section) => (
                  <section className="content-section" key={section.heading}>
                    <h2>{section.heading}</h2>
                    {section.intro && <p>{section.intro}</p>}
                    {section.priceRows && <dl className="raw-price-list">{section.priceRows.map((item) => <div className="raw-price-row" key={item.name}><dt>{item.name}</dt><dd className="raw-price-value">{item.price}</dd><dd className="raw-price-detail">{item.description}</dd></div>)}</dl>}
                    {section.bullets && <ul className="content-list">{section.bullets.map((item) => <li key={item}>{item}</li>)}</ul>}
                    {section.cards && <div className="plain-card-grid">{section.cards.map((card) => <article className="plain-card" key={card.title}>{card.label && <p className="card-label">{card.label}</p>}<h3>{card.title}</h3><p>{card.text}</p>{card.details && <ul className="card-details">{card.details.map((detail) => <li key={detail}>{detail}</li>)}</ul>}{card.href && <Link className="text-link" href={card.href}>{card.linkLabel ?? "Learn more"}</Link>}</article>)}</div>}
                    {section.callout && <aside className="content-callout"><h3>{section.callout.title}</h3><p>{section.callout.text}</p></aside>}
                  </section>
                ))}
                {hasFaqs && <section className="content-section" id="faq" aria-labelledby="faq-heading">
                  <h2 id="faq-heading">Common questions</h2>
                  <div className="plain-card-grid">
                    {page.faqs!.map(({ question, answer }) => <article className="plain-card" key={question}><h3>{question}</h3><p>{answer}</p></article>)}
                  </div>
                </section>}
              </div>
            </div>
          )}
        </div>
      </section>
      {slug !== "contact" && (
        <section className="cta-section subpage-cta">
          <div className="shell cta-inner">
            <div>
              <p className="eyebrow eyebrow-light">A practical next step</p>
              <h2>{isWebsiteDesign ? "Tell me about your website." : isCybersecurity ? "What needs protecting first?" : "What do you need help with?"}</h2>
              <p>{isWebsiteDesign ? "Share your current site or tell me what you’d like to launch. I’ll follow up to talk through the scope, timing and cost." : isCybersecurity ? "Tell me what you’re concerned about. We’ll talk through the systems involved and agree on a practical first step." : "Tell Chris about the problem, the project or the tool you want to use. We’ll agree on a useful next step."}</p>
            </div>
            <div className="raw-cta-actions"><Link className="button button-sand" href={contactHref}>{isWebsiteDesign ? "Request a website quote" : "Contact Chris"}</Link><a href={bookingLink} target="_blank" rel="noreferrer">Book a free consultation</a></div>
          </div>
        </section>
      )}
    </main>
  );
}
