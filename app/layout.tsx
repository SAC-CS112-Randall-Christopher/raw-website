import type { Metadata } from "next";
import { MarketingMeasurement } from "../components/marketing-measurement";
import { FontPreloads } from "../components/font-preloads";
import { Footer, Header } from "../components/site-shell";
import { companyProfiles, primaryServices, publicSearchRobots, serializeStructuredData, serviceArea, siteUrl } from "../lib/discovery";
import "./fonts.css";
import "../public/brand/raw-brand-tokens.css";
import "./globals.css";
import "./raw-brand.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "AI & IT Services in Montrose, CO | Randall Automation Works",
    template: "%s | Randall Automation Works",
  },
  description:
    "AI and IT services for small businesses in Montrose and Western Colorado. Computer and Wi-Fi support, business email, backups, AI training and business software.",
  applicationName: "Randall Automation Works",
  category: "Business Services",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "Randall Automation Works",
    url: "/",
    title: "AI & IT Services for Small Businesses | RAW",
    description:
      "Everyday IT support, practical AI help, cloud and backups, and business software. Based in Montrose, serving Western Colorado.",
    images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: "RAW — AI & IT Services for Small Businesses" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "AI & IT Services for Small Businesses | RAW",
    description:
      "Everyday IT support, practical AI help, cloud and backups, and business software. Based in Montrose, serving Western Colorado.",
    images: ["/opengraph-image.png"],
  },
  robots: publicSearchRobots,
  icons: { icon: [{ url: "/favicon.svg", type: "image/svg+xml" }, { url: "/brand/raw-favicon-32.png", sizes: "32x32", type: "image/png" }], shortcut: "/favicon.svg", apple: "/brand/raw-favicon-180.png" },
};

const structuredData = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": `${siteUrl}/#business`,
  name: "Randall Automation Works",
  alternateName: "RAW",
  legalName: "Randall Automation Works LLC",
  brand: { "@type": "Brand", name: "Connected Frontiers", url: "https://connectedfrontiers.com/" },
  url: siteUrl,
  image: `${siteUrl}/opengraph-image.png`,
  logo: { "@type": "ImageObject", url: `${siteUrl}/brand/raw-mark.png`, width: 1260, height: 660 },
  sameAs: companyProfiles.map(({ url }) => url),
  email: "chris@randallautomationworks.com",
  telephone: "+1-970-787-2161",
  location: { "@type": "Place", name: "Montrose, Colorado" },
  founder: {
    "@type": "Person",
    "@id": `${siteUrl}/about#chris-randall`,
    name: "Chris Randall",
    jobTitle: "Founder",
    url: `${siteUrl}/about`,
    worksFor: { "@id": `${siteUrl}/#business` },
    description:
      "Utility operations and technology specialist with hands-on experience in Python, SQL, JSON integration, Visual Basic, GIS, IT infrastructure, cybersecurity, agentic workflows, RAG knowledge systems and responsible AI configuration.",
  },
  description:
    "AI and IT services for small businesses in Montrose and Western Colorado: IT setup and support, AI setup and training, cloud and backups, and business software.",
  areaServed: serviceArea,
  hasOfferCatalog: {
    "@type": "OfferCatalog",
    name: "AI and IT services",
    itemListElement: [
      ...primaryServices.map(({ label, href }) => ({
        "@type": "Offer",
        itemOffered: {
          "@type": "Service",
          "@id": `${siteUrl}${href}#service`,
          name: label,
          url: `${siteUrl}${href}`,
          provider: { "@id": `${siteUrl}/#business` },
          areaServed: serviceArea,
        },
      })),
      { "@type": "Offer", itemOffered: { "@type": "Service", name: "Connected Frontiers workspace setup", url: "https://connectedfrontiers.com/", description: "Business workspace configuration and systems integration with Randall Automation Works.", provider: { "@id": `${siteUrl}/#business` } } },
    ],
  },
};

const websiteSchema = {
  "@context": "https://schema.org", "@type": "WebSite", "@id": `${siteUrl}/#website`,
  name: "Randall Automation Works", alternateName: "RAW", url: siteUrl, inLanguage: "en-US",
  publisher: { "@id": `${siteUrl}/#business` },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <FontPreloads />
        <MarketingMeasurement />
        <a className="skip-link" href="#main-content">Skip to content</a>
        <Header />
        {children}
        <Footer />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeStructuredData(structuredData) }}
        />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeStructuredData(websiteSchema) }} />
      </body>
    </html>
  );
}
