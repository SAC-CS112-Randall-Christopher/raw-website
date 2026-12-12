# RAW inquiry and booking measurement

The public site records aggregate page views, contact-page, phone and email clicks, browser-acknowledged Formspree submissions, Google Calendar booking-link clicks and outbound Connected Frontiers clicks. Source is a broad category (Google, Bing, other search, AI assistant, Connected Frontiers, social, referral, direct). The report includes the public landing page, most recent approved service page or service selected by a public link, approved contact-link campaign and broad device category. The mobile category approximates phone and tablet use from a coarse pointer and compact viewport. Historical rows show unknown device and no service attribution.

The current site sends visitors to Connected Frontiers for its publicly published product recordings and walkthroughs. The RAW report counts that outbound click. Connected Frontiers reports activity on its own site.

On /demos, the first confirmed start of each embedded vendor video per page load is recorded only when the visitor has allowed optional analytics. It uses the same Global Privacy Control and Do Not Track exclusions, records a fixed demo ID in RAW’s first-party aggregates, and leaves site measurements for form and booking activity separate. Direct links to YouTube and the interactive tour, opening a player, and pause/resume do not count. A new page load can count again, so the report represents starts rather than unique viewers.

## Owner dashboard

Open Analytics in the [RAW affiliate portal](https://randallautomationworks.com/portal/analytics). The report is available to the pinned Google portal owner account. A production deployment can use portal federation to retrieve GA4 with the same Google session. During the rollout, deployments without the new reporting configuration still require Cloudflare Access for GA4. Both sites’ production aggregates cover the last 7 or 28 UTC days, including the current day. Form inquiry counts here are provider acknowledgments. RAW's portal also stores public inquiries before Formspree delivery and records partner applications and referrals directly. See Referrals and Campaign results for qualified inquiries, held consultations and recorded payments.

In RAW’s source details, compare contact-page, phone, email and calendar clicks separately. Most viewed pages includes pages with no contact clicks. The landing-page table credits the entry page for later activity. Counts can include repeat visits and automated traffic. A calendar click does not verify an appointment.

New website inquiries keep the validated, broad website source when there is no explicit source link, referral code or recognized campaign. The owner can correct it. These are unverified hints and cannot assign affiliate credit. The AI assistant category uses exact known HTTPS origins or an exact ChatGPT source hint with no referrer. Google search features remain in Google. GA4 session groups are separate. Without a referrer, a tagged visit can still be direct in GA4. Use Search Console for Google AI feature visibility. No historical records are reclassified.

The Worker validates the Cloudflare Access application token for the canonical RAW hostname, using the configured Access issuer, application audience, and exact owner email. The separately managed Access application policy restricts sign-in to the approved owner. Its scope is the dashboard path. The page is uncached and uses the existing RAW D1 binding plus `CONNECTED_FRONTIERS_METRICS` for read-only queries. The `ANALYTICS_ACCESS_ISSUER`, `ANALYTICS_ACCESS_AUDIENCE` and `ANALYTICS_OWNER_EMAIL` settings in Wrangler must match the Access app and policy. A missing binding degrades the corresponding report to an unavailable message.

The same owner-only page can read the GA4 Data API for property `567636124` and RAW web stream `16491927591`. It shows 30-minute active users, views by page title and contact events, plus sessions by channel and landing path and successful form events by landing path for the selected 7 or 28 days. GA4 date ranges follow its reporting time zone. The existing RAW and Connected Frontiers totals still use UTC. Keep GA4's consented event counts separate from the aggregate provider-acknowledged inquiry counts. The earlier production checks sent two controlled `generate_lead` events to GA4 without creating business inquiries.

Enable the [Google Analytics Data API](https://developers.google.com/analytics/devguides/reporting/data/v1/quickstart) in RAW's Google Cloud project. The dedicated `raw-ga4-reader` service account needs Viewer on the RAW GA4 property and no Google Cloud project roles. Set `GA4_REPORTING_WIF_PROVIDER` to the full resource audience beginning with `//iam.googleapis.com/projects/` for RAW's [Google Workload Identity Federation provider](https://docs.cloud.google.com/iam/docs/workload-identity-federation-with-other-providers). The provider trusts RAW's Cloudflare Access issuer and owner-dashboard audience. Restrict it to the owner's app token and grant service-account impersonation only to that owner principal. After verifying Cloudflare Access, the Worker exchanges the assertion for a short-lived Google Analytics token with `analytics.readonly` scope. No service-account key is required.

The Worker caches settled reports in process memory for 30 seconds for Realtime and five minutes for historical reports. Google errors or missing federation settings leave the website totals usable. Neither the browser nor the public site receives reporting tokens.

## Read results

In the [Cloudflare D1 dashboard](https://dash.cloudflare.com/?to=/:account/workers/d1), open **raw-marketing-metrics → Console**, or query the same database through the connected Cloudflare API. Database ID: `42a6aa4e-c5a0-4b2f-ad94-710fe145393d`.

```sql
SELECT event, page, landing, channel, SUM(count) AS events
FROM marketing_report
WHERE environment = 'production' AND day >= date('now', '-27 days')
GROUP BY event, page, landing, channel
ORDER BY event, events DESC;
```

```sql
SELECT page, service, campaign, device, event, SUM(count) AS events
FROM marketing_report
WHERE environment = 'production' AND day >= date('now', '-27 days')
  AND event IN ('contact_click','phone_click','email_click','booking_click','inquiry_success','connected_frontiers_click')
GROUP BY page, service, campaign, device, event
ORDER BY service, event, events DESC;
```

Dates use UTC. Compare with Search Console over matching complete dates, allowing for its reporting delay. These are event counts, not unique people, qualified leads or a verified conversion rate. Repeated clicks, blocked measurement, missing referrers, bots and anonymous event spoofing can affect counts. `direct` includes unknown/referrer-unavailable traffic. Source is based on the available referring hostname; no search query, ad identifier or arbitrary UTM text is retained.

`inquiry_success` means the browser received a success response from RAW’s enquiry endpoint after Formspree accepted the validated submission. Reconcile real inquiries with Formspree and your follow-up records. `booking_click` means someone clicked the schedule link. Reconcile appointments with Google Calendar. Analytics failure never prevents either action.

## Information boundaries and testing

Only approved public paths and fixed event/category values are accepted. No raw visitor IDs, IP addresses, form contents, email addresses or full referrer URLs are stored in these counters. The public endpoint has no read API. Owner reports are available through the signed-in portal. The existing Cloudflare hosting and request-log behavior is unchanged. See the published privacy page for the visitor-facing explanation.

The browser uses session storage for a public landing path, broad source category and most recent approved public service path. Global Privacy Control, Do Not Track and unavailable session storage disable these counts and the extra inquiry-attribution fields. The service recorded for a public link comes from its fixed destination code. Changes to the form selection stay in the form provider. Public preview hosts do not generate events. The collector accepts same-origin production-host JSON only, limits payload size, rejects extra fields, and keeps test counters in a separate environment.

Use `?measurement_test=1` on a production page for a deliberate browser check; those events are stored as `environment = 'test'`. The test flag follows navigation in the same browser session. Close the test tab when finished, or visit a public page with `?measurement_test=0` to return that session to ordinary measurement. Do not submit synthetic inquiries to the live Formspree endpoint. Provider success and failure are exercised through the Worker with a captured Formspree payload. Separate browser-side tests cover analytics and retry behavior. No personal test data is sent externally.

Infrastructure: existing Cloudflare Worker plus one small aggregate-only D1 database. The schema is `db/marketing-metrics.sql`, and the binding is in root `wrangler.jsonc`. Apply the idempotent `db/marketing-metrics.sql` to the existing production D1 database before an authorized release. It adds the new counter table and the report view without altering historical rows. Rollback to the previous Worker resumes writes to the original table, and the view continues to read both. No credentials are embedded in the browser and no private-gateway settings are changed.

Useful references: [D1 binding](https://developers.cloudflare.com/d1/worker-api/d1-database/), [D1 pricing](https://developers.cloudflare.com/d1/platform/pricing/), [Search Console and website analytics](https://developers.google.com/search/docs/monitor-debug/google-analytics-search-console).

## Optional Google Analytics

The canonical GA4 property for RAW is `randallautomationworks.com` (`567636124`). Its web stream `16491927591` has measurement ID `G-SDD366LEYM`. Search Console associates the RAW domain property with this stream, and OpenSEO reads the same GA4 property. Use the business-owned `GTM-KGVBPGTB` web container for this stream. The former `GTM-PHRRBJR8` container still references the older www property (`566688146`, `G-RM5TK39Z4D`) and must stay off the site. The existing Google Ads link has personalized advertising disabled.

The site loads the GTM script after hydration and affirmative consent on allowlisted canonical pages. GPC, Do Not Track, preview hosts, review and admin pages, and the aggregate QA session are excluded. Links crossing from measured pages to excluded pages use a new document. Test forward and back navigation across that boundary before activation. Withdrawal disables the canonical GA4 destination for the current document and expires its site cookies. The old destination is disabled before loading the container.

The production build flag `NEXT_PUBLIC_RAW_GOOGLE_ANALYTICS_ENABLED` defaults to off. Verify the published container and these settings before enabling the flag.

The Worker sets a content security policy on measured public HTML that permits connections and images for GA4 and preserves Cloudflare Web Analytics. Advertising collection hosts are excluded, including the supplemental conversion endpoint Google can attempt when GA4 is linked to Ads.

1. In the canonical GA4 stream, set the website URL to `https://randallautomationworks.com`, disable Enhanced Measurement and disable user-provided data collection. Keep Google Signals, Ads personalization and user-provided-data sharing off. The existing GA4–Ads reporting link can stay in place. Check the Google tag's settings for automatic detection of user-provided data and disable that setting there as well.
2. In the published container, replace the old destination with a single Google tag for `G-SDD366LEYM` with `send_page_view`, `allow_google_signals` and `allow_ad_personalization_signals` set to `false` in the Google tag configuration. The site supplies explicit page views after consent. Remove any additional page, form, outbound-link, user-data or advertising tags and triggers that collect the same activity or read the page contents. Add a sandboxed GTM consent template triggered at Consent Initialization. Use `setDefaultConsentState` to deny `analytics_storage`, `ad_storage`, `ad_user_data`, and `ad_personalization`. Only set `analytics_storage` to `granted` with `updateConsentState` when `copyFromDataLayer('raw_analytics_allowed') === true`. Give the template read access to that variable and write access to those consent types. Require `analytics_storage` on the Google tag.
3. Create a GA4 Event tag for the `raw_analytics` custom event with the Data Layer Variable `raw_event_name` as its event name. Require `analytics_storage` consent on the event tag. Map `page_location` and `page_referrer` from `raw_page_location` and `raw_page_referrer`. Map `traffic_channel`, `service_link` and `service` from `raw_traffic_channel`, `raw_service_link` and `raw_service`. Register the last three as event-scoped custom dimensions if needed for reporting. All values are fixed categories or allowlisted URLs, and URL queries and fragments are excluded. External referrers are restricted to known origins. `traffic_channel` includes a broad referral fallback for unrecognized hosts.
4. Publish the container and verify the destination and published settings before the website build is enabled. For pre-release browser QA, build with the flag on and use an isolated browser that intercepts apex-origin requests and fulfills them from the local Worker. Let Google's analytics requests go through. Intercept `POST /api/contact` with a controlled provider acknowledgment and suppress `POST /api/marketing-events` to avoid recording a synthetic inquiry or aggregate conversion. Verify the consent state precedes the first GA4 event in Tag Assistant or capture the equivalent network requests. Confirm `tid=G-SDD366LEYM`, one `page_view` per route transition, and zero requests before consent, after declining or withdrawing, under GPC or Do Not Track, or from a private page. Use DebugView for the controlled analytics test.
5. Enable the flag in the Cloudflare Workers Builds environment and deploy through the existing GitHub release path. Verify both public hostname entry points and check GA4 DebugView or Realtime for the same public browser events.
6. Once a successful inquiry is verified in the correct property, mark `generate_lead` as a GA4 key event. Keep booking, email and phone clicks separate as intent signals. Keep ad tracking, personalized advertising and Ads conversion imports off. The old `ads_conversion_Contact_Us_1` rule counted contact-page views. It is unmarked as a key event and its source condition now uses a reserved event that RAW never emits.

| GA4 event | What it counts |
| --- | --- |
| `page_view` | A view of an allowlisted public page after consent. |
| `service_page_view` | A visit to an allowlisted RAW service page. |
| `generate_lead` | A successful response from the contact form provider. Mark this as a GA4 key event. |
| `booking_click` | A click to the consultation scheduling page. Check Calendar for actual appointments. |
| `phone_click`, `email_click` | A click to open the phone or email app. |
| `connected_frontiers_click` | A click to the Connected Frontiers site. |

Acquisition uses allowlisted referring sites plus the broad source category. Only these exact UTM combinations are recognized. The accepted campaign follows the visitor through internal navigation. Other UTM values and personal information are excluded. An accepted tagged campaign identifies a marketing source and does not assign commission credit.

| Source | Query |
| --- | --- |
| Google Business Profile | `utm_source=google&utm_medium=organic&utm_campaign=business-profile` |
| Business card QR | `utm_source=business-card&utm_medium=qr&utm_campaign=raw-business-card` |
| Partner website link | `utm_source=partner&utm_medium=referral&utm_campaign=raw-partner-referral` |

Register an event-scoped GA4 custom dimension named **RAW service** with event parameter `service`. The contact form measures the allowlisted service selected in a successful submission. The portal joins it with GA4 session source, medium and campaign. New custom dimensions may take time to become available. Existing GA4 and RAW/CF reports remain usable during that period.

See [Google consent mode](https://developers.google.com/tag-platform/security/concepts/consent-mode), [GA4 page views](https://developers.google.com/analytics/devguides/collection/ga4/views), and [Next.js third-party integration guidance](https://nextjs.org/docs/app/guides/third-party-libraries).
