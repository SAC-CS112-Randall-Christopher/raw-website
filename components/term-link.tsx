"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { billingHref, billingTerm } from "../lib/launch-offer";

type Props = { href: string; children: ReactNode; className?: string };

function SelectedTermLink({ href, ...props }: Props) {
  const term = billingTerm(useSearchParams()?.get("term") ?? null);
  return <Link {...props} href={term ? billingHref(href, term.id) : href} />;
}

export function TermLink(props: Props) {
  return <Suspense fallback={<Link {...props} />}><SelectedTermLink {...props} /></Suspense>;
}
