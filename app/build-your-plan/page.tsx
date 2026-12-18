import type { Metadata } from "next";
import Link from "next/link";
import { PlanBuilder } from "../../components/plan-builder";
import { publicSearchRobots } from "../../lib/discovery";
import type { InquirySearchParams } from "../../lib/contact-services";
import { builderQuery, readBuilderQuery } from "../../lib/plan-builder";
import { customPackageHref } from "../../lib/service-catalog";

const title = "Build Your IT Care Package | RAW";
const description = "Choose business computer care, add backup and services, compare monthly and prepaid costs and request a written quote.";
export const metadata: Metadata = {
  title: { absolute: title }, description, alternates: { canonical: customPackageHref }, robots: publicSearchRobots,
  openGraph: { type: "website", title, description, url: customPackageHref, images: ["/opengraph-image.png"] },
  twitter: { card: "summary_large_image", title, description, images: ["/opengraph-image.png"] },
};

export default async function BuildYourPlan({ searchParams }: { searchParams: Promise<InquirySearchParams> }) {
  const initial = readBuilderQuery(builderQuery(await searchParams));
  return <main id="main-content" className="shell plan-page">
    <header>
      <p className="eyebrow">Monthly IT care</p>
      <h1>Build your own package</h1>
      <p>Start with a business plan. Add only what you need, then ask Chris for a written quote.</p>
    <Link className="text-link" href="/personal-family">Looking for Personal &amp; Family plans?</Link>
    </header>
    {initial ? <PlanBuilder initial={initial} /> :
      <p role="alert">We couldn’t read this package. Check the original link or <Link className="text-link" href={customPackageHref}>start a new package</Link>.</p>}
    <noscript>Turn on JavaScript to customize coverage or <Link href="/pricing#monthly-it-care">compare standard plans</Link>.</noscript>
  </main>;
}
