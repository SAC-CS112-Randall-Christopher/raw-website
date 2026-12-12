import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import { exportJWK, generateKeyPair, SignJWT } from "jose";
import worker from "../dist/server/index.js";

const root = "https://randallautomationworks.com";
const issuer = "https://example-owner.cloudflareaccess.com";
const audience = "fixture-owner-analytics";
const ctx = { waitUntil() {}, passThroughOnException() {} };
const schema = readFileSync(new URL("../db/marketing-metrics.sql", import.meta.url), "utf8");
const dateAgo = days => {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
};

function fixtureDb(sql, init) {
  const db = new DatabaseSync(":memory:");
  db.exec(sql);
  init(db);
  let batches = 0;
  return {
    close: () => db.close(),
    get batches() { return batches; },
    prepare(sql) {
      assert.match(sql.trim(), /^SELECT /);
      return { bind: (...args) => () => ({ success: true, results: db.prepare(sql).all(...args) }) };
    },
    async batch(queries) { batches++; return queries.map(run => run()); },
  };
}

test("the real Worker verifies Access and reads both D1 reports only after authorization", async () => {
  const raw = fixtureDb(schema, db => {
    const old = db.prepare("INSERT INTO marketing_daily VALUES(?,?,?,?,?,?,?,?)");
    old.run(dateAgo(14), "page_view", "/", "/", "direct", "none", "production", 70);
    const add = db.prepare("INSERT INTO marketing_daily_v2 VALUES(?,?,?,?,?,?,?,?,?,?)");
    add.run(dateAgo(1), "page_view", "/", "/website-design", "google", "none", "production", "mobile", "/website-design", 12);
    add.run(dateAgo(2), "inquiry_success", "/contact", "/website-design", "google", "none", "production", "mobile", "/website-design", 2);
    add.run(dateAgo(12), "page_view", "/cybersecurity", "/", "ai_assistant", "none", "production", "mobile", "none", 6);
    for (const [event, count] of [["contact_click", 3], ["phone_click", 2], ["email_click", 1]]) {
      add.run(dateAgo(12), event, "/it-services", "/", "ai_assistant", "none", "production", "mobile", "none", count);
    }
    add.run(dateAgo(27), "booking_click", "/", "/", "social", "none", "production", "desktop", "none", 4);
    add.run(dateAgo(28), "page_view", "/", "/", "social", "none", "production", "desktop", "none", 8888);
    add.run(dateAgo(1), "inquiry_success", "/contact", "/website-design", "social", "none", "test", "mobile", "none", 9999);
    add.run(dateAgo(-1), "booking_click", "/", "/", "direct", "none", "production", "desktop", "none", 7777);
    add.run(dateAgo(1), "demo_play", "/demos", "/demos", "direct", "none", "production", "unknown", "huntress", 3);
    add.run(dateAgo(10), "demo_play", "/demos", "/demos", "direct", "none", "production", "unknown", "huntress", 7);
    add.run(dateAgo(1), "demo_play", "/demos", "/demos", "direct", "none", "test", "unknown", "huntress", 9997);
  });
  const cf = fixtureDb(`CREATE TABLE marketing_daily (
    day TEXT, event TEXT, page TEXT, landing TEXT, channel TEXT, topic TEXT,
    recording TEXT, device TEXT, environment TEXT, count INTEGER
  );`, db => {
    const add = db.prepare("INSERT INTO marketing_daily VALUES(?,?,?,?,?,?,?,?,?,?)");
    add.run(dateAgo(1), "page_view", "/platform/", "/platform/", "raw", "/platform/", "none", "mobile", "production", 8);
    add.run(dateAgo(1), "recording_start", "/platform/", "/platform/", "raw", "/platform/", "equipment-quotes", "mobile", "production", 5);
    add.run(dateAgo(1), "recording_complete", "/platform/", "/platform/", "raw", "/platform/", "equipment-quotes", "mobile", "production", 3);
    add.run(dateAgo(1), "walkthrough_click", "/platform/", "/platform/", "raw", "/platform/", "equipment-quotes", "mobile", "production", 2);
    add.run(dateAgo(1), "inquiry_success", "/get-started/", "/platform/", "raw", "/platform/", "equipment-quotes", "mobile", "production", 1);
    add.run(dateAgo(1), "inquiry_success", "/get-started/", "/platform/", "raw", "/platform/", "equipment-quotes", "mobile", "test", 9999);
  });
  const { publicKey, privateKey } = await generateKeyPair("RS256");
  const untrusted = (await generateKeyPair("RS256")).privateKey;
  const jwk = { ...await exportJWK(publicKey), kid: "fixture", alg: "RS256" };
  const originalFetch = globalThis.fetch;
  let fetches = 0;
  globalThis.fetch = async input => {
    const destination = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    assert.equal(destination, issuer + "/cdn-cgi/access/certs");
    fetches++;
    return Response.json({ keys: [jwk] });
  };
  const env = {
    ANALYTICS_ACCESS_ISSUER: issuer, ANALYTICS_ACCESS_AUDIENCE: audience, ANALYTICS_OWNER_EMAIL: "owner@example.invalid",
    MARKETING_METRICS: raw, CONNECTED_FRONTIERS_METRICS: cf,
    ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) },
  };
  function token({ aud = audience, iss = issuer, exp = "5m", key = privateKey, email = "owner@example.invalid", type = "app" } = {}) {
    return new SignJWT({ email, type }).setProtectedHeader({ alg: "RS256", kid: "fixture" })
      .setAudience(aud).setIssuer(iss).setIssuedAt().setSubject("owner").setExpirationTime(exp).sign(key);
  }
  const visit = (path, { auth, hostname = root, method = "GET", environment = env, headers = {} } = {}) =>
    worker.fetch(new Request(hostname + path, { method, headers: auth ? { ...headers, "Cf-Access-Jwt-Assertion": auth } : headers }), environment, ctx);
  const path = "/owner/analytics";
  try {
    const good = await token();
    const noSession = await visit(path);
    assert.equal(noSession.status, 404);
    assert.match(noSession.headers.get("Cache-Control"), /private, no-store, no-transform/);
    assert.equal((await visit(path, { headers: { Cookie: `CF_Authorization=${good}` } })).status, 404);
    for (const auth of [
      "unsigned", await token({ aud: "wrong" }), await token({ iss: "https://other.example" }),
      await token({ exp: 2 }), await token({ key: untrusted }), await token({ email: "" }), await token({ email: "other@example.invalid" }),
      await token({ type: "org" }),
    ]) assert.equal((await visit(path, { auth })).status, 404);
    assert.equal((await visit(path, { auth: good, hostname: "https://example.workers.dev" })).status, 404);
    assert.equal((await visit(path, { auth: good, environment: { ...env, ANALYTICS_ACCESS_AUDIENCE: undefined } })).status, 404);
    assert.equal((await visit(path, { auth: await token({ email: "Owner@example.invalid" }), method: "HEAD" })).status, 200);
    assert.equal((await visit(path, { auth: good, method: "POST" })).status, 405);
    assert.equal((await visit(path, { auth: good, method: "HEAD" })).status, 200);
    assert.equal(raw.batches + cf.batches, 0);

    const seven = await visit(path, { auth: good });
    assert.equal(seven.status, 200);
    assert.match(seven.headers.get("Cache-Control"), /no-store/);
    assert.match(seven.headers.get("X-Robots-Tag"), /noindex/);
    assert.doesNotMatch(seven.headers.get("Content-Security-Policy"), /script-src/);
    const html = await seven.text();
    assert.match(html, /7 days<\/a>/);
    assert.match(html, /Google reporting is waiting for read-only access/);
    assert.match(html, /aria-current="page">7 days/);
    assert.match(html, /<dt>Page views<\/dt><dd>12<\/dd>/);
    assert.match(html, /<dt>Page views<\/dt><dd>8<\/dd>/);
    assert.match(html, /<dt>Form inquiries<\/dt><dd>2<\/dd>/);
    for (const site of ["raw", "connected-frontiers"]) {
      const card = html.split(`<section class="site" aria-labelledby="${site}-summary">`)[1]?.split("</section>")[0];
      assert.match(card, /<details class="report">\s*<summary>See sources and inquiries<\/summary>\s*<h3>Traffic sources<\/h3>/);
      assert.match(card, /Landing pages before contact[\s\S]*<\/details>/);
    }
    assert.match(html, /<th scope="row">Google<\/th>\s*<td>12<\/td><td>0<\/td><td>2<\/td>/);
    assert.equal(html.match(/Vendor demo plays/g)?.length, 1);
    assert.match(html, /<th scope="row">Huntress<\/th>\s*<td>3<\/td>/);
    assert.match(html, /<th scope="row">Veeam<\/th>\s*<td>0<\/td>/);
    assert.doesNotMatch(html, /9,997|<th scope="row">Direct \/ unknown<\/th>/);
    assert.match(html, /Build a customer’s equipment quote<\/th>\s*<td>5<\/td><td>3<\/td><td>2<\/td><td>1<\/td>/);
    assert.doesNotMatch(html, /9999|9,999|owner@example|<script/);
    const wide = await (await visit(path + "/?days=28", { auth: good })).text();
    assert.match(wide, /aria-current="page">28 days/);
    assert.match(wide, /<dt>Page views<\/dt><dd>88<\/dd>/);
    assert.match(wide, /AI assistant<\/th><td>6<\/td><td>6<\/td><td>0<\/td>/);
    assert.match(wide, /Most viewed pages[\s\S]*Cybersecurity<\/th><td>6<\/td><td>0<\/td>/);
    assert.equal(wide.match(/Contact links clicked/g)?.length, 1);
    for (const [label, clicks] of [["Contact page", 3], ["Phone", 2], ["Email", 1], ["Booking calendar", 4]]) {
      assert.ok(wide.includes(label + "</th><td>" + clicks + "</td>"));
    }
    assert.match(wide, /Social<\/th>\s*<td>0<\/td><td>4<\/td><td>0<\/td>/);
    assert.match(wide, /<th scope="row">Huntress<\/th>\s*<td>10<\/td>/);
    assert.doesNotMatch(wide, /8,888|7,777|9,999/);
    const partial = await visit(path, { auth: good, environment: { ...env, CONNECTED_FRONTIERS_METRICS: undefined } });
    assert.equal(partial.status, 200);
    const partialHtml = await partial.text();
    assert.match(partialHtml, /temporarily unavailable/);
    assert.equal(partialHtml.match(/<summary>See sources and inquiries<\/summary>/g)?.length, 1);
    assert.equal(fetches, 1, "reuses public Access signing keys");
  } finally {
    globalThis.fetch = originalFetch;
    raw.close();
    cf.close();
  }
});

test("the authenticated owner route reads GA4 without recording events or exposing credentials", async t => {
  const ga4Issuer = "https://ga4-owner-fixture.cloudflareaccess.com";
  const { publicKey, privateKey } = await generateKeyPair("RS256");
  const authorization = await new SignJWT({ email: "owner@example.invalid", type: "app" })
    .setProtectedHeader({ alg: "RS256", kid: "ga4-access-fixture" })
    .setIssuer(ga4Issuer).setAudience(audience).setIssuedAt().setSubject("ga4-owner").setExpirationTime("5m").sign(privateKey);
  const provider = "//iam.googleapis.com/projects/12345/locations/global/workloadIdentityPools/raw/providers/fixture";
  const stsUrl = "https://sts.googleapis.com/v1/token";
  const impersonationUrl = "https://iamcredentials.googleapis.com/v1/projects/-/serviceAccounts/raw-ga4-reader@raw-affiliate-portal.iam.gserviceaccount.com:generateAccessToken";
  const reportUrl = "https://analyticsdata.googleapis.com/v1beta/properties/567636124:";
  const env = {
    ANALYTICS_ACCESS_ISSUER: ga4Issuer, ANALYTICS_ACCESS_AUDIENCE: audience, ANALYTICS_OWNER_EMAIL: "owner@example.invalid",
    GA4_REPORTING_WIF_PROVIDER: provider,
  };
  const requests = [];
  let rejectHistory = false;
  let rejectExchange = false;
  const row = (label, ...values) => ({
    dimensionValues: label === null ? [] : [{ value: label }], metricValues: values.map(value => ({ value: String(value) })),
  });
  t.mock.method(globalThis, "fetch", async (input, options) => {
    const url = String(input);
    if (url === ga4Issuer + "/cdn-cgi/access/certs") return Response.json({
      keys: [{ ...await exportJWK(publicKey), kid: "ga4-access-fixture", alg: "RS256" }],
    });
    assert.equal(options.method, "POST");
    assert.equal(options.redirect, "manual");
    assert.ok(options.signal instanceof AbortSignal);
    if (url === stsUrl) {
      requests.push("federation");
      assert.equal(options.body.get("subject_token"), authorization);
      const expectedProvider = rejectExchange ? "/bad-exchange" : rejectHistory ? "/fallback" : "/fixture";
      assert.equal(options.body.get("audience"), provider.replace("/fixture", expectedProvider));
      assert.equal(options.body.get("grant_type"), "urn:ietf:params:oauth:grant-type:token-exchange");
      if (rejectExchange) return Response.json({ error: "private exchange detail" }, { status: 400 });
      return Response.json({ access_token: "federated-fixture-token" });
    }
    if (url === impersonationUrl) {
      requests.push("token");
      assert.equal(options.headers.Authorization, "Bearer federated-fixture-token");
      assert.deepEqual(JSON.parse(options.body), { scope: ["https://www.googleapis.com/auth/analytics.readonly"], lifetime: "600s" });
      return Response.json({ accessToken: "fixture-token-never-exposed", expireTime: new Date(Date.now() + 600_000).toISOString() });
    }
    assert.equal(options.headers.Authorization, "Bearer fixture-token-never-exposed");
    const body = JSON.parse(options.body);
    if (url === reportUrl + "runRealtimeReport") {
      requests.push("live");
      const stream = body.dimensionFilter.andGroup?.expressions?.[0] ?? body.dimensionFilter;
      assert.deepEqual(stream.filter.stringFilter, { matchType: "EXACT", value: "16491927591" });
      switch (body.dimensions?.[0]?.name) {
        case "unifiedScreenName": return Response.json({ rows: [row("<img src=x onerror=alert(1)>", 7)] });
        case "eventName": return Response.json({ rows: [row("generate_lead", 2), row("booking_click", 1), row("purchase", 9999)] });
        default: return Response.json({ rows: [row(null, 5, 8)] });
      }
    }
    if (url === reportUrl + "runReport") {
      requests.push("attribution");
      assert.equal(body.dimensions[0].name, "customEvent:service");
      return Response.json({ error: "fixture dimension not queryable" }, { status: 400 });
    }
    assert.equal(url, reportUrl + "batchRunReports");
    requests.push("history");
    assert.equal(body.requests.length, 5);
    for (const report of body.requests) {
      assert.deepEqual(report.dateRanges, [{ startDate: "27daysAgo", endDate: "today" }]);
      const stream = report.dimensionFilter.andGroup?.expressions?.[0] ?? report.dimensionFilter;
      assert.deepEqual(stream.filter.stringFilter, { matchType: "EXACT", value: "16491927591" });
    }
    assert.equal(body.requests[2].dimensions[0].name, "landingPage");
    assert.deepEqual(body.requests[3].dimensionFilter.andGroup.expressions[1].filter.stringFilter,
      { matchType: "EXACT", value: "generate_lead", caseSensitive: true });
    if (rejectHistory) return Response.json({ error: "upstream private detail" }, { status: 403 });
    return Response.json({ reports: [
      { rows: [row(null, 25)], metadata: { timeZone: "America/Denver", subjectToThresholding: true } },
      { rows: [row("Organic Search", 16)] },
      { rows: [row("/website-design", 10), row("/owner/analytics", 8888)] },
      { rows: [row("/website-design", 4), row("/contact?private=hidden", 7777)] },
      { rows: [row("generate_lead", 4), row("phone_click", 7)] },
    ] });
  });
  const request = (auth, method = "GET", configuredEnv = env) => worker.fetch(new Request(
    root + "/owner/analytics?days=28",
    { method, headers: auth ? { "Cf-Access-Jwt-Assertion": auth } : {} },
  ), configuredEnv, ctx);
  assert.equal((await request(null)).status, 404);
  assert.equal((await request(authorization, "HEAD")).status, 200);
  assert.equal((await request(authorization, "POST")).status, 405);
  assert.deepEqual(requests, []);

  const page = await request(authorization);
  assert.equal(page.status, 200);
  const html = await page.text();
  assert.match(html, /Google Analytics · RAW/);
  assert.match(html, /Live now · last 30 minutes/);
  assert.match(html, /<dt>Active users<\/dt><dd>5<\/dd>/);
  assert.match(html, /<dt>Sessions<\/dt><dd>25<\/dd>/);
  assert.match(html, /<dt>Form success events<\/dt><dd>4<\/dd>/);
  assert.match(html, /Organic Search/);
  assert.match(html, /Landing pages before forms/);
  assert.match(html, /The service and source breakdown is temporarily unavailable/);
  assert.match(html, /America\/Denver/);
  assert.match(html, /Google may withhold or group/);
  assert.match(html, /&lt;img src=x onerror=alert\(1\)&gt;/);
  assert.doesNotMatch(html, /<img src=x|<script|fixture-token|raw-ga4-reader|hidden|9999|8888|7777/);
  assert.ok(!html.includes(authorization));
  assert.match(page.headers.get("Cache-Control"), /private, no-store/);
  assert.equal(requests.length, 7);
  assert.equal((await request(authorization)).status, 200);
  assert.equal(requests.length, 7, "reuses settled reports on a repeat visit");

  rejectHistory = true;
  const differentProvider = { ...env, GA4_REPORTING_WIF_PROVIDER: provider.replace("/fixture", "/fallback") };
  const partial = await request(authorization, "GET", differentProvider);
  assert.equal(partial.status, 200);
  const partialHtml = await partial.text();
  assert.match(partialHtml, /<dt>Active users<\/dt><dd>5<\/dd>/);
  assert.match(partialHtml, /Historical reporting is temporarily unavailable/);
  assert.match(partialHtml, /Check that the reporting account has Viewer access to the RAW property/);
  assert.doesNotMatch(partialHtml, /upstream private detail/);

  rejectExchange = true;
  const failingProvider = { ...env, GA4_REPORTING_WIF_PROVIDER: provider.replace("/fixture", "/bad-exchange") };
  const attempts = requests.length;
  const denied = await request(authorization, "GET", failingProvider);
  assert.equal(denied.status, 503);
  const deniedHtml = await denied.text();
  assert.match(deniedHtml, /Google’s token exchange rejected the owner session\. \(HTTP 400\)/);
  assert.doesNotMatch(deniedHtml, /private exchange detail/);
  assert.equal(requests.length, attempts + 1, "does not impersonate or request reports after a failed exchange");
});
