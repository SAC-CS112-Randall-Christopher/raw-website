import type { Metadata } from "next";

export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://randallautomationworks.com").replace(/\/+$/, "");

// Public marketing content can be quoted and shown with a useful image preview.
// Pages intended only for review retain their own noindex metadata.
export const publicSearchRobots: Metadata["robots"] = {
  index: true,
  follow: true,
  "max-snippet": -1,
  "max-image-preview": "large",
  "max-video-preview": -1,
};

export const publicServices = [
  { href: "/it-services", label: "IT Setup & Support", contact: "it" },
  { href: "/ai-services", label: "AI Setup & Training", contact: "ai" },
  { href: "/cloud-backups", label: "Cloud & Backups", contact: "cloud" },
  { href: "/business-software", label: "Business Software", contact: "software" },
  { href: "/website-design", label: "Website Design", contact: "website" },
  { href: "/cybersecurity", label: "Cybersecurity", contact: "cybersecurity" },
] as const;

// Company profiles supplied by Chris; personal profiles stay separate.
export const companyProfiles = [
  { label: "LinkedIn", url: "https://www.linkedin.com/company/randall-automation-works/" },
  { label: "Facebook", url: "https://www.facebook.com/profile.php?id=61596442131168" },
  { label: "X", url: "https://x.com/RandallAutoRAW" },
] as const;

export const serviceTowns = [
  "Austin", "Cedaredge", "Clifton", "Delta", "Fruita", "Fruitvale", "Grand Junction",
  "Gunnison", "Hotchkiss", "Montrose", "Mountain Village", "Olathe", "Orchard City", "Orchard Mesa",
  "Ouray", "Palisade", "Paonia", "Redlands", "Ridgway", "Telluride",
] as const;
export const serviceArea = [...serviceTowns.map(town => `${town}, Colorado`), "Western Colorado"];

export function serializeStructuredData(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
