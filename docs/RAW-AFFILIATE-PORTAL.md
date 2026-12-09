# RAW affiliate portal review and setup

December 9, 2026. RAW website owns the public program and affiliate workspace. Connected Frontiers keeps its Customers, Tasks, agreements and correspondence. Keep leads and proof of payments in the private RAW portal database or the owning CF record. Model qualification, live payments, outreach and production activation have separate authority.

## Ownership and ordinary routes

| Workflow | Entry point and authority |
| --- | --- |
| Google access | /portal → Sign in with Google. Google OIDC returns verified subject and email. Portal session and enrollment are evaluated server-side on each request. |
| Owner analytics | /portal/analytics reuses the 7- and 28-day RAW/CF aggregate readers. Aggregate event windows remain UTC. Legacy /owner/analytics retains the exact existing Cloudflare Access policy and analytics response. |
| Enrollment | Applicants authenticate before accepting current terms. The owner handles written approval, active/suspended/ended participation and explicit Google-access revocation in Affiliates. Loss of access does not remove evidence or liabilities. |
| Referrals | Each active partner has a stable code. The public contact form accepts the link or an entered code. Website submissions retain original values in the private intake once operational. Record phone/email introductions in the owner section after permission. |
| CRM and tasks | Open Customers in CF, find or create the correct prospect, and record a date/assignment through CF Tasks. Copy its customer UUID and, if relevant, task UUID into the portal review. Both records open in CF with CF's existing permissions. The portal records the introduction, credit and limited progress and avoids a second customer/Task store. |
| Earning and payouts | Credit can be approved before service terms lock. Once signed, store the named commission tier, term and first billing month. Enter cleared service evidence and its receipt/reference. Record completed payouts after a verified transfer. Terms changes and refunds can be saved for attributable review. The Worker cannot transfer funds. |
| Questions | An active affiliate can ask or reply on their own question. The owner replies in Questions. The saved thread is visible immediately. A committed partner application or message queues email for the owner. Approval and owner replies queue email for the partner’s verified account. Email contains a portal link. The conversation stays in the portal. |
| Campaign results | /portal/measurement uses RAW private intake and actual recorded evidence. Cash and time are kept separately. Ordinary Google/CF website aggregates remain available under Analytics. |
| Resources | The portal reuses the versioned Markdown sources in [the resource catalog](marketing/partners/README.md). A generated artifact is never a source of changed contract terms. |

If a public inquiry is saved but the email outcome is uncertain, locate the receipt in Referrals. Search RAW's existing form inbox for that exact receipt. Use the saved inquiry to follow up, then select **Record delivery check** and set the evidence reference. A repeat submission recovers the same original receipt. The portal refrains from repeating an ambiguous provider send. The public inquiry route continues using the existing transport until explicitly launched.

A referral’s accepted customer linkage cannot be changed after payment evidence exists. Before payment evidence, reopening accepted credit records its reason in history. View potential matches based on contact email/business name and confirm identity in CF before assigning credit. Partner views omit email addresses, identifiers, evidence references and private decision notes.

## Google and Cloudflare setup

Google Auth Platform project **RAW Affiliate Portal** uses project ID **raw-affiliate-portal**. Billing is disabled. Branding uses the official RAW website, privacy and terms URLs and the authorized randallautomationworks.com domain. The Web application **RAW Affiliate Portal – Web** has this exact authorized redirect URI:

```text
https://randallautomationworks.com/portal/auth/google/callback
```

Keep the External audience in Testing during release qualification. Check that the approved owner and any explicitly authorized test affiliate accounts are saved as Google test users when required. The Worker requests only openid and email. The JavaScript origins field is unused by the server flow. A separate staging client should use the exact, approved HTTPS staging hostname and a separate empty database. Register staging only after the actual host is assigned. [Google Auth Platform clients](https://console.cloud.google.com/auth/clients?project=raw-affiliate-portal) · [Manage OAuth clients](https://support.google.com/cloud/answer/15549257) · [Google OIDC](https://developers.google.com/identity/openid-connect/openid-connect)

After the portal PR is reviewed and a deployment is authorized:

1. Create a separate private RAW D1 database, name it **raw-affiliate-portal**, and apply the ordered migrations in [db/raw-portal](../db/raw-portal). Bind its actual ID as **RAW_AFFILIATE_PORTAL** in the release configuration. Use a separate resource and callback on a staging Worker. Verify both analytics bindings refer only to their intended aggregate datasets.
2. In the Cloudflare Worker version for the release, set **RAW_PORTAL_ORIGIN** to the exact canonical origin. On production it is **https://randallautomationworks.com**. Store the client ID and secret as **RAW_PORTAL_GOOGLE_CLIENT_ID** and **RAW_PORTAL_GOOGLE_CLIENT_SECRET** in the Worker environment. Copy the secret directly from the authorized Google client into the protected secret field. Do not paste it into Git, chat or diagnostics. Use a version-staged secret update if the deployment has not been approved. Remain on the current legacy analytics Access gate throughout.
3. Verify the existing **ANALYTICS_OWNER_EMAIL** is the approved RAW account. With **RAW_PORTAL_PUBLIC** unset, set **RAW_PORTAL_TEST_EMAIL** to the authorized test affiliate’s Google email. The server permits only that test account and the configured owner during qualification. Sign in as the owner, then select **Verify through owner analytics**. Its Access-protected page verifies both the current legacy authorization and the live Google session before displaying the exact Google subject. Set **RAW_PORTAL_OWNER_SUBJECT** using that subject through the trusted Worker environment. No browser setting, first login or domain membership can set owner authorization.
4. Confirm fresh Google login and the same owner session across Analytics, Affiliates, Referrals, Commissions and Questions. Validate an approved affiliate, a pending Google account and another partner against the real staged setup. Confirm the exact role denies on fresh requests after revocation. Check both the annual and monthly payout workflow with synthetic records in isolated staging. Check the OAuth callback in Cloudflare logs and analytics controls. Keep invocation logging off to prevent auth query parameters entering Worker logs.
5. Keep the public registration flag unset until the owner has reviewed outstanding delivery, participant migration and real test evidence. Once release is approved, complete Google Auth Platform’s **Audience → Publish app** and any requested brand verification, then set **RAW_PORTAL_PUBLIC=true** to show the public sign-in entry and enable the durable contact adapter on the canonical host. Preserve the existing contact provider and validate referral and standard inquiries with a controlled fixture first. Verify the resulting public entry without sending a synthetic message to live destinations.

For a rollback, remove **RAW_PORTAL_PUBLIC** to fall back to the existing website inquiry adapter and restrict portal sign-ins to the configured rollout accounts. Remove staging credentials or stop the candidate Worker if access itself must close. The private D1 records remain intact and require the existing authorized reconciliation. The original Cloudflare Access portal remains available. To change owner binding, use the trusted Worker environment and repeat the legacy Google/Access verification.

## Notification delivery and reporting

Apply `0002_affiliate_mail.sql` to the private portal D1 before releasing this version. It queues new applications, approval transitions and messages in the same transaction as the original event. The legacy public application form retains its existing Formspree notification. Configure a verified Resend sender on a RAW sending subdomain as `RAW_PORTAL_MAIL_FROM` and a domain-scoped sending key as the Worker secret `RAW_PORTAL_RESEND_KEY`. Owner mail goes to the existing `ANALYTICS_OWNER_EMAIL`. Completed submissions remain visible even while the sender is unconfigured.

The Worker attempts delivery after a save. The five-minute scheduler also recovers pending work. In D1, `portal_mail.state = 'accepted'` means the provider acknowledged the message. Verify final delivery against the provider message ID and the intended inbox. Review `review` rows in the provider's history before any manual resend. Reuse the saved event's provider key inside its 24-hour idempotency window. The Worker holds unresolved attempts before the window expires. Withdrawing affiliate access prevents new mail to that affiliate.

Owner Analytics groups inquiries by the date they arrived and shows subsequent cleared service cash. The partner activation snapshot counts active partners with accepted and paying referrals across their full history. The searchable Partner FAQ uses the approved toolkit source and is available to approved affiliates and the owner.

## Verification and release evidence

Run the maintained RAW test command in an isolated worktree. The built Worker tests use a controlled Google peer with signed RS256 fixtures, a captured inquiry transport and the actual D1 schema through a SQLite fixture. Routine deployment readiness includes a Worker runtime check, protected aggregate readers, normal Chromium POST meta policy, signed-in screen navigation, permission revocation and payment concurrency. Controlled receipts distinguish what each path proves. Inspect the Google settings and existing Cloudflare Worker configuration independently of the code.

Consequence review covers identity/authorization, cache and indexing, inquiry durability plus delivery, CF-owned CRM/Tasks, term-qualified integer cents, payout idempotency, paid history, private and aggregate data, exposure of callback URLs, and rollback. Changes are confined to the RAW website. Connected Frontiers #217, #221/#232, #227 and #225 retain their current application files and integration ownership.
