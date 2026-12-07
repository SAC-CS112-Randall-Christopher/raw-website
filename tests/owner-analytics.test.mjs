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
    add.run(dateAgo(27), "booking_click", "/", "/", "social", "none", "production", "desktop", "none", 4);
    add.run(dateAgo(28), "page_view", "/", "/", "social", "none", "production", "desktop", "none", 8888);
    add.run(dateAgo(1), "inquiry_success", "/contact", "/website-design", "social", "none", "test", "mobile", "none", 9999);
    add.run(dateAgo(-1), "booking_click", "/", "/", "direct", "none", "production", "desktop", "none", 7777);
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
    assert.match(html, /Build a customer’s equipment quote<\/th>\s*<td>5<\/td><td>3<\/td><td>2<\/td><td>1<\/td>/);
    assert.doesNotMatch(html, /9999|9,999|owner@example|<script/);
    const wide = await (await visit(path + "/?days=28", { auth: good })).text();
    assert.match(wide, /aria-current="page">28 days/);
    assert.match(wide, /<dt>Page views<\/dt><dd>82<\/dd>/);
    assert.match(wide, /Social<\/th>\s*<td>0<\/td><td>4<\/td><td>0<\/td>/);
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
