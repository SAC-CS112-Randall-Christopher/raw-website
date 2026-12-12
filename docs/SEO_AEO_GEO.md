# AI & IT search discovery

## Organic search and inquiry review — December 11, 2026

Compare complete 28-day windows for service and guide URLs in the domain Search Console property. Separate business-name searches from service queries when query data is available. Google AI feature traffic is a subset of search totals. Check canonical selection, indexing, impressions and clicks before drawing conclusions about titles or content.

The small-business page connects automation questions to a project inquiry. The IT page links to email ownership, device protection and office network management. The security page connects scope questions to vendor demos. Three guides give a practical first answer and preserve the project and service in the contact form. Keep article metadata, visible headings, index links and sitemap changes aligned.

Use the owner portal to compare contact choices, acknowledged forms and actual qualified or paid work by source. See [measurement boundaries](MARKETING-MEASUREMENT.md). Search Console queries cannot identify an individual customer. Review pages with useful impressions and few clicks, then pages with visits and few contact actions.

## December 1, 2026

## Website design service — December 3, 2026

- `/website-design` makes website projects discoverable from the homepage, service index, footer and sitemap. The four main service categories keep their existing homepage cards. The new page has a canonical, local service metadata and visible answers about redesigns, quotes and inquiry tools.
- The portfolio shows screenshots from the live public homepages of RAW, JBI Construction, True to Plan and Connected Frontiers. Screenshots are locally hosted and link to the live sites. The page makes no claims about client outcomes.
- Website quote links select the Website Design option in the existing contact form. The new public path and fixed `website-design` attribution category use the existing marketing controls. Actual indexing, search traffic and inquiries require post-release observation.

## Pricing discovery — December 1, 2026

- Add a canonical, indexable /pricing page to the existing service-page renderer, sitemap, header/footer, homepage and core service links. Include visible starting prices, written scope and availability conditions, and matching FAQ markup; no unsupported fixed quote, automatic subscription, or fabricated offers. Public pricing is limited to agreed rates; advanced recurring services require provider licensing and operating qualification before activation.
- Preserve the existing public analytics path allowlist and consent boundaries; /pricing is one additional explicitly public path. No change to Google Analytics activation, security configuration, or private gateway.
- Add a bounded rendered pricing contract check to the existing verified build and update sitemap/navigation tests. Source and build receipts are separate from live/indexing evidence.

## Continuation verification — December 1, 2026

- OpenSEO can read the verified Search Console domain property `sc-domain:randallautomationworks.com`. In the November 2–29 web page breakdown, the homepage had 32 impressions, the small-business page had 61, the AI action-approval guide had 95, and the workflow automation audit had 32. Those rows report zero clicks. This window predates the December 1 discovery release.
- Search Console URL Inspection reports the apex homepage as submitted and indexed, with a successful mobile fetch and matching Google and declared canonicals. The four core service URLs were unknown to Google at inspection time. All four return HTTP 200 on the apex and appear in the live robots-linked sitemap. Search Console sitemap acceptance, crawl-error coverage and the account's Search generative AI setting still need a direct account check.
- The two guides with search impressions now lead readers directly to AI Setup & Training and Business Software. The guides keep their original publication dates. The new links support readers looking for a service and give crawlers another route to these service pages.
- The live `www` host permanently redirects to the apex and preserves the path and query string. Keep the apex URLs in Search Console, Google Analytics and public business listings. The website analytics release and its Google account checks are documented in [MARKETING-MEASUREMENT.md](MARKETING-MEASUREMENT.md).

## Current release

The approved AI & IT brand was published in PR #36. This follow-up strengthens
public service discovery while preserving that design and the existing release
pipeline. The four core services have stable Service/WebPage identities, matching
visible questions and answers, canonical URLs, and links to RAW's Organization.
The same FAQ source renders visible answers and descriptive JSON-LD. Company
LinkedIn, Facebook and X URLs supplied by Chris now appear in both the footer and
Organization identity. Public pages allow useful snippets and image previews;
private review pages and the authenticated gateway retain their existing controls.

No new city landing pages, invented business addresses, prices, opening hours,
customer reviews, certifications or security promises were added. Content and
sitemap dates describe actual changes. Existing article publication dates remain.
The brand/theme archive is in RAW's private Marketing & Content folder in Drive;
production code remains authoritative in this repository.

## Validation and limits

- Production build, exact media integrity checks, all 51 automated tests and lint passed.
- Four added integration tests cover service/page/business identities, visible FAQ
  consistency, company-profile links, public preview directives and private noindex.
- Cloudflare bot settings were read on December 1: AI scraper blocking and AI-search
  blocking are disabled, and managed robots.txt is off. Existing general bot
  protection remains enabled; no security or model-training preference was changed.
- A generic Python HTTP client received Cloudflare error 1010 from the public site.
  That is not evidence that verified Googlebot or OAI-SearchBot is blocked. The
  normal hosted browser successfully loaded the site in the preceding release.
  Verify real crawler outcomes with Search Console; do not disable protection on
  the basis of this synthetic request.
- The original release session reached a Search Console sign-in page. See the
  continuation verification above for the current connection and index findings.
- Google PageSpeed Insights mobile lab audit of the published brand homepage:
  Performance 93, Accessibility 100, Best Practices 100, SEO 100; FCP 1.1s,
  LCP 3.0s, TBT 0ms, CLS 0, Speed Index 3.7s. Captured December 1, 2026 at
  4:18 PM Mountain on emulated Moto G Power / slow 4G. No real-user field data
  was available. These are synthetic audit scores, not rankings or a field
  Core Web Vitals pass.
- The audit identified late discovery/priority of the decorative hero image.
  A homepage-only high-priority image preload now makes that request available
  in the initial HTML without changing the design or downloading it on service
  pages. Post-deployment performance is measured separately; gains are not assumed.
- Baseline report: https://pagespeed.web.dev/analysis/https-randallautomationworks-com/16sgz55h10bc0pmvyvipg2?form_factor=mobile

## Search intent baseline

Semrush US keyword overview, retrieved December 1, 2026 (estimates, not RAW traffic):

| Search phrase | Estimated monthly searches in US dataset |
| --- | ---: |
| it services montrose | 50 |
| computer repair montrose co | 70 |
| it support grand junction | 20 |
| small business it support | 4,400 |
| ai consulting small business | 40 |
| ai training for small business | 10 |

The generic phrase is national and cannot be treated as local lead volume. Missing
or zero-volume terms do not prove no local demand. Preserve the customer-friendly
service names; these estimates do not justify adding unsupported repair services,
keyword stuffing or thin near-duplicate city pages.

## Account-level follow-up

1. Open the verified randallautomationworks.com property in Google Search Console.
2. Confirm the canonical sitemap at https://randallautomationworks.com/sitemap.xml
   is accepted, then inspect the homepage and four service URLs. Request indexing
   where appropriate; requests do not guarantee indexing or ranking.
3. Under Settings → Search generative AI, verify the property is included. Google's
   documented default is inclusion; do not claim RAW's account state from that default.
4. Check the business's Google Business Profile for matching name, phone, website,
   actual service area and current services. Use real business hours and service
   categories; do not publish a private/home address or invent a storefront.
5. Compare search impressions, clicks, inquiries and booked conversations after
   enough time/data accumulates. Use Search Console's available generative-AI reports
   for AI visibility. This release alone is not evidence of more leads or citations.

## Current primary guidance

- Google AI optimization: https://developers.google.com/search/docs/fundamentals/ai-optimization-guide
- Google Search generative AI control: https://support.google.com/webmasters/answer/16908024
- Google Organization data: https://developers.google.com/search/docs/appearance/structured-data/organization
- Google robots metadata: https://developers.google.com/search/docs/crawling-indexing/robots-meta-tag
- OpenAI crawlers: https://developers.openai.com/api/docs/bots
- Chrome LCP request discovery: https://developer.chrome.com/docs/performance/insights/lcp-discovery
- Google documentation updates: https://developers.google.com/search/updates

Google's current guidance says SEO fundamentals also support generative search,
there is no special required AI schema, and llms.txt does not improve Google Search
visibility. FAQ rich results were retired in May 2026. The visible Q&A here helps
customers and supplies accurate descriptive structured content; it is not a promise
of a retired search feature. OAI-SearchBot controls ChatGPT search crawling separately
from GPTBot training; the existing wildcard crawl policy permits public search.

---

## Historical October 25, 2026 release record

Release through the existing GitHub → Cloudflare Workers Builds connection.
An executor-side Cloudflare login and MAIN are not requirements for that route.
Promote the tested PR to `main`, observe its actual Cloudflare check run and
verify the changed public URLs. A successful GitHub merge alone is not live proof.

## Preserve the actual production baseline

The initial SEO branch used older `feat/raw-connected-films` (`f46f67f`). A fresh
release inspection found that current production already serves the Copper
design and workflow films from `feat/raw-workflow-films` (`9c26036`). Those
already-live revisions are now integrated without rewriting either owner branch.
The separate action-approval article branch is not included.

Correction: live `PT1M36S` highlight metadata was valid for the current 95.680s
film; comparing it with the older 108-second local film was not a defect finding.
The current full film is 213.440s. Both exact films, captions, posters, source
manifest and delivery configuration are preserved. The new watch-page transcript
is regenerated from this film's existing public text, not the superseded cut.

## SEO changes

Three older articles now share visible/schema FAQ text, with original publication
dates preserved and modification dates reflecting this edit. Stable business,
founder, website and product identities describe actual published information.
No ratings, customer results, new integrations or accounting claims were invented.

`/raw-workspace/demo` provides a focused watch page and readable current transcript,
captions and matching video metadata. It is linked below the product information
and from the sitemap. Existing watching/booking actions stay in place; download
buttons and transcript-download actions are not restored to the product players.
The protected DMPH gateway, bindings, contact integration and current films stay
unchanged. No new infrastructure or paid service is required.

## Verification

```sh
bash scripts/build-verified.sh
node --test --test-isolation=none --test-reporter=spec tests/*.test.mjs
npm run lint
```

The production Worker build, artifact validation, 32 tests and lint pass on the
reconciled source. Tests cover 28 sitemap routes, FAQ visibility, the readable
transcript matching the current public source, manifest-derived durations and
private gateway controls. Desktop/mobile watch-page review uses production HTML
and local assets, with nonlocal/movie transfers blocked. Before release, the
existing full remote media-integrity guard must pass through Workers Builds.

After publication, rerun DMPH `site-audit` and verify the new page, actual company
identity, corrected FAQ text and current `PT1M36S` / `PT3M33S` metadata. Search
indexing, consumer AI citations and commercial outcomes require separate evidence.
