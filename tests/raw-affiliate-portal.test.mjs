import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { exportJWK, exportPKCS8, generateKeyPair, jwtVerify, SignJWT } from "jose";
import worker from "../dist/server/index.js";

const origin = "https://randallautomationworks.com";
const callback = "/portal/auth/google/callback";
const ownerEmail = "raw-owner@example.invalid";
const audience = "raw-website-fixture";
const accessAudience = "raw-ga4-portal-fixture";
const accessIssuer = "https://raw-portal-fixture.cloudflareaccess.com";
const sqlFile = path => readFileSync(new URL(path, import.meta.url), "utf8");
const schemas = [
  ["../db/raw-portal/0001_portal.sql", "../db/raw-portal/0002_affiliate_mail.sql", "../db/raw-portal/0003_affiliate_tax.sql"].map(sqlFile).join("\n"),
  sqlFile("../db/marketing-metrics.sql"),
];
const context = { waitUntil() {}, passThroughOnException() {} };
const googleFixtureKeys = await generateKeyPair("RS256");
const portalFixtureKeys = await generateKeyPair("RS256", { extractable: true });

function fixture(schema) {
  const raw = new DatabaseSync(":memory:");
  raw.exec("PRAGMA foreign_keys = ON");
  raw.exec(schema);
  const wrapped = {
    raw,
    prepare(sql) {
      const prepared = raw.prepare(sql);
      return {
        bind(...values) {
          return {
            async first(column) {
              const row = prepared.get(...values);
              return (column ? row?.[column] : row) ?? null;
            },
            async all() { return { success: true, results: prepared.all(...values) }; },
            sync() {
              return /^\s*SELECT\b/i.test(sql)
                ? { success: true, results: prepared.all(...values) }
                : { success: true, meta: prepared.run(...values) };
            },
            async run() { return this.sync(); },
          };
        },
      };
    },
    async batch(statements) {
      raw.exec("BEGIN");
      try {
        const results = statements.map(statement => statement.sync());
        raw.exec("COMMIT");
        return results;
      } catch (error) {
        raw.exec("ROLLBACK");
        throw error;
      }
    },
  };
  return wrapped;
}

const month = (offset) => {
  const date = new Date();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + offset);
  return date.toISOString().slice(0, 7);
};
const day = offset => month(offset) + "-12";
const cooked = (response, name) => response.headers.getSetCookie().find(line => line.startsWith(name + "="))?.split(";")[0];

async function environment(t, portalReports = false) {
  const portal = fixture(schemas[0]);
  const metrics = fixture(schemas[1]);
  const cfMetrics = fixture("CREATE TABLE marketing_daily (day TEXT, event TEXT, page TEXT, landing TEXT, channel TEXT, topic TEXT, recording TEXT, device TEXT, environment TEXT, count INTEGER)");
  const { publicKey, privateKey } = googleFixtureKeys;
  const otherKey = (await generateKeyPair("RS256")).privateKey;
  const jwk = { ...await exportJWK(publicKey), kid: "portal-fixture-google-rsa", alg: "RS256" };
  const env = {
    RAW_AFFILIATE_PORTAL: portal, RAW_PORTAL_ORIGIN: origin, RAW_PORTAL_GOOGLE_CLIENT_ID: audience,
    RAW_PORTAL_GOOGLE_CLIENT_SECRET: "synthetic-secret-for-test", RAW_PORTAL_OWNER_SUBJECT: "owner-google-subject",
    RAW_PORTAL_PUBLIC: "true", ANALYTICS_OWNER_EMAIL: ownerEmail,
    MARKETING_METRICS: metrics, CONNECTED_FRONTIERS_METRICS: cfMetrics,
    ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) },
  };
  if (portalReports) Object.assign(env, {
    ANALYTICS_ACCESS_ISSUER: accessIssuer,
    ANALYTICS_ACCESS_AUDIENCE: accessAudience,
    GA4_REPORTING_WIF_PROVIDER: "//iam.googleapis.com/projects/1/locations/global/workloadIdentityPools/test/providers/portal",
  });
  const exchanges = new Map();
  const reportRequests = [];
  const captured = [];
  let unknownDelivery = false;
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async (target, init) => {
    const url = new URL(target instanceof Request ? target.url : target);
    if (url.href === "https://www.googleapis.com/oauth2/v3/certs") return Response.json({ keys: [jwk] });
    if (portalReports && url.href === accessIssuer + "/cdn-cgi/access/certs") return Response.json({ keys: [jwk] });
    if (portalReports && url.href === "https://sts.googleapis.com/v1/token") {
      reportRequests.push("federation");
      if (env.GA4_PORTAL_WIF_PROVIDER) {
        const provider = env.GA4_PORTAL_WIF_PROVIDER;
        assert.equal(init.body.get("audience"), provider);
        const { payload, protectedHeader } = await jwtVerify(init.body.get("subject_token"), portalFixtureKeys.publicKey, {
          algorithms: ["RS256"], issuer: origin, subject: "raw-portal-owner", audience: "https:" + provider,
          requiredClaims: ["exp", "iat"], maxTokenAge: "2m",
        });
        assert.equal(protectedHeader.kid, "raw-portal-ga4-v1");
        assert.equal(payload.exp - payload.iat, 120);
      } else {
        assert.equal(init.body.get("audience"), env.GA4_REPORTING_WIF_PROVIDER);
      }
      return Response.json({ access_token: "fixture-federation" });
    }
    if (portalReports && url.origin === "https://iamcredentials.googleapis.com") {
      reportRequests.push("read-only token");
      assert.deepEqual(JSON.parse(init.body).scope, ["https://www.googleapis.com/auth/analytics.readonly"]);
      return Response.json({ accessToken: "fixture-reporting", expireTime: new Date(Date.now() + 600_000).toISOString() });
    }
    if (portalReports && url.origin === "https://analyticsdata.googleapis.com") {
      reportRequests.push(url.pathname);
      const input = JSON.parse(init.body);
      const row = (labels, value) => ({ dimensionValues: labels.map(value => ({ value })), metricValues: [{ value: String(value) }] });
      if (url.pathname.endsWith(":runReport")) {
        assert.deepEqual(input.dimensions.map(dimension => dimension.name), ["customEvent:service", "sessionSourceMedium", "sessionCampaignName"]);
        return Response.json({ rows: [row(["it", "google / organic", "business-profile"], 3)] });
      }
      if (url.pathname.endsWith(":batchRunReports")) return Response.json({ reports: [
        { rows: [row([], 41)] }, { rows: [row(["Organic Search"], 12)] }, {}, {}, {},
      ] });
      return Response.json({ rows: [row([], 2)] });
    }
    if (url.href === "https://oauth2.googleapis.com/token") {
      const input = new URLSearchParams(init.body);
      const issued = exchanges.get(input.get("code"));
      assert.ok(issued);
      assert.equal(input.get("client_id"), audience);
      assert.equal(input.get("redirect_uri"), origin + callback);
      assert.equal(createHash("sha256").update(input.get("code_verifier")).digest("base64url"), issued.challenge);
      assert.equal(init.redirect, "manual");
      if (issued.redirect) return new Response(null, { status: 307, headers: { Location: "https://unexpected.example.invalid/" } });
      return Response.json({ id_token: issued.token });
    }
    if (url.origin === "https://formspree.io") {
      captured.push(JSON.parse(init.body));
      if (unknownDelivery) throw new Error("fixture connection interrupted");
      return Response.json({ ok: true });
    }
    throw new Error("Unexpected external destination " + url.origin);
  };
  t.after(() => {
    globalThis.fetch = originalFetch;
    portal.raw.close();
    metrics.raw.close();
    cfMetrics.raw.close();
  });

  const visit = (path, cookie = "", init = {}, override = env) => worker.fetch(new Request(origin + path, {
    ...init, headers: { ...init.headers, ...(cookie ? { Cookie: cookie } : {}) },
  }), override, context);
  const form = (path, cookie, fields, sameOrigin = origin) => {
    const values = new URLSearchParams();
    for (const [key, value] of Object.entries(fields)) {
      for (const v of Array.isArray(value) ? value : [value]) values.append(key, v);
    }
    return visit(path, cookie, { method: "POST", body: values, headers: { Origin: sameOrigin } });
  };
  const action = (kind, cookie, fields, key = randomUUID()) => form("/portal/action/" + kind, cookie, { ...fields, request_id: key });
  const success = async response => {
    assert.equal(response.status, 303, await response.clone().text());
    return response.headers.get("Location");
  };
  const signup = async (subject, email, claims = {}, key = privateKey, next = "/portal") => {
    const started = await form("/portal/auth/google?next=" + encodeURIComponent(next), "", {});
    assert.equal(started.status, 303);
    assert.equal(started.headers.get("Referrer-Policy"), "no-referrer");
    const to = new URL(started.headers.get("Location"));
    const params = to.searchParams;
    assert.equal(to.origin, "https://accounts.google.com");
    assert.equal(params.get("scope"), "openid email");
    assert.equal(params.get("code_challenge_method"), "S256");
    assert.match(started.headers.get("Set-Cookie"), /HttpOnly; Secure; SameSite=Lax/);
    const code = randomUUID();
    const token = await new SignJWT({
      email, email_verified: claims.verified ?? true, nonce: claims.nonce ?? params.get("nonce"),
    }).setProtectedHeader({ alg: "RS256", kid: jwk.kid }).setSubject(subject)
      .setIssuer(claims.issuer ?? "https://accounts.google.com").setAudience(claims.aud ?? audience)
      .setIssuedAt().setExpirationTime(claims.exp ?? "5m").sign(key);
    exchanges.set(code, { token, challenge: params.get("code_challenge"), redirect: claims.redirect });
    const url = callback + "?code=" + code + "&state=" + params.get("state");
    const flow = cooked(started, "__Host-raw-portal-flow");
    const response = await visit(url, flow);
    const cookie = cooked(response, "__Host-raw-portal");
    return { cookie, response, url, flow };
  };
  async function accessToken(claims = {}) {
    return new SignJWT({ email: claims.email ?? ownerEmail, type: "app" })
      .setProtectedHeader({ alg: "RS256", kid: jwk.kid }).setSubject("access-owner")
      .setIssuer(accessIssuer).setAudience(claims.audience ?? accessAudience).setIssuedAt()
      .setExpirationTime(claims.expiration ?? "5m").sign(privateKey);
  }
  return { portal, env, visit, form, action, success, signup, otherKey, captured, accessToken, reportRequests, breakEmail() { unknownDelivery = true; } };
}

test("native portal GA4 requires both owner sessions and preserves separate totals", async t => {
  const f = await environment(t, true);
  const owner = await f.signup("owner-google-subject", ownerEmail);
  const other = await f.signup("applicant-subject", "applicant@example.invalid");
  const valid = await f.accessToken();
  const request = (cookie, token, method = "GET") => f.visit("/portal/analytics?days=7", cookie, {
    method, headers: token ? { "Cf-Access-Jwt-Assertion": token } : {},
  });
  assert.equal((await request("", valid)).status, 401);
  assert.equal((await request(other.cookie, valid)).status, 404);
  const legacy = await f.visit("/owner/analytics?days=7", "", { headers: { "Cf-Access-Jwt-Assertion": valid } });
  assert.equal(legacy.status, 302);
  assert.equal(legacy.headers.get("Location"), "/portal/analytics?days=7");
  assert.equal((await f.visit("/owner/analytics?days=7")).status, 404);
  assert.equal((await request(owner.cookie, valid, "HEAD")).status, 200);
  for (const token of ["", await f.accessToken({ audience: "wrong" }), await f.accessToken({ expiration: "1 second ago" })]) {
    const page = await request(owner.cookie, token);
    assert.equal(page.status, 200);
    const html = await page.text();
    assert.match(html, /Randall Automation Works/);
    assert.match(html, /Connected Frontiers/);
    assert.doesNotMatch(html, /<dt>Sessions<\/dt>/);
  }
  assert.deepEqual(f.reportRequests, []);
  const page = await request(owner.cookie, valid);
  assert.equal(page.status, 200);
  assert.match(page.headers.get("Cache-Control"), /private, no-store/);
  const html = await page.text();
  assert.match(html, /Google Analytics · RAW/);
  assert.match(html, /Last 7 days/);
  assert.match(html, /<dt>Sessions<\/dt><dd>41<\/dd>/);
  assert.match(html, /IT Setup &amp; Support/);
  assert.match(html, /google \/ organic/);
  assert.match(html, /business-profile/);
  assert.match(html, /Connected Frontiers/);
  assert.match(html, /Which inquiries turn into paid work/);
  assert.doesNotMatch(html, /fixture-reporting|fixture-federation|googletagmanager/);
  assert.equal((await request(other.cookie, valid)).status, 404);
  assert.doesNotMatch(await (await request(owner.cookie, "invalid")).text(), /<dt>Sessions<\/dt>/);
});

test("GA4 reports render with only the verified Google owner session when portal federation is configured", async t => {
  const f = await environment(t, true);
  f.env.GA4_PORTAL_WIF_PROVIDER = "//iam.googleapis.com/projects/1/locations/global/workloadIdentityPools/test/providers/google-only";
  f.env.GA4_PORTAL_WIF_PRIVATE_KEY = await exportPKCS8(portalFixtureKeys.privateKey);
  const owner = await f.signup("owner-google-subject", ownerEmail);
  const other = await f.signup("applicant-subject", "applicant@example.invalid");
  const wrongSubject = await f.signup("wrong-subject", ownerEmail);
  assert.equal((await f.visit("/portal/analytics")).status, 401);
  assert.equal((await f.visit("/portal/analytics", other.cookie)).status, 404);
  assert.equal((await f.visit("/portal/analytics", wrongSubject.cookie)).status, 401);
  const enrollment = randomUUID();
  await f.success(await f.action("apply", other.cookie, { name: "Approved partner fixture", terms: "1.0" }, enrollment));
  await f.success(await f.action("participation", owner.cookie, {
    id: enrollment, version: "1", status: "approved", written: "yes", note: "Approved in fixture.",
  }));
  assert.equal((await f.visit("/portal/referrals", other.cookie)).status, 200);
  assert.equal((await f.visit("/portal/analytics", other.cookie)).status, 404);
  assert.equal((await f.visit("/portal/analytics", owner.cookie, { method: "HEAD" })).status, 200);
  const retired = await f.visit("/owner/analytics?days=7");
  assert.equal(retired.status, 302);
  assert.equal(retired.headers.get("Location"), "/portal/analytics?days=7");
  assert.equal((await f.visit("/owner/analytics?portal_setup=1", owner.cookie)).status, 404);
  assert.equal((await f.visit("/owner/analytics", owner.cookie, { method: "POST" })).status, 405);
  assert.deepEqual(f.reportRequests, []);

  const page = await f.visit("/portal/analytics?days=7", owner.cookie);
  assert.equal(page.status, 200);
  assert.match(page.headers.get("Cache-Control"), /private, no-store/);
  const report = await page.text();
  assert.match(report, /<dt>Sessions<\/dt><dd>41<\/dd>/);
  assert.match(report, /Randall Automation Works/);
  assert.match(report, /Connected Frontiers/);
  assert.doesNotMatch(report, /fixture-reporting|fixture-federation|PRIVATE KEY|googletagmanager/);
  assert.ok(f.reportRequests.includes("federation"));

  const before = f.reportRequests.length;
  f.env.GA4_PORTAL_WIF_PRIVATE_KEY = "invalid key";
  const degraded = await (await f.visit("/portal/analytics", owner.cookie)).text();
  assert.match(degraded, /Connected Frontiers/);
  assert.doesNotMatch(degraded, /<dt>Sessions<\/dt>/);
  assert.equal(f.reportRequests.length, before);
});

test("Google authorization and portal sessions enforce owner identity and callback integrity", async t => {
  const f = await environment(t);
  const landing = await f.visit("/portal");
  assert.match(await landing.text(), /Sign in with Google/);
  assert.equal(landing.headers.get("Referrer-Policy"), "same-origin");
  assert.equal((await f.form("/portal/auth/google", "", {}, "https://other.example")).status, 403);
  assert.equal((await f.visit("/portal/analytics")).status, 401);
  assert.equal((await f.visit("/owner/analytics")).status, 404);
  const owner = await f.signup("owner-google-subject", ownerEmail, {}, undefined, "/portal/analytics");
  assert.equal(await f.success(owner.response), "/portal/analytics");
  for (const path of ["analytics", "affiliates", "referrals", "commissions", "questions", "measurement"]) {
    const page = await f.visit("/portal/" + path, owner.cookie);
    assert.equal(page.status, 200, await page.clone().text());
    assert.match(page.headers.get("Cache-Control"), /private, no-store/);
    assert.match(page.headers.get("X-Robots-Tag"), /noindex/);
    assert.doesNotMatch(await page.text(), /googletagmanager|generate_lead|cloudflareinsights/);
  }
  assert.equal((await f.visit(owner.url, owner.flow)).headers.get("Location"), "/portal?signin=retry");
  assert.equal((await f.visit(owner.url, "")).headers.get("Location"), "/portal?signin=retry");
  const forgedSubject = await f.signup("wrong-subject", ownerEmail);
  assert.equal((await f.visit("/portal/commissions", forgedSubject.cookie)).status, 401);
  const signedWrongEmail = await f.signup("owner-google-subject", "wrong@example.invalid");
  assert.equal((await f.visit("/portal/affiliates", signedWrongEmail.cookie)).status, 401);
  for (const claims of [
    { issuer: "https://elsewhere.example" }, { aud: "elsewhere" }, { exp: Math.floor(Date.now() / 1000) - 90 },
    { nonce: "wrong-nonce" }, { verified: false },
  ]) {
    assert.equal((await f.signup("wrong-subject", "other@example.invalid", claims)).cookie, undefined);
  }
  assert.equal((await f.signup("wrong-subject", "other@example.invalid", {}, f.otherKey)).cookie, undefined);
  const redirected = await f.signup("owner-google-subject", ownerEmail, { redirect: true });
  assert.equal(await f.success(redirected.response), "/portal?signin=retry");
  assert.equal(redirected.cookie, undefined);
  assert.equal((await f.form("/portal/auth/signout", owner.cookie, {})).status, 303);
  assert.equal((await f.visit("/portal/questions", owner.cookie)).status, 401);
  assert.equal((await f.visit("/portal", "", {}, { ...f.env, RAW_PORTAL_GOOGLE_CLIENT_SECRET: undefined })).status, 503);
});

test("private rollout allows only the owner and designated affiliate test account", async t => {
  const f = await environment(t);
  const earlyAccount = await f.signup("public-subject", "public@example.invalid");
  assert.ok(earlyAccount.cookie);

  f.env.RAW_PORTAL_PUBLIC = "false";
  f.env.RAW_PORTAL_TEST_EMAIL = "pilot@example.invalid";
  assert.equal((await (await f.visit("/api/affiliate-portal/status")).json()).enabled, false);
  assert.equal((await f.visit("/portal/overview", earlyAccount.cookie)).status, 401);
  assert.equal((await f.signup("other-subject", "other@example.invalid")).cookie, undefined);

  const pilot = await f.signup("pilot-subject", "pilot@example.invalid");
  assert.ok(pilot.cookie);
  assert.equal((await f.visit("/portal/analytics", pilot.cookie)).status, 404);

  const owner = await f.signup("owner-google-subject", ownerEmail);
  assert.ok(owner.cookie);
  assert.equal((await f.visit("/portal/analytics", owner.cookie)).status, 200);

  f.env.RAW_PORTAL_PUBLIC = "true";
  f.env.RAW_PORTAL_OWNER_SUBJECT = undefined;
  assert.equal((await (await f.visit("/api/affiliate-portal/status")).json()).enabled, false);
  assert.equal((await f.signup("other-subject", "other@example.invalid")).cookie, undefined);

  f.env.RAW_PORTAL_OWNER_SUBJECT = "owner-google-subject";
  assert.equal((await (await f.visit("/api/affiliate-portal/status")).json()).enabled, true);
  assert.ok((await f.signup("other-subject", "other@example.invalid")).cookie);
});


test("portal mail follows saved events to the correct inbox once, including an interrupted delivery", async t => {
  const f = await environment(t);
  const owner = (await f.signup("owner-google-subject", ownerEmail)).cookie;
  const email = "notification-pilot@example.invalid";
  const partner = (await f.signup("notification-pilot", email)).cookie;
  const application = await f.visit("/portal", partner);
  assert.match(await application.text(), /<a href="\/privacy">RAW privacy policy<\/a>/);
  const id = randomUUID(), question = randomUUID(), reply = randomUUID();
  const draft = { name: "Notification pilot", terms: "1.0", to: "unused@example.invalid" };
  for (let i = 0; i < 2; i++) await f.success(await f.action("apply", partner, draft, id));
  assert.equal((await f.visit("/portal/faq", partner)).status, 404);
  const approval = { id, version: "1", status: "approved", written: "yes", note: "Private enrollment reference" };
  const approvalId = randomUUID();
  for (let i = 0; i < 2; i++) await f.success(await f.action("participation", owner, approval, approvalId));
  const next = "/portal/questions/" + question;
  const renamedEmail = "renamed-pilot@example.invalid";
  const renamed = await f.signup("notification-pilot", renamedEmail, {}, undefined, next);
  assert.equal(renamed.response.headers.get("Location"), next);
  const signedOut = await (await f.visit(next)).text();
  assert.ok(signedOut.includes(encodeURIComponent(next)));
  const questionFields = { title: "Private topic", body: "Private question content" };
  for (let i = 0; i < 2; i++) await f.success(await f.action("question", partner, questionFields, question));
  for (let i = 0; i < 2; i++) await f.success(await f.action("reply", owner, { id: question, body: "Private reply content" }, reply));
  assert.equal(f.portal.raw.prepare("SELECT COUNT(*) AS n FROM portal_mail WHERE state='pending'").get().n, 4);

  const calls = new Map();
  const previousFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    assert.equal(url, "https://api.resend.com/emails");
    assert.equal(init.redirect, "manual");
    const key = init.headers["Idempotency-Key"];
    const message = JSON.parse(init.body);
    const previous = calls.get(key);
    if (previous) assert.deepEqual(previous, message);
    calls.set(key, message);
    if (key.endsWith("application/" + id) && !previous) throw new Error("Uncertain delivery");
    return Response.json({ id: "captured-" + key });
  };
  t.after(() => { globalThis.fetch = previousFetch; });
  const mailEnv = { ...f.env, RAW_PORTAL_MAIL_FROM: "RAW <portal@example.invalid>", RAW_PORTAL_RESEND_KEY: "controlled-fixture" };
  await Promise.all([worker.scheduled({}, mailEnv), worker.scheduled({}, mailEnv)]);
  f.portal.raw.exec("UPDATE portal_mail SET available_at=0 WHERE state='pending'");
  await worker.scheduled({}, mailEnv);
  await worker.scheduled({}, mailEnv);
  assert.equal(calls.size, 4);
  const notices = [...calls.values()];
  assert.deepEqual(notices.map(row => [row.subject, row.to[0]]).sort(), [
    ["RAW · New affiliate application", ownerEmail], ["RAW · An affiliate sent you a message", ownerEmail],
    ["RAW · Your RAW affiliate application was approved", renamedEmail], ["RAW · Chris replied to your question", renamedEmail],
  ].sort());
  for (const message of notices) {
    assert.doesNotMatch(JSON.stringify(message), /Private (topic|question|reply|enrollment)|unused@example/);
    assert.match(message.text, /https:\/\/randallautomationworks\.com\/portal/);
  }
  assert.equal(f.portal.raw.prepare("SELECT COUNT(*) AS n FROM portal_mail WHERE state='accepted'").get().n, 4);
  assert.equal(f.portal.raw.prepare("SELECT attempts FROM portal_mail WHERE kind='application'").get().attempts, 2);
  const faq = await f.visit("/portal/faq?q=prepaid", partner);
  assert.equal(faq.status, 200);
  const content = await faq.text();
  assert.match(content, /What about six or twelve months prepaid/);
  assert.doesNotMatch(content, /Who is a good fit/);
  assert.match(await (await f.visit("/portal/faq?q=nothing-matches", partner)).text(), /No matching questions/);
  assert.equal((await f.visit("/portal/analytics", partner)).status, 404);
});

test("owner sees the original inquiry and quote even when the package has since changed", async t => {
  const f = await environment(t);
  const owner = (await f.signup("owner-google-subject", ownerEmail)).cookie;
  const id = randomUUID();
  const original = JSON.stringify({
    name: "Sample Visitor", email: "visitor@example.invalid", phone: "", message: "Call after 3\n<sample>",
    package: "Personal Care", included_computers: 1, included_retained_backup_gb: 512,
    recurring_service_total: "$99 per month", discount_bps: 0, service: "IT Setup & Support",
    quote_lines: JSON.stringify([{ name: "Care & support", quantity: 1, serviceTotalCents: 9900 }]),
    historical_note: "Kept exactly",
  });
  f.portal.raw.prepare(`INSERT INTO portal_intake
    (id, source, channel, source_method, attribution, name, email, business, message, permission,
     original_json, received_at, received_day, request_hash)
    VALUES (?, 'website', 'direct', 'unknown', 'none', 'Sample Visitor', 'visitor@example.invalid', '',
      'Call after 3', 'Consented', ?, '2026-12-01T10:00:00Z', '2026-12-01', 'fixture')`).run(id, original);
  const view = async () => (await f.visit("/portal/referrals/" + id, owner)).text();
  const html = await view();
  assert.match(html, /<dt>Package<\/dt><dd>Personal Care<\/dd>/);
  assert.match(html, /<dd>512 GB<\/dd>/);
  assert.match(html, /<dd>\$99 per month<\/dd>/);
  assert.match(html, /<dd>0%<\/dd>/);
  assert.match(html, /<dt>Phone<\/dt><dd>Not provided<\/dd>/);
  assert.match(html, /Call after 3\n&lt;sample&gt;/);
  assert.match(html, /Care &amp; support<\/dt><dd>Qty 1 · \$99\.00/);
  assert.match(html, /<summary>Raw JSON<\/summary><pre>.*Kept exactly/);
  assert.equal(f.portal.raw.prepare("SELECT original_json FROM portal_intake WHERE id=?").get(id).original_json, original);

  const update = f.portal.raw.prepare("UPDATE portal_intake SET original_json=? WHERE id=?");
  update.run(JSON.stringify({ pricing_status: "scope_quote_required", recurring_service_total: "Known subtotal only · $49 per month",
    unresolved_scope: "Confirm storage", quote_lines: "unreadable" }), id);
  const partial = await view();
  assert.match(partial, /<dd>Known subtotal only · \$49 per month<\/dd>/);
  assert.match(partial, /<dd>Confirm storage<\/dd>/);
  assert.doesNotMatch(partial, /<h3>Quote items/);
  update.run("Old note </pre>", id);
  assert.match(await view(), /<pre>Old note &lt;\/pre&gt;<\/pre>/);
});

test("ordinary partner and owner actions isolate referrals and return accurate cash and commission evidence", async t => {
  const f = await environment(t);
  const owner = (await f.signup("owner-google-subject", ownerEmail)).cookie;
  const graphicsLinks = ["/partner-graphics", "/affiliate-kit/partner-graphics/RAW-Partner-Marketing-Graphics.zip"];
  const ownerResources = await f.visit("/portal/resources", owner);
  assert.equal(ownerResources.status, 200);
  const ownerResourcesHtml = await ownerResources.text();
  const guestResourcesHtml = await (await f.visit("/portal/resources")).text();
  for (const href of graphicsLinks) {
    assert.ok(ownerResourcesHtml.includes('href="' + href + '"'), href);
    assert.ok(!guestResourcesHtml.includes('href="' + href + '"'), href);
  }
  const affiliate = async (label) => {
    const login = await f.signup("partner-" + label, label.toLowerCase() + "@example.invalid");
    const key = randomUUID();
    assert.equal((await f.visit("/portal/referrals", login.cookie)).status, 404);
    await f.success(await f.action("apply", login.cookie, { name: "Partner " + label, terms: "1.0" }, key));
    await f.success(await f.action("apply", login.cookie, { name: "Partner " + label, terms: "1.0" }, key));
    assert.equal((await f.visit("/portal/resources/quick-start", login.cookie)).status, 404);
    const pendingResources = await f.visit("/portal/resources", login.cookie);
    const pendingResourcesHtml = await pendingResources.text();
    assert.doesNotMatch(pendingResourcesHtml, /Affiliate marketing kit/);
    for (const href of graphicsLinks) assert.ok(!pendingResourcesHtml.includes('href="' + href + '"'), href);
    assert.match(await (await f.visit("/portal", login.cookie)).text(), /Application received/);
    assert.equal((await f.action("refer", login.cookie, {})).status, 403);
    const decision = { id: key, version: "1", status: "approved", written: "yes", note: "Test enrollment recorded separately." };
    const approvalKey = randomUUID();
    await f.success(await f.action("participation", owner, decision, approvalKey));
    await f.success(await f.action("participation", owner, decision, approvalKey));
    const code = f.portal.raw.prepare("SELECT code FROM portal_affiliates WHERE id = ?").get(key).code;
    assert.match(await (await f.visit("/portal", login.cookie)).text(), new RegExp(code));
    const resource = await f.visit("/portal/resources/quick-start", login.cookie);
    assert.equal(resource.status, 200);
    assert.match(resource.headers.get("Content-Disposition"), /raw-quick-start.md/);
    assert.match(await resource.text(), /RAW referral partner quick start/);
    const resourcePage = await f.visit("/portal/resources", login.cookie);
    assert.equal(resourcePage.status, 200);
    const resourcePageHtml = await resourcePage.text();
    assert.match(resourcePageHtml, /Affiliate marketing kit/);
    assert.match(resourcePageHtml, /Get all 24 shareable PNGs/);
    for (const href of graphicsLinks) assert.ok(resourcePageHtml.includes('href="' + href + '"'), href);
    for (const asset of ["copy-and-share.html", "raw-affiliate-marketing-kit.zip", "copy-and-captions.txt"]) {
      assert.ok(resourcePageHtml.includes('href="/affiliate-kit/' + asset + '"'), asset);
    }
    return { id: key, cookie: login.cookie, code };
  };
  const a = await affiliate("A");
  const b = await affiliate("B");
  const refer = async (label, actor) => {
    const key = randomUUID();
    const request = { name: label, business: label + " Company", email: label.toLowerCase().replaceAll(" ", ".") + "@example.invalid", message: "Setup and checked recovery", permission: "yes" };
    await f.success(await f.action("refer", actor.cookie, request, key));
    await f.success(await f.action("refer", actor.cookie, request, key));
    assert.equal((await f.action("refer", actor.cookie, { ...request, business: "Modified" }, key)).status, 409);
    return key;
  };
  const care = await refer("Care", a);
  const plus = await refer("Plus", b);
  const starter = await refer("Starter", a);
  const cCare = randomUUID();
  const review = (referral, crm, terms = {}, values = {}) => f.action("review-referral", owner, {
    id: referral, version: "1", previous_stage: "received", credit: "accepted", stage: "qualified", checked: "yes", crm,
    stage_ref: "CF prospect review", stage_day: day(-1), note: "Verified first eligible introduction.", ...terms, ...values,
  });
  await f.success(await review(care, cCare, { plan: "Business Care", term: "monthly", period: month(-5) }));
  await f.success(await review(plus, randomUUID(), { plan: "Business Plus", term: "six", period: month(-3) }));
  assert.equal((await review(starter, cCare)).status, 409);
  await f.success(await review(starter, randomUUID()));
  assert.equal(f.portal.raw.prepare("SELECT plan FROM portal_intake WHERE id = ?").get(starter).plan, null);
  assert.equal((await f.visit("/portal/referrals/" + plus, a.cookie)).status, 404);
  assert.doesNotMatch(await (await f.visit("/portal/referrals/" + care, a.cookie)).text(), /CF prospect review|care@example.invalid/);
  assert.equal((await f.visit("/portal/analytics", a.cookie)).status, 404);

  const thread = randomUUID();
  const question = { title: "Backups for my referral", referral: care, body: "When can the business discuss recovery?" };
  await f.success(await f.action("question", a.cookie, question, thread));
  await f.success(await f.action("question", a.cookie, question, thread));
  assert.equal((await f.action("reply", b.cookie, { id: thread, body: "Other partner attempt" })).status, 404);
  assert.equal((await f.visit("/portal/questions/" + thread, b.cookie)).status, 404);
  await f.success(await f.action("reply", owner, { id: thread, body: "<script>Schedule review next week</script>" }));
  assert.match(await (await f.visit("/portal/questions/" + thread, a.cookie)).text(), /&lt;script&gt;Schedule/);

  const month1 = randomUUID();
  const payment = (id, plan, term, period, cleared, amount, reference, requestKey, evidence = "service") =>
    f.action("payment", owner, { id, plan, term, period, cleared, amount, reference, evidence, confirmed: "yes",
      ...(evidence === "review" ? { note: "Possible refund. Check the written treatment." } : {}) }, requestKey);
  assert.equal((await payment(starter, "IT Essentials", "monthly", month(-5), day(-5), "199", "basis-not-saved")).status, 409);
  assert.equal(f.portal.raw.prepare("SELECT count(*) AS n FROM portal_payments WHERE intake_id = ?").get(starter).n, 0);
  await f.success(await payment(care, "Business Care", "monthly", month(-5), day(-5), "449.00", "care-one", month1));
  await f.success(await payment(care, "Business Care", "monthly", month(-5), day(-5), "449.00", "care-one", month1));
  assert.equal((await payment(care, "Business Care", "monthly", month(-5), day(-5), "449", "care-duplicate")).status, 409);
  await f.success(await payment(care, "Business Care", "monthly", month(-4), day(-4), "449.00", "care-two"));
  await f.success(await payment(plus, "Business Plus", "six", month(-3), day(-4), "4839.30", "plus-prepaid"));
  await f.success(await payment(care, "Business Care", "monthly", month(-4), day(-3), "0.00", "care-refund-review", undefined, "review"));
  const snapshot = f.portal.raw.prepare("SELECT SUM(award_cents) AS earned, SUM(cents) AS cash FROM portal_payments WHERE classification = 'earned'").get();
  assert.equal(snapshot.earned, 27500);
  const report = await (await f.visit("/portal/analytics?days=28", owner)).text();
  assert.match(report, /Which inquiries turn into paid work/);
  assert.match(report, /Inquiries with a payment<\/dt><dd>0<\/dd>/); // All these receipts predate their inquiries.
  f.portal.raw.exec("SAVEPOINT conversion_fixture");
  const today = f.portal.raw.prepare("SELECT received_day FROM portal_intake WHERE id=?").get(care).received_day;
  f.portal.raw.prepare("UPDATE portal_payments SET cleared_day=? WHERE reference IN ('care-one','care-two')").run(today);
  const converted = await (await f.visit("/portal/analytics?days=28", owner)).text();
  assert.match(converted, /Inquiries with a payment<\/dt><dd>1<\/dd>/);
  assert.match(converted, /Cleared service cash<\/dt><dd>\$898\.00<\/dd>/);
  assert.match(converted, /With an accepted referral<\/dt><dd>2<\/dd>/);
  assert.match(converted, /With a paying referral<\/dt><dd>1<\/dd>/);
  assert.match(converted, /Average time to first payment<\/dt><dd>0\.0 days<\/dd>/);
  f.portal.raw.exec("ROLLBACK TO conversion_fixture");
  f.portal.raw.exec("RELEASE conversion_fixture");

  assert.equal(snapshot.cash, 573730);
  const payout = { affiliate: a.id, payment: month1, amount: "37.50", reference: "payout-fixture-1", paid: day(-3) };
  await f.success(await f.action("due-date", owner, { id: month1, referral: care, due: day(-4), note: "Agreed payout date in written program confirmation." }));
  assert.match(await (await f.visit("/portal/commissions", a.cookie)).text(), new RegExp(day(-4)));
  const payoutKey = randomUUID();
  await f.success(await f.action("payout", owner, payout, payoutKey));
  await f.success(await f.action("payout", owner, payout, payoutKey));
  assert.equal((await f.action("payout", owner, { ...payout, reference: "second-transfer" })).status, 409);
  assert.equal((await f.action("payout", b.cookie, payout)).status, 404);
  const money = await (await f.visit("/portal/commissions", owner)).text();
  for (const v of ["$237.50", "$75.00", "$37.50", "Timing not set", "Payments under review"]) assert.ok(money.includes(v), v);
  assert.doesNotMatch(await (await f.visit("/portal/commissions?notice=payout", a.cookie)).text(), /Completed payout recorded|\$200\.00/);
  await f.success(await payment(care, "Business Care", "monthly", month(-1), day(-1), "449.00", "care-month-five"));
  assert.equal(f.portal.raw.prepare("SELECT classification FROM portal_payments WHERE reference = 'care-month-five'").get().classification, "service-only");

  await f.success(await f.action("participation", owner, { id: a.id, version: "2", status: "suspended", note: "Temporary suspension." }));
  const suspendedResourcesHtml = await (await f.visit("/portal/resources", a.cookie)).text();
  for (const href of graphicsLinks) assert.ok(!suspendedResourcesHtml.includes('href="' + href + '"'), href);
  assert.equal((await f.action("refer", a.cookie, {})).status, 403);
  assert.match(await (await f.visit("/portal/commissions", a.cookie)).text(), /\$37\.50/);
  await f.success(await f.action("affiliate-access", owner, { id: a.id, version: "3", access: "revoke", note: "Fixture account revocation." }));
  assert.equal((await f.visit("/portal/commissions", a.cookie)).status, 401);
  assert.equal((await f.signup("partner-A", "a@example.invalid")).cookie, undefined);
  assert.equal(f.portal.raw.prepare("SELECT SUM(cents) AS sent FROM portal_payouts").get().sent, 3750);

  const contact = (body) => f.visit("/api/contact", "", { method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const submitted = { name: "Website Visitor", email: "site@example.invalid", organization: "Website Fixture", message: "Can we discuss device care?",
    location: "Montrose", delivery: "discuss", consent: "on", submission_id: randomUUID(), referral_code: b.code.toLowerCase(), contact_source: "google" };
  assert.equal((await contact(submitted)).status, 200);
  assert.equal((await contact(submitted)).status, 200);
  assert.equal((await contact({ ...submitted, referral_code: a.code })).status, 409);
  assert.equal(f.captured.length, 1);
  const intake = f.portal.raw.prepare("SELECT affiliate_id, channel FROM portal_intake WHERE id = ?").get(submitted.submission_id);
  assert.equal(intake.affiliate_id, b.id);
  assert.equal(intake.channel, "google");
  const linked = "/portal/referrals/" + submitted.submission_id;
  assert.match(await (await f.visit(linked, owner)).text(), /<dt>Location<\/dt><dd>Montrose<\/dd>/);
  const partnerDetail = await f.visit(linked, b.cookie);
  assert.equal(partnerDetail.status, 200);
  assert.doesNotMatch(await partnerDetail.text(), /Original submission values|site@example.invalid|Raw JSON|Can we discuss device care/);
  // Simulate a retry of an inquiry that reached the prior Worker but lost its response.
  for (const link of ["", "linkedin"]) {
    const form = { ...submitted, referral_code: "", submission_id: randomUUID(), contact_source: link,
      website_landing_page: "/it-services", website_source: "google" };
    const sent = f.captured.length;
    assert.equal((await contact(form)).status, 200);
    const row = f.portal.raw.prepare("SELECT * FROM portal_intake WHERE id = ?").get(form.submission_id);
    const previous = {
      key: row.id, source: "website", channel: link || "direct", method: link ? "prospect supplied" : "unknown",
      code: null, reportedCode: null, affiliate: null, principal: "", name: row.name, email: row.email, business: row.business,
      message: row.message, permission: row.permission, original: row.original_json, delivery: "portal",
    };
    const previousHash = createHash("sha256").update(JSON.stringify(previous)).digest("hex");
    assert.equal(row.request_hash, previousHash);
    assert.equal((await contact(form)).status, 200);
    assert.equal((await contact({ ...form, message: "Change this request" })).status, 409);
    assert.equal((await contact({ ...form, website_source: "bing" })).status, 409);
    assert.equal(f.captured.length, sent + 1);
  }
  f.breakEmail();
  const interrupted = { ...submitted, organization: "Interrupted Company", submission_id: randomUUID(), referral_code: "unknown" };
  assert.deepEqual(await (await contact(interrupted)).json(), { ok: true, providerAcknowledged: false, codeProvided: true });
  assert.equal((await contact(interrupted)).status, 200);
  assert.equal(f.captured.length, 4);
  assert.equal(f.portal.raw.prepare("SELECT delivery FROM portal_intake WHERE id = ?").get(interrupted.submission_id).delivery, "uncertain");
  assert.equal((await f.visit("/portal/referrals/" + interrupted.submission_id, b.cookie)).status, 404);
  const tracked = { ...submitted, submission_id: randomUUID(), referral_code: "", contact_source: "",
    website_landing_page: "/website-design", website_source: "referral", website_campaign: "raw-partner-referral" };
  assert.equal((await contact(tracked)).status, 200);
  assert.equal((await contact(tracked)).status, 200);
  const trackedIntake = f.portal.raw.prepare("SELECT affiliate_id, channel, source_method FROM portal_intake WHERE id = ?").get(tracked.submission_id);
  assert.equal(trackedIntake.affiliate_id, null);
  assert.equal(trackedIntake.channel, "partner_link");
  assert.equal(trackedIntake.source_method, "website campaign");

  for (const [source, changes, expected] of [
    ["google", {}, "google"], ["bing", {}, "bing"], ["ai_assistant", {}, "ai_assistant"],
    ["referral", {}, "referral"], ["other_search", {}, "other_search"],
    ["google", { website_campaign: "business-profile" }, "google_profile"],
    ["google", { contact_source: "linkedin" }, "linkedin"],
    ["google", { website_landing_page: "/portal" }, "direct"],
    ["affiliate", { contact_source: "affiliate" }, "direct"],
    ["ai_assistant", { referral_code: b.code }, "affiliate"],
  ]) {
    const input = { ...tracked, submission_id: randomUUID(), website_source: source, website_campaign: "", ...changes };
    assert.equal((await contact(input)).status, 200);
    const row = f.portal.raw.prepare("SELECT affiliate_id, channel, source_method FROM portal_intake WHERE id = ?").get(input.submission_id);
    assert.equal(row.channel, expected);
    assert.equal(row.affiliate_id, changes.referral_code ? b.id : null);
    if (source === expected) assert.equal(row.source_method, "website source (unverified)");
  }
  assert.match(await (await f.visit("/portal/analytics", owner)).text(), /Partner website link/);
});

test("active partners submit private W-9s and only the owner can review and download them", async t => {
  const f = await environment(t);
  const owner = (await f.signup("owner-google-subject", ownerEmail)).cookie;
  const partner = (await f.signup("tax-partner", "tax-partner@example.invalid")).cookie;
  const other = (await f.signup("other-tax-partner", "tax-other@example.invalid")).cookie;
  const unaffiliated = (await f.signup("tax-applicant", "tax-applicant@example.invalid")).cookie;
  const id = randomUUID(), otherId = randomUUID();
  await f.success(await f.action("apply", partner, { name: "Tax fixture partner", terms: "1.0" }, id));
  await f.success(await f.action("apply", other, { name: "Other tax fixture", terms: "1.0" }, otherId));

  const detail = await f.visit("/portal/affiliates/" + id, owner);
  const displayed = await detail.text();
  assert.match(displayed, /Approve application/);
  assert.match(displayed, /name="written" value="yes" required/);
  assert.match(displayed, /queues an approval email/);
  assert.doesNotMatch(displayed, /Tax setup and W-9/);
  const approval = { id, version: "1", status: "approved", note: "Fixture written confirmation <sample>" };
  const missingConfirmation = await f.action("participation", owner, approval);
  assert.equal(missingConfirmation.status, 400);
  const retained = await missingConfirmation.text();
  assert.match(retained, /Confirm the enrollment and payout arrangements in writing/);
  assert.match(retained, /Fixture written confirmation &lt;sample&gt;/);
  assert.match(retained, /Approve application/);
  assert.equal(f.portal.raw.prepare("SELECT status, code FROM portal_affiliates WHERE id = ?").get(id).status, "pending");
  assert.equal(f.portal.raw.prepare("SELECT COUNT(*) AS n FROM portal_mail WHERE kind='approval'").get().n, 0);

  const files = new Map();
  let interrupted = false;
  let storageUnavailable = false;
  const bucket = {
    async put(key, bytes, options) {
      assert.equal(options.onlyIf.get("If-None-Match"), "*");
      const reservedId = key.split("/").at(-1).slice(0, -4);
      assert.ok(f.portal.raw.prepare("SELECT id FROM portal_tax_submissions WHERE id = ?").get(reservedId));
      if (storageUnavailable) throw new Error("Fixture R2 write did not start");
      if (files.has(key)) return null;
      const object = { bytes, size: bytes.byteLength, customMetadata: options.customMetadata };
      files.set(key, object);
      if (interrupted) { interrupted = false; throw new Error("Fixture lost the R2 write response"); }
      return object;
    },
    async head(key) { return files.get(key) ?? null; },
    async get(key) {
      const item = files.get(key);
      return item ? { ...item, body: new Response(item.bytes).body } : null;
    },
  };
  f.env.RAW_PORTAL_TAX_FILES = bucket;
  assert.equal((await f.visit("/portal/tax", partner)).status, 404);
  f.env.RAW_PORTAL_TAX_ENABLED = "true";
  assert.equal((await f.visit("/portal/tax", partner)).status, 404);
  assert.equal((await f.visit("/portal/tax", unaffiliated)).status, 404);
  assert.equal((await f.visit("/portal/tax")).status, 401);
  const healthy = { ...approval, written: "yes" };
  await f.success(await f.action("participation", owner, healthy));
  await f.success(await f.action("participation", owner, { ...healthy, id: otherId }));
  const confirmed = f.portal.raw.prepare("SELECT status, code FROM portal_affiliates WHERE id = ?").get(id);
  assert.equal(confirmed.status, "approved");
  assert.match(confirmed.code, /^RAW-[A-Z0-9]+$/);
  const partnerPage = await f.visit("/portal/tax", partner);
  assert.equal(partnerPage.status, 200);
  assert.match(partnerPage.headers.get("Cache-Control"), /private, no-store/);
  const taxForm = await partnerPage.text();
  assert.match(taxForm, /multipart\/form-data/);
  assert.match(taxForm, /name="classification" required/);
  assert.match(taxForm, /Form W-9 is for U.S. persons/);
  assert.match(await (await f.visit("/portal/affiliates/" + id, owner)).text(), /Tax setup and W-9/);
  assert.equal((await f.visit("/portal/tax/" + id, partner)).status, 404);
  assert.equal((await f.visit("/portal/tax/" + id, other)).status, 404);
  assert.equal((await f.visit("/portal/tax", partner, {}, { ...f.env, RAW_PORTAL_TAX_FILES: undefined })).status, 404);
  assert.equal((await f.signup("tax-partner", "tax-partner@example.invalid", {}, undefined, "/portal/tax")).response.headers.get("Location"), "/portal/tax");

  const pdf = "%PDF-1.7\nSynthetic document, no tax number\n%%EOF\n";
  const newUpload = randomUUID();
  function upload(cookie, values = {}, file = new File([pdf], "fixture.pdf", { type: "application/pdf" }), originHeader = origin) {
    const form = new FormData();
    for (const [key, value] of Object.entries({
      request_id: newUpload, prior: "", legal_name: "Tax owner <fixture>", business_name: "Fixture DBA",
      classification: "individual", address: "000 Test Road", city: "Pretend City", region: "CO",
      postal_code: "00000", country: "United States", ...values,
    })) form.set(key, value);
    form.set("w9", file);
    return f.visit("/portal/action/tax-upload", cookie, { method: "POST", headers: { Origin: originHeader }, body: form });
  }
  assert.equal((await upload(owner)).status, 404);
  assert.equal((await upload(unaffiliated)).status, 404);
  assert.equal((await upload(partner, {}, undefined, "https://different.example.invalid")).status, 403);
  assert.equal((await upload(partner, { classification: "unrecognized" })).status, 400);
  assert.equal((await upload(partner, {}, new File(["not a PDF"], "fixture.pdf", { type: "application/pdf" }))).status, 400);
  const oversized = new File([new Uint8Array(5 * 1024 * 1024 + 32 * 1024)], "large.pdf", { type: "application/pdf" });
  assert.equal((await upload(partner, {}, oversized)).status, 413);
  assert.equal(files.size, 0);

  interrupted = true;
  const interruptedUpload = await upload(partner);
  assert.equal(interruptedUpload.status, 503);
  assert.doesNotMatch(await interruptedUpload.text(), /Fixture DBA|Test Road|tax number/);
  assert.equal(f.portal.raw.prepare("SELECT COUNT(*) AS n FROM portal_tax_submissions WHERE submitted_at IS NULL").get().n, 1);
  assert.equal((await f.visit("/portal/tax/" + id + "/" + newUpload + "/w9", owner)).status, 404);
  assert.match(await (await f.visit("/portal/tax", partner)).text(), /Finish your last upload/);
  assert.doesNotMatch(await (await f.visit("/portal/tax", other)).text(), /Finish your last upload/);
  assert.equal((await f.action("tax-resume", other, { upload: newUpload })).status, 404);
  await f.success(await f.action("tax-resume", partner, { upload: newUpload }));
  await f.success(await upload(partner, { request_id: randomUUID() }));
  await f.success(await upload(partner));
  assert.equal((await upload(partner, { business_name: "Changed replay" })).status, 409);
  assert.equal(files.size, 1);
  assert.equal(f.portal.raw.prepare("SELECT COUNT(*) AS n FROM portal_tax_submissions").get().n, 1);

  const ownerPage = "/portal/tax/" + id;
  const ownerHtml = await (await f.visit(ownerPage, owner)).text();
  assert.match(ownerHtml, /Tax owner &lt;fixture&gt;/);
  assert.match(ownerHtml, /Download current signed W-9/);
  assert.doesNotMatch(ownerHtml, /Synthetic document/);
  const otherHtml = await (await f.visit("/portal/tax", other)).text();
  assert.doesNotMatch(otherHtml, /Fixture DBA|Test Road/);
  const commissions = await (await f.visit("/portal/commissions", owner)).text();
  assert.doesNotMatch(commissions, /Fixture DBA|Test Road/);

  const download = ownerPage + "/" + newUpload + "/w9";
  for (const cookie of ["", partner, other, unaffiliated]) {
    assert.equal((await f.visit(download, cookie)).status, 404);
    assert.equal((await f.visit(download, cookie, { method: "HEAD" })).status, 404);
  }
  assert.equal((await f.visit("/portal/tax/" + otherId + "/" + newUpload + "/w9", owner)).status, 404);
  const signed = await f.visit(download, owner);
  assert.equal(signed.status, 200);
  assert.equal(signed.headers.get("Content-Type"), "application/pdf");
  assert.match(signed.headers.get("Content-Disposition"), /^attachment;/);
  assert.match(signed.headers.get("Cache-Control"), /private, no-store/);
  assert.equal(signed.headers.get("X-Content-Type-Options"), "nosniff");
  assert.equal(await signed.text(), pdf);
  const head = await f.visit(download, owner, { method: "HEAD" });
  assert.equal(head.headers.get("Content-Length"), String(Buffer.byteLength(pdf)));
  assert.equal(await head.text(), "");

  const review = { id, upload: newUpload, version: "1", review: "needs-update" };
  assert.equal((await f.action("tax-review", partner, review)).status, 404);
  await f.success(await f.action("tax-review", owner, review));
  const updatedTaxForm = await (await f.visit("/portal/tax", partner)).text();
  assert.match(updatedTaxForm, /Chris requested an updated W-9/);
  assert.match(updatedTaxForm, /value="individual" selected>Individual \/ sole proprietor/);
  assert.doesNotMatch(updatedTaxForm, /value="" selected>Choose a classification/);
  assert.doesNotMatch(await (await f.visit("/portal/tax", other)).text(), /Chris requested an updated W-9/);
  assert.equal((await f.action("tax-review", owner, { ...review, review: "reviewed" })).status, 409);

  const sameRevision = { prior: newUpload };
  const candidateIds = [randomUUID(), randomUUID()];
  const concurrent = await Promise.all(candidateIds.map((request_id, index) => upload(partner, { ...sameRevision, request_id, unit: String(index + 1) })));
  assert.deepEqual(concurrent.map(result => result.status).sort(), [303, 409]);
  const [latest] = f.portal.raw.prepare("SELECT id, version FROM portal_tax_submissions WHERE affiliate_id = ? AND submitted_at IS NOT NULL ORDER BY version DESC").all(id);
  const abandoned = candidateIds.find(candidate => candidate !== latest.id);
  assert.equal((await f.visit(ownerPage + "/" + abandoned + "/w9", owner)).status, 404);
  assert.doesNotMatch(await (await f.visit("/portal/tax", partner)).text(), /Finish your last upload/);
  for (const key of files.keys()) {
    assert.ok(f.portal.raw.prepare("SELECT id FROM portal_tax_submissions WHERE id = ?").get(key.split("/").at(-1).slice(0, -4)));
  }
  assert.equal(latest.version, 2);
  assert.equal((await f.action("tax-review", owner, { ...review, version: "2", review: "reviewed" })).status, 409);
  const usefulReview = { id, upload: latest.id, version: "1", review: "reviewed" };
  const reviewId = randomUUID();
  await f.success(await f.action("tax-review", owner, usefulReview, reviewId));
  await f.success(await f.action("tax-review", owner, usefulReview, reviewId));
  assert.match(await (await f.visit("/portal/tax", partner)).text(), /<strong>Reviewed<\/strong>/);
  assert.equal((await f.visit(download, owner)).status, 200);

  f.env.RAW_PORTAL_TAX_ENABLED = "pilot";
  f.env.RAW_PORTAL_TAX_PILOT_ID = "invalid";
  assert.equal((await f.visit("/portal/tax", partner)).status, 404);
  assert.equal((await f.visit(download, owner)).status, 404);
  f.env.RAW_PORTAL_TAX_PILOT_ID = id;
  assert.equal((await f.visit("/portal/tax", partner)).status, 200);
  assert.match(await (await f.visit("/portal", partner)).text(), />Tax setup<\/a>/);
  assert.equal((await f.visit("/portal/tax", other)).status, 404);
  assert.doesNotMatch(await (await f.visit("/portal", other)).text(), />Tax setup<\/a>/);
  assert.equal((await f.visit("/portal/tax/" + otherId, owner)).status, 404);
  assert.doesNotMatch(await (await f.visit("/portal/affiliates/" + otherId, owner)).text(), /Tax setup and W-9/);
  assert.equal((await upload(other, { request_id: randomUUID() })).status, 404);
  assert.equal((await f.action("tax-resume", other, { upload: newUpload })).status, 404);
  assert.equal((await f.action("tax-review", owner, { ...review, id: otherId })).status, 404);
  assert.equal((await f.visit(download, owner)).status, 200);
  f.env.RAW_PORTAL_TAX_ENABLED = "true";

  await f.success(await f.action("affiliate-access", owner, { id, version: "2", access: "revoke", note: "Fixture revoked" }));
  assert.equal((await upload(partner, { request_id: randomUUID(), prior: latest.id })).status, 401);
  assert.equal((await f.visit("/portal/tax", partner)).status, 401);
  assert.equal((await f.visit(download, owner)).status, 200);
  const needsReselection = randomUUID();
  storageUnavailable = true;
  assert.equal((await upload(other, { request_id: needsReselection })).status, 503);
  const missingPdf = await f.action("tax-resume", other, { upload: needsReselection });
  assert.equal(missingPdf.status, 409);
  assert.match(await missingPdf.text(), /choose the file again/);
  storageUnavailable = false;
  await f.success(await upload(other, { request_id: randomUUID() }));
  const recoveredId = f.portal.raw.prepare("SELECT id FROM portal_tax_submissions WHERE affiliate_id = ? AND submitted_at IS NOT NULL").get(otherId).id;
  assert.equal(recoveredId, needsReselection);
  const otherDocument = "/portal/tax/" + otherId + "/" + recoveredId + "/w9";
  assert.equal((await f.visit(otherDocument, owner)).status, 200);
  f.env.RAW_PORTAL_TAX_ENABLED = "pilot";
  assert.equal((await f.visit(otherDocument, owner)).status, 404);
  assert.equal((await f.visit(otherDocument, owner, { method: "HEAD" })).status, 404);
  assert.equal((await f.visit(download, owner)).status, 200);
  assert.equal((await f.visit("/portal/tax", other)).status, 404);
  assert.equal(f.portal.raw.prepare("SELECT COUNT(*) AS n FROM portal_payouts").get().n, 0);
  assert.equal(f.portal.raw.prepare("SELECT COUNT(*) AS n FROM portal_mail WHERE kind='approval'").get().n, 2);
});
