import assert from "node:assert/strict";
import test from "node:test";
import worker from "../dist/server/index.js";

const origin = "https://randallautomationworks.com";
const pagePath = "/affiliate-program";
const applicationPath = "/api/affiliate-applications";
const env = { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } };
const ctx = { waitUntil() {}, passThroughOnException() {} };
const applicant = {
  name: "Synthetic applicant",
  email: "applicant@example.invalid",
  organization: "Synthetic business",
  message: "Test warm introductions",
  terms_version: "1.0",
  consent: "on",
};

function render(path) {
  return worker.fetch(new Request(origin + path, { headers: { Accept: "text/html" } }), env, ctx);
}

function apply(fields, {
  host = origin,
  requestOrigin = host,
  fetchSite = "same-origin",
  type = "application/json",
  body = JSON.stringify(fields),
  bindings = env,
} = {}) {
  return worker.fetch(new Request(host + applicationPath, {
    method: "POST",
    headers: { Origin: requestOrigin, "Sec-Fetch-Site": fetchSite, "Content-Type": type },
    body,
  }), bindings, ctx);
}

test("publishes matching affiliate terms and an application reachable from the RAW footer", async () => {
  const responses = await Promise.all([pagePath, "/", "/sitemap.xml", "/privacy"].map(render));
  for (const response of responses) assert.equal(response.status, 200);
  const [page, home, sitemap, privacy] = await Promise.all(responses.map(response => response.text()));
  const main = page.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1];
  assert.ok(main);
  assert.match(main, /<h1>Affiliate Program<\/h1>/);
  const terms = main.replaceAll("<!-- -->", "");
  assert.match(page, /href="https:\/\/randallautomationworks\.com\/affiliate-program"/);
  const rows = [...main.matchAll(/<th scope="row">([^<]+)<\/th><td>([^<]+)<\/td><td>([^<]+)<\/td>/g)]
    .map(([, plan, total, installment]) => [plan, total, installment]);
  assert.deepEqual(rows, [["IT Essentials", "$100", "$25"], ["Business Care", "$150", "$37.50"], ["Business Plus", "$200", "$50"]]);
  for (const phrase of [
    "Six or twelve months prepaid", "first four monthly service payments", "Future unearned installments stop",
    "Renewals carry no automatic commission", "first eligible introduction", "active RAW prospects",
    "payout arrangements in writing", "Disclose your commission", "Version 1.0, December 7, 2026",
  ]) assert.ok(terms.includes(phrase), phrase);

  assert.match(main, /<a\b[^>]*href="\/portal"[^>]*>Apply to join<\/a>/);
  const application = main.match(/<section\b[^>]*id="apply"[^>]*>([\s\S]*?)<\/section>/)?.[1];
  assert.ok(application, "Existing directory signup links should still land on the application section");
  assert.match(application, /Sign in with Google to apply/);
  assert.match(application, /If Google sign-in is unavailable, <a href="mailto:chris@randallautomationworks\.com">email Chris<\/a>/);
  assert.match(application, /<a\b[^>]*href="\/portal"[^>]*>Apply to join<\/a>/);
  assert.doesNotMatch(main, /action="\/api\/affiliate-applications"/);
  assert.match(home, /href="\/affiliate-program">Affiliate Program<\/a>/);
  assert.match(sitemap, /https:\/\/randallautomationworks\.com\/affiliate-program<\/loc>/);
  assert.match(privacy, /RAW uses affiliate application details to review your application and contact you about participation/);
});

test("public applications enter the Google portal and stale forms cannot send a second application", async t => {
  let providerCalls = 0;
  t.mock.method(globalThis, "fetch", async () => {
    providerCalls++;
    return Response.json({ ok: true });
  });
  const bindings = {
    ...env,
    RAW_AFFILIATE_PORTAL: {},
    RAW_PORTAL_ORIGIN: origin,
    RAW_PORTAL_GOOGLE_CLIENT_ID: "test-client",
    RAW_PORTAL_GOOGLE_CLIENT_SECRET: "test-secret",
    RAW_PORTAL_OWNER_SUBJECT: "test-owner",
    RAW_PORTAL_PUBLIC: "true",
    ANALYTICS_OWNER_EMAIL: "owner@example.invalid",
  };
  const portal = await worker.fetch(new Request(origin + "/portal"), bindings, ctx);
  assert.equal(portal.status, 200);
  const signIn = await portal.text();
  assert.match(signIn, /Sign in with Google to apply/);
  assert.match(signIn, /<button type="submit">Sign in with Google<\/button>/);

  const stale = await apply(applicant, { bindings });
  assert.equal(stale.status, 409);
  assert.equal(stale.headers.get("Cache-Control"), "no-store");
  assert.match((await stale.json()).error, /Google sign-in/);
  assert.equal(providerCalls, 0);
});

test("delivers an accepted application through the existing provider with a dedicated subject and bounded fields", async t => {
  const captured = [];
  t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.equal(url, "https://formspree.io/f/mpqvpoza");
    assert.equal(init.redirect, "manual");
    assert.equal(init.method, "POST");
    assert.equal(init.headers.Origin, origin);
    assert.equal(init.headers.Referer, origin + pagePath);
    captured.push(JSON.parse(init.body));
    return Response.json({ ok: true });
  });
  const response = await apply({
    ...applicant,
    name: " Synthetic applicant ",
    _subject: "Different subject",
    _next: "https://example.invalid",
    tax_id: "Do not forward",
    website_landing_page: "/contact",
  });
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  assert.deepEqual(await response.json(), { ok: true });
  assert.deepEqual(captured, [{
    _subject: "New RAW Affiliate Program application",
    inquiry_type: "Affiliate Program application",
    name: applicant.name,
    email: applicant.email,
    organization: applicant.organization,
    message: applicant.message,
    affiliate_terms_version: "1.0",
    consent: "Accepted the Affiliate Program terms and agreed to application review",
  }]);

  const minimal = await apply({ ...applicant, organization: undefined, message: undefined });
  assert.equal(minimal.status, 200);
  assert.equal("organization" in captured[1], false);
  assert.equal("message" in captured[1], false);
});

test("skips delivery for invalid, stale, unsolicited, and preview applications and reports provider failures", async t => {
  let calls = 0;
  let providerStatus = 429;
  t.mock.method(globalThis, "fetch", async () => {
    calls++;
    if (providerStatus === 307) return Response.redirect("https://example.invalid/other-inbox", 307);
    return Response.json({ ok: false }, { status: providerStatus });
  });

  const get = await render(applicationPath);
  assert.equal(get.status, 405);
  assert.equal(get.headers.get("Allow"), "POST");
  assert.equal((await apply(applicant, { requestOrigin: "https://example.invalid" })).status, 403);
  assert.equal((await apply(applicant, { fetchSite: "cross-site" })).status, 403);
  assert.equal((await apply(applicant, { type: "text/plain" })).status, 415);
  assert.equal((await apply(applicant, { body: "{" })).status, 400);
  for (const patch of [
    { name: "" }, { name: "a".repeat(101) }, { email: "bad" }, { email: 42 },
    { organization: "a".repeat(151) }, { message: "a".repeat(1001) }, { message: "a".repeat(20_000) },
    { consent: undefined }, { terms_version: "0.9" },
  ]) assert.equal((await apply({ ...applicant, ...patch })).status, 400, Object.keys(patch)[0]);
  const discarded = await apply({ ...applicant, _gotcha: "bot" });
  assert.equal(discarded.status, 204);
  assert.equal(await discarded.text(), "");
  assert.equal((await apply(applicant, { host: "https://example.workers.dev" })).status, 503);
  assert.equal(calls, 0);

  const limited = await apply(applicant);
  assert.equal(limited.status, 429);
  assert.match((await limited.json()).error, /Wait a moment and try again/);
  providerStatus = 307;
  assert.equal((await apply(applicant)).status, 502);
  providerStatus = 200;
  assert.equal((await apply(applicant)).status, 502);
  assert.equal(calls, 3);
});
