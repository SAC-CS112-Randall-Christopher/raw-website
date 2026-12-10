import type { Metadata } from "next";
import Link from "next/link";
import { publicSearchRobots } from "../../lib/discovery";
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

const demos = [
  {
    id: "huntress",
    vendor: "Huntress",
    title: "What happens after a security alert?",
    videoId: "FiGnykYVkQE",
    start: 574,
    description: "Jump to the incident and remediation chapter to see how an investigation is documented and what responders do next.",
    rawRole: "RAW sets up coverage for supported computers. Huntress investigates threats on enrolled devices around the clock, and RAW coordinates follow-up during agreed support hours.",
    service: { href: "/cybersecurity", label: "Explore endpoint security" },
    tour: "https://tour.huntress.com/share/stut8x6fkiyn",
  },
  {
    id: "veeam",
    vendor: "Veeam",
    title: "Recover a file from a backup",
    videoId: "D-64xfl4b18",
    description: "See how a technician chooses a restore point and recovers selected files and folders. Veeam demonstrates the process on a virtual machine.",
    rawRole: "RAW helps decide what to back up, how long to keep copies and what to verify in a restore test.",
    service: { href: "/cloud-backups", label: "Explore backup and recovery" },
  },
  {
    id: "level",
    vendor: "Level.io",
    title: "See how remote IT support works",
    videoId: "TMtvQD1nUS4",
    start: 66,
    description: "Start at remote control to see what a support session looks like. Later chapters show device updates and monitoring alerts.",
    rawRole: "RAW uses Level to monitor enrolled computers, schedule updates and provide authorized remote help.",
    service: { href: "/it-services", label: "Explore managed IT support" },
  },
  {
    id: "fortinet",
    vendor: "Fortinet",
    title: "See how an office network comes together",
    videoId: "1yBEK7Eb_i8",
    description: "A Fortinet engineer sets up and manages several devices from one FortiGate firewall in a remote-site lab.",
    rawRole: "RAW helps choose, configure and maintain a firewall for your office and plan who can access the network.",
    service: { href: "/cybersecurity", label: "Explore office network security" },
  },
] as const;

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
          {demos.map((demo) => {
            const start = "start" in demo ? demo.start : undefined;
            const watchUrl = `https://www.youtube.com/watch?v=${demo.videoId}${start ? `&t=${start}s` : ""}`;

            return (
              <article key={demo.id} id={demo.id} className="demo-card" aria-labelledby={`${demo.id}-heading`}>
                <div className="demo-card-intro">
                  <p className="demo-vendor">{demo.vendor}</p>
                  <h2 id={`${demo.id}-heading`}>{demo.title}</h2>
                  <p>{demo.description}</p>
                </div>
                <DemoPlayer vendor={demo.vendor} title={demo.title} videoId={demo.videoId} start={start} />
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
