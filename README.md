# Randall Automation Works website

A portable Next.js website for Randall Automation Works, offering IT, AI and cybersecurity to small businesses remotely across the United States and on-site in Western Colorado. The site introduces everyday IT support, AI setup and training, cloud and backups, and business software before its more specialized capabilities.

## Current status

The business is **Randall Automation Works LLC**, founded by Chris Randall, and uses **RAW** as its short name. The descriptor is **AI & IT Services for Small Businesses**. The permanent domain is `randallautomationworks.com`.

The current identity follows the copper, charcoal and blue business card. See [`BRAND.md`](./BRAND.md), the outlined logo masters and tokens in `public/brand/`, and the visual guide in `design/raw-brand-2026/`. Historical concepts are retained for reference. Use the current masters for the website, documents, email and social graphics.

The contact form submits to the same-origin Worker. The Worker validates the inquiry and forwards it to the client-owned Formspree endpoint on the live site. Business email and phone links provide a direct fallback.

## Requirements

- Node.js 22.13 or newer
- npm

## Local development

1. Copy `.env.example` to `.env.local`.
2. Set `NEXT_PUBLIC_SITE_URL` to the local or permanent origin.
3. Run `npm ci`.
4. Run `npm run dev`.

The private Sites checkout uses its included Vinext development and build scripts. No Sites-specific API is used by the website application.

## Production build

Run `npm run build`. The current build produces a Cloudflare-compatible Worker artifact through Vinext. The application code uses standard Next.js App Router, React, CSS and public assets.

Release checks:

- Set `NEXT_PUBLIC_SITE_URL` to the canonical `https://` domain.
- Connect a client-owned contact-form provider.
- Add the public email, phone and optional scheduling URL.
- Confirm business entity and legal language.
- Review the privacy policy after selecting analytics, spam protection and form services.

## Hosting

### Cloudflare Workers or Pages

The included Vinext build is already Cloudflare-oriented. The repository now
includes a root `wrangler.jsonc`, a pinned Workers Builds Node.js version, and
repeatable build/deploy scripts. See [`CLOUDFLARE.md`](./CLOUDFLARE.md) for the
exact GitHub import settings, verification steps, domain variable, and custom
domain handoff.

### Vercel

The application is standard Next.js, but this checkout's build script is tailored to Vinext. For Vercel, remove the Vinext-specific Vite adapter and restore the standard Next.js scripts (`next dev`, `next build`, `next start`) before importing the repository. Set `NEXT_PUBLIC_SITE_URL`, deploy, then attach the custom domain in Project Settings → Domains.

### Netlify

Use Netlify's current Next.js adapter after replacing the Vinext build scripts with standard Next.js scripts. Set `NEXT_PUBLIC_SITE_URL`, deploy from the repository and add the custom domain in Domain Management.

Keep DNS, hosting, form delivery, analytics and scheduling under client-owned accounts.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Production | Canonical domain used by metadata, sitemap and robots files |
| `NEXT_PUBLIC_SCHEDULING_URL` | Optional | Client-owned scheduling link |
| `NEXT_PUBLIC_ANALYTICS_ID` | Optional | Reserved for a replaceable analytics provider |

Never place passwords, API secrets or private tokens in variables prefixed with `NEXT_PUBLIC_`.

## Contact-form adapter

Recurring-service quotes use the catalog prices and the integer-cent term calculation in `lib/launch-offer.ts`. The inquiry forwards the selected billing term, published pricing basis and calculated recurring-service totals and line allocations when scope is priced. Custom or quote-only requests forward the chosen term for a written quote. Separately quoted charges are listed outside the recurring-service calculation.

The `/build-your-plan` route uses one core plan and selected add-ons from `lib/service-catalog.ts`. `lib/plan-builder.ts` validates the shared configuration, including counts and catalog IDs. The Worker recalculates the priced portion from the same inputs. When `pricing_status` is `scope_quote_required`, any amounts are **known subtotals only**. Review `requested_services` and `unresolved_scope` for the remaining quantities and coverage. Setup is separate. Residential quotes start at `/personal-family` and use separate catalog options with per-device extras.

Extra computer backup is stored in GB. The catalog defines the block size and monthly charge. Only whole blocks can be quoted, and the Worker includes them in the recurring discount allocation. The plan total excludes server, application, website, mailbox and critical-workstation storage. Server protection is priced per server, with setup separate. The first managed Linux VM of each selected size uses its published starting rate. Additional VMs of that size and custom hosting need a workload quote.

Only package choices and existing service-area preferences travel in links. Keep customer notes and personal contact fields in the form. The form can edit a package in place before submitting it. Use `node --test tests/pricing.test.mjs` after building to exercise the rendered offers, Worker validation and captured inquiry transport.

The browser submits to `/api/contact`. The Worker validates the selections in `lib/contact-inquiry.ts` and forwards valid live inquiries to Formspree. Inquiry delivery tests use a capture transport and fixture data.

Keep the honeypot, consent language and warning against submitting sensitive information. Add Cloudflare Turnstile if automated spam becomes material.

## Project structure

- `app/page.tsx` — home page
- `app/[slug]/page.tsx` — static interior-page renderer
- `app/page-content.ts` — page copy and metadata
- `app/globals.css` — shared responsive layouts
- `app/raw-brand.css` — current brand application and homepage
- `public/brand/` — canonical logo, graphics and design tokens
- `components/site-shell.tsx` — shared header and footer
- `components/contact-form.tsx` — replaceable form adapter
- `app/sitemap.ts` and `app/robots.ts` — SEO foundations
- `public/images/` — locally hosted production imagery

## External dependency inventory

- Next.js and React: application framework
- Vinext and Cloudflare tooling: current private-stage/Worker build adapter
- Manrope and Source Serif 4: existing variable WOFF2 fonts self-hosted in `public/fonts`, with their open-font licenses; two Latin subsets preload and other subsets load when used
- Generated regional hero image: stored locally in `public/images`

The public site is hosted on Cloudflare. Contact submissions use Formspree,
consultation booking links use Google Calendar, and the live site includes a
Cloudflare Web Analytics beacon. There is no required application database or
authentication provider. Review [`SEO-REVIEW-2026-09-30.md`](./SEO-REVIEW-2026-09-30.md)
for the current local change scope and remaining owner decisions.

## Accessibility and content

The site uses semantic landmarks, a skip link, keyboard-operable navigation, visible focus states, labeled forms, responsive layouts and reduced-motion support. Final launch QA should include automated and manual WCAG 2.2 AA checks, representative Android/iOS testing and review of every public business fact.
