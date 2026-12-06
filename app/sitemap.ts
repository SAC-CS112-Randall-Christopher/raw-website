import type { MetadataRoute } from "next";
import { itCareGuides } from "./insights/it-care-guides";
import { pages } from "./page-content";
import { offers, packageHref } from "../lib/service-catalog";
import { siteUrl } from "../lib/discovery";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl;
  const indexablePages = pages.filter((page) => page.indexable !== false);
  // Dates record actual content edits, rather than the time of each build.
  const modifiedDates: Record<string, string> = {
    "utilities-and-special-districts": "2026-12-05",
    "hosted-ai-deployments": "2026-12-05",
    "responsible-ai-and-security": "2026-12-05",
    pricing: "2026-12-06",
    services: "2026-12-05",
    cybersecurity: "2026-12-06",
    "it-services": "2026-12-06",
    "ai-services": "2026-12-05",
    "cloud-backups": "2026-12-05",
    "business-software": "2026-12-05",
    "website-design": "2026-12-05",
    "small-businesses": "2026-12-05",
    about: "2026-12-05",
    contact: "2026-12-06",
    "how-engagements-work": "2026-12-05",
    "frequently-asked-questions": "2026-12-06",
    "workflow-automation-examples": "2026-12-05",
    "gis-and-field-operations": "2026-12-05",
    "local-ai-deployments": "2026-12-05",
    privacy: "2026-12-05",
    terms: "2026-09-30",
  };
  return [
    { url: base, changeFrequency: "monthly", priority: 1, lastModified: "2026-12-05" },
    ...indexablePages.map((page) => ({
      url: `${base}/${page.slug}`,
      changeFrequency: "monthly" as const,
      ...(modifiedDates[page.slug] ? { lastModified: modifiedDates[page.slug] } : {}),
      priority: ["services", "it-services", "ai-services", "cloud-backups", "business-software", "cybersecurity", "utilities-and-special-districts", "small-businesses", "gis-and-field-operations", "responsible-ai-and-security", "local-ai-deployments", "hosted-ai-deployments", "workflow-automation-examples", "about"].includes(page.slug) ? .8 : .6,
    })),
    ...["/service-area", ...offers.map(packageHref)].map(path => ({ url: base + path, changeFrequency: "monthly" as const, priority: .8, lastModified: "2026-12-06" })),
    { url: `${base}/gis-modernization`, changeFrequency: "monthly", priority: .9, lastModified: "2026-12-05" },
    { url: `${base}/insights`, changeFrequency: "weekly", priority: .7, lastModified: "2026-12-05" },
    ...Object.values(itCareGuides).map(guide => ({ url: base + "/insights/" + guide.slug, changeFrequency: "monthly" as const, priority: .8, lastModified: guide.date })),
    { url: `${base}/insights/quote-to-job-handoff-checklist`, changeFrequency: "monthly", priority: .9, lastModified: "2026-11-29" },
    { url: `${base}/insights/offline-field-inspection-sync-checklist`, changeFrequency: "monthly", priority: .9, lastModified: "2026-11-22" },
    { url: `${base}/insights/ai-assistant-pilot-acceptance-tests`, changeFrequency: "monthly", priority: .9, lastModified: "2026-11-15" },
    { url: `${base}/insights/ai-assistant-action-approval`, changeFrequency: "monthly", priority: .9, lastModified: "2026-12-01" },
    { url: `${base}/insights/ai-integration-readiness-checklist`, changeFrequency: "monthly", priority: .9, lastModified: "2026-10-18" },
    { url: `${base}/insights/local-vs-hosted-ai-assistants`, changeFrequency: "monthly", priority: .9, lastModified: "2026-10-11" },
    { url: `${base}/insights/prepare-sops-for-ai-assistant`, changeFrequency: "monthly", priority: .9, lastModified: "2026-10-04" },
    { url: `${base}/insights/route-first-reason-when-needed`, changeFrequency: "monthly", priority: .9, lastModified: "2026-09-30" },
    { url: `${base}/insights/ai-automation-consultant-small-business`, changeFrequency: "monthly", priority: .9, lastModified: "2026-11-12" },
    { url: `${base}/insights/workflow-automation-audit-small-business`, changeFrequency: "monthly", priority: .9, lastModified: "2026-12-01" },
    { url: `${base}/insights/ai-automation-for-small-business`, changeFrequency: "monthly", priority: .9, lastModified: "2026-11-12" },
    { url: `${base}/insights/first-ai-automation-project`, changeFrequency: "monthly", priority: .8, lastModified: "2026-07-18" },
  ];
}
