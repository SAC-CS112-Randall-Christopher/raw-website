import type { Metadata } from "next";
import Link from "next/link";
import { publicSearchRobots } from "../../lib/discovery";
import { vendorDemos } from "../../lib/vendor-demos";
import { DemoPlayer } from "./demo-player";
import "./demos.css";

const title = "Technology Demos for Small Businesses";
const description = "Watch official Huntress, Veeam, Level.io and Fortinet demos and see how RAW applies these tools to endpoint security, backups, IT support and office networks.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/demos" },
  robots: publicSearchRobots,
  openGraph: {
    type: "website",
    locale: "en_US",
    siteName: "Randall Automation Works",
    title,
    description,
    url: "/demos",
    images: [{ url: "/opengraph-image.png", width: 1200, height: 630, alt: "Randall Automation Works" }],
  },
  twitter: { card: "summary_large_image", title, description, images: ["/opengraph-image.png"] },
};

export default function DemosPage() {
  return (
    <main id="main-content" className="demos-page">
      <section className="demos-hero" aria-labelledby="demos-title">
        <div className="shell">
          <h1 id="demos-title">Demos</h1>
          <p>Watch the tools RAW uses for cybersecurity, backups and everyday IT support.</p>
        </div>
      </section>

      <div className="shell demos-content">
        <p className="demos-video-note" id="demos-video-note">Your browser connects to YouTube when you play a video.</p>
        <div className="demos-grid">
          {vendorDemos.map((demo) => {
            const start = "start" in demo ? demo.start : undefined;
            const watchUrl = `https://www.youtube.com/watch?v=${demo.videoId}${start ? `&t=${start}s` : ""}`;

            return (
              <article key={demo.id} id={demo.id} className="demo-card" aria-labelledby={`${demo.id}-heading`}>
                <div className="demo-card-intro">
                  <p className="demo-vendor">{demo.vendor}</p>
                  <h2 id={`${demo.id}-heading`}>{demo.title}</h2>
                  <p>{demo.description}</p>
                </div>
                <DemoPlayer demoId={demo.id} vendor={demo.vendor} title={demo.title} videoId={demo.videoId} start={start} />
                <div className="demo-card-body">
                  <p>{demo.rawRole}</p>
                  <Link className="text-link" href={demo.service.href}>{demo.service.label}</Link>
                  <div className="demo-external-links">
                    <a href={watchUrl} target="_blank" rel="noopener noreferrer" aria-label={`Watch the ${demo.vendor} demo on YouTube`}>Watch on YouTube</a>
                    {"tour" in demo && <a href={demo.tour} target="_blank" rel="noopener noreferrer">Try the Huntress guided tour</a>}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </main>
  );
}
