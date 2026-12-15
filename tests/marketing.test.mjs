import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import ts from "typescript";
import { createRequire } from "node:module";
import { DatabaseSync } from "node:sqlite";

const require = createRequire(import.meta.url);
function loadTs(file, context, dependencies = {}) {
  const source = ts.transpileModule(readFileSync(new URL(`../${file}`, import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const compiledModule = { exports: {} };
  vm.runInNewContext(`(function(require,module,exports){${source}\n})`, context)(name => dependencies[name] ?? require(name), compiledModule, compiledModule.exports);
  return compiledModule.exports;
}
const globals = { URL, URLSearchParams, Request, Response, TextDecoder, FormData, console, process: { env: {} } };
const discovery = loadTs("lib/discovery.ts", globals);
const launch = loadTs("lib/launch-offer.ts", globals);
const catalog = loadTs("lib/service-catalog.ts", globals, { "./launch-offer": launch });
const definitions = loadTs("lib/marketing-events.ts", globals, { "./discovery": discovery, "./service-catalog": catalog });
const demos = loadTs("lib/vendor-demos.ts", globals);
const { collectMarketingEvent } = loadTs("lib/marketing-collector.ts", globals, {
  "./marketing-events": definitions, "./vendor-demos": demos,
});
const payload = { event: "booking_click", page: "/gis-and-field-operations", landing: "/gis-and-field-operations", channel: "google", campaign: "none", test: true };
const request = (data = payload, extra = {}) => new Request("https://randallautomationworks.com/api/marketing-events", {
  method: "POST", headers: { Origin: "https://randallautomationworks.com", "Content-Type": "application/json", ...extra }, body: JSON.stringify(data),
});

test("measurement writes aggregate counters, isolates tests and rejects private data", async () => {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec(readFileSync(new URL("../db/marketing-metrics.sql", import.meta.url), "utf8"));
  const db = { prepare: sql => ({ bind: (...values) => ({ run: async () => sqlite.prepare(sql).run(...values) }) }) };
  assert.equal((await collectMarketingEvent(request(), db)).status, 204);
  assert.equal((await collectMarketingEvent(request(), db)).status, 204);
  assert.equal((await collectMarketingEvent(request({ ...payload, test: false }), db)).status, 204);
  const rows = sqlite.prepare("SELECT environment,count FROM marketing_report ORDER BY environment").all();
  assert.equal(rows[0].environment, "production"); assert.equal(rows[0].count, 1);
  assert.equal(rows[1].environment, "test"); assert.equal(rows[1].count, 2);
  for (const data of [
    { ...payload, email: "private@example.invalid" }, { ...payload, page: "/contact?email=private" },
    { ...payload, landing: "/admin/dmph/login.html" }, { ...payload, channel: "private-referrer" },
    { ...payload, event: "inquiry_success" }, { ...payload, campaign: "unapproved text" },
    { ...payload, service: "form answer" }, { ...payload, device: "fingerprint" },
    { ...payload, service: null }, { ...payload, device: null },
  ]) assert.equal((await collectMarketingEvent(request(data), db)).status, 400);
  assert.equal(sqlite.prepare("SELECT SUM(count) total FROM marketing_report").get().total, 3);
  assert.equal((await collectMarketingEvent(request(payload, { Origin: "https://other.invalid" }), db)).status, 403);
  assert.equal((await collectMarketingEvent(request(payload, { "Sec-Fetch-Site": "cross-site" }), db)).status, 403);
  assert.equal((await collectMarketingEvent(request(payload, { "Sec-GPC": "1" }), db)).status, 204);
  assert.equal(sqlite.prepare("SELECT SUM(count) total FROM marketing_report").get().total, 3);
  assert.equal((await collectMarketingEvent(request({ ...payload, message: "x".repeat(2000) }), db)).status, 413);
  assert.equal((await collectMarketingEvent(request())).status, 503);
  assert.equal((await collectMarketingEvent(request(), { prepare() { throw new Error("offline"); } })).status, 503);
  sqlite.prepare("INSERT INTO marketing_daily VALUES(date('now'),?,?,?,?,?,?,?)")
    .run("booking_click", payload.page, payload.landing, payload.channel, "none", "production", 5);
  const modern = { ...payload, test: false, device: "mobile", service: "/gis-and-field-operations" };
  await Promise.all(Array.from({ length: 15 }, () => collectMarketingEvent(request(modern), db)));
  const report = sqlite.prepare("SELECT SUM(count) total FROM marketing_report WHERE environment='production'").get();
  assert.equal(report.total, 21);
  assert.equal(sqlite.prepare("SELECT count FROM marketing_report WHERE device='mobile' AND service=?").get(modern.service).count, 15);
  sqlite.close();
});

test("demo play counters only accept known demos and keep test starts separate", async () => {
  const sqlite = new DatabaseSync(":memory:");
  sqlite.exec(readFileSync(new URL("../db/marketing-metrics.sql", import.meta.url), "utf8"));
  const db = { prepare: sql => ({ bind: (...values) => ({ run: async () => sqlite.prepare(sql).run(...values) }) }) };
  try {
    const demo = { event: "demo_play", page: "/demos", landing: "/demos", channel: "direct", campaign: "none", test: false, service: "huntress" };
    const submit = (data, headers) => collectMarketingEvent(request(data, headers), db);
    assert.equal((await submit(demo)).status, 204);
    assert.equal((await submit(demo)).status, 204);
    assert.equal((await submit({ ...demo, service: "level", test: true })).status, 204);
    for (const field of [
      { page: "/contact" }, { landing: "/contact" }, { service: "none" }, { service: undefined },
      { service: "private@example.invalid" }, { service: "/website-design" },
      { campaign: "website-design" }, { device: "desktop" }, { channel: "google" },
      { email: "private@example.invalid" }, { event: "page_view" },
    ]) assert.equal((await submit({ ...demo, ...field })).status, 400);
    assert.equal((await submit(demo, { "Sec-GPC": "1" })).status, 204);
    assert.equal((await submit(demo, { DNT: "1" })).status, 204);
    const rows = sqlite.prepare("SELECT event,service,environment,count FROM marketing_report ORDER BY environment").all();
    assert.deepEqual(rows.map(row => ({ ...row })), [
      { event: "demo_play", service: "huntress", environment: "production", count: 2 },
      { event: "demo_play", service: "level", environment: "test", count: 1 },
    ]);
  } finally {
    sqlite.close();
  }
});

function formHarness(providerOk, { googleEnabled = true } = {}) {
  const stored = new Map(), calls = [], statuses = [];
  const preferences = new Map(), scripts = [];
  let reloads = 0;
  const context = {
    ...globals,
    process: { env: { NEXT_PUBLIC_RAW_GOOGLE_ANALYTICS_ENABLED: googleEnabled ? "true" : "false" } },
    window: { dispatchEvent() {}, location: { origin: "https://randallautomationworks.com", hostname: "randallautomationworks.com", pathname: "/contact", search: "?service=gis&from=gis-field&email=never-measure", reload() { reloads++; } } },
    document: { referrer: "https://www.google.com/search?q=never-measure", cookie: "_ga=123", createElement: tag => ({ tag }), head: { appendChild: script => scripts.push(script) } }, navigator: {}, Event,
    localStorage: { getItem: key => preferences.get(key), setItem: (key, value) => preferences.set(key, value) },
    sessionStorage: { getItem: key => stored.get(key), setItem: (key, value) => stored.set(key, value) },
    fetch: async (url, options) => { calls.push({ url, options }); return { ok: url === "/api/contact" ? providerOk : true, json: async () => ({ ok: providerOk }) }; },
    FormData: class extends FormData { constructor(form) { super(); for (const [key, value] of Object.entries(form.fields)) this.set(key, value); } },
  };
  const analyticsPreference = loadTs("lib/analytics-preference.ts", context);
  const client = loadTs("lib/marketing-client.ts", context, {
    "./marketing-events": definitions, "./analytics-preference": analyticsPreference, "./vendor-demos": demos,
  });
  const discovery = loadTs("lib/discovery.ts", context);
  const quotePricing = loadTs("lib/quote-pricing.ts", context, { "./launch-offer": launch, "./service-catalog": catalog });
  const contactServices = loadTs("lib/contact-services.ts", context, {
    "./discovery": discovery, "./launch-offer": launch, "./quote-pricing": quotePricing, "./service-catalog": catalog,
  });
  const google = loadTs("lib/google-analytics.ts", context, {
    "./discovery": discovery, "./marketing-client": client, "./marketing-events": definitions, "./contact-services": contactServices,
    "./analytics-preference": analyticsPreference,
  });
  const component = loadTs("components/contact-form.tsx", context, {
    react: { useState: value => [value, next => statuses.push(next)], useRef: value => ({ current: value }), useEffect() {}, useSyncExternalStore: (_subscribe, read) => read() },
    "../lib/marketing-client": client, "../lib/marketing-events": definitions, "../lib/contact-services": contactServices, "../lib/google-analytics": google, "../lib/service-catalog": catalog,
    "../lib/launch-offer": launch, "../lib/quote-pricing": quotePricing, "./recurring-price": { RecurringPrice() { return null; } },
    "../lib/plan-builder": loadTs("lib/plan-builder.ts", context, { "./contact-services": contactServices, "./launch-offer": launch, "./quote-pricing": quotePricing, "./service-catalog": catalog }),
    "./plan-summary": {}, "./plan-builder": {},
    "./affiliate-portal-sign-in": { useAffiliatePortalEnabled: () => false },
  });
  const form = { fields: { name: "Test only", email: "test@example.invalid", message: "Private message", consent: "on", service: "gis" }, reportValidity: () => true, resets: 0, reset() { this.resets++; } };
  return { context, client, google, scripts, reloads: () => reloads, form, calls, statuses, submit: component.ContactForm().props.children.find(child => child?.type === "form").props.onSubmit };
}

function googleEvents(harness) {
  return Array.from(harness.context.window.dataLayer ?? []).filter(entry => entry.event === "raw_analytics");
}

test("browser demo measurement uses the current opt-in and QA isolation", () => {
  const h = formHarness(true);
  h.context.window.location.pathname = "/demos";
  assert.equal(h.client.recordDemoPlay("huntress"), false);
  h.google.chooseGoogleAnalytics("allowed");
  assert.equal(h.client.demoPlayAllowed(), true);
  assert.equal(h.client.recordDemoPlay("private@example.invalid"), false);
  h.context.navigator.globalPrivacyControl = true;
  assert.equal(h.client.recordDemoPlay("veeam"), false);
  h.context.navigator.globalPrivacyControl = false;
  h.context.navigator.doNotTrack = "1";
  assert.equal(h.client.recordDemoPlay("veeam"), false);
  h.context.navigator.doNotTrack = "0";
  h.context.window.location.hostname = "preview.workers.dev";
  assert.equal(h.client.recordDemoPlay("veeam"), false);
  h.context.window.location.hostname = "randallautomationworks.com";
  h.context.window.location.pathname = "/contact";
  assert.equal(h.client.recordDemoPlay("veeam"), false);
  h.context.window.location.pathname = "/demos";
  h.context.window.location.search = "?measurement_test=1&email=never-measure";
  assert.equal(h.client.recordDemoPlay("fortinet"), true);
  h.context.window.location.search = "";
  assert.equal(h.client.recordDemoPlay("veeam"), true);
  h.google.chooseGoogleAnalytics("declined");
  assert.equal(h.client.recordDemoPlay("level"), false);
  assert.deepEqual(h.calls.map(call => JSON.parse(call.options.body)), ["fortinet", "veeam"].map(service => ({
    event: "demo_play", page: "/demos", landing: "/demos", channel: "direct", campaign: "none", test: true, service,
  })));
  assert.ok(h.calls.every(call => call.options.credentials === "omit" && call.options.referrerPolicy === "no-referrer"));
});

test("inquiries count only after provider success and measurement never receives form values", async () => {
  const failed = formHarness(false);
  failed.google.chooseGoogleAnalytics("allowed");
  failed.google.updateGoogleAnalytics();
  await failed.submit({ preventDefault() {}, currentTarget: failed.form });
  assert.equal(failed.statuses.at(-1), "error"); assert.equal(failed.form.resets, 0);
  assert.equal(failed.calls.filter(c => c.url === "/api/marketing-events").length, 0);
  assert.deepEqual(googleEvents(failed).map(event => event.raw_event_name), ["page_view"]);

  const success = formHarness(true);
  success.google.chooseGoogleAnalytics("allowed");
  success.google.updateGoogleAnalytics();
  await success.submit({ preventDefault() {}, currentTarget: success.form });
  assert.equal(success.statuses.at(-1), "success"); assert.equal(success.form.resets, 1);
  const inquiry = success.calls.find(c => c.url === "/api/contact");
  assert.equal(JSON.parse(inquiry.options.body).website_source, "google");
  assert.equal(JSON.parse(inquiry.options.body).website_service_link, "gis-field");
  const event = success.calls.find(c => c.url === "/api/marketing-events");
  assert.equal(JSON.parse(event.options.body).event, "inquiry_success");
  assert.equal(JSON.parse(event.options.body).service, "/gis-and-field-operations");
  assert.doesNotMatch(event.options.body, /example.invalid|Private message|never-measure|Test only/);
  assert.deepEqual(googleEvents(success).map(event => event.raw_event_name), ["page_view", "generate_lead"]);
  assert.equal(googleEvents(success).at(-1).raw_service, "gis");
  assert.doesNotMatch(JSON.stringify(googleEvents(success)), /example.invalid|Private message|never-measure|Test only/);
});

test("retry resubmits the same inquiry selections and records a single success", async () => {
  const h = formHarness(true);
  Object.assign(h.form.fields, {
    service: "it", engagement: "ongoing", offer: "business-care", quantity: "5",
    custom: "yes", location: "Outside Colorado", delivery: "remote", term: "6",
  });
  let providerAvailable = false;
  h.context.fetch = async (url, options) => {
    h.calls.push({ url, options });
    if (url !== "/api/contact" || providerAvailable) return Response.json({ ok: true });
    return Response.json({ error: "The message service is unavailable." }, { status: 502 });
  };
  const submit = () => h.submit({ preventDefault() {}, currentTarget: h.form });
  await submit();
  assert.equal(h.statuses.at(-1), "error");
  assert.equal(h.form.resets, 0);
  assert.equal(h.calls.length, 1);

  providerAvailable = true;
  await submit();
  assert.equal(h.statuses.at(-1), "success");
  assert.equal(h.form.resets, 1);
  const contacts = h.calls.filter(call => call.url === "/api/contact").map(call => JSON.parse(call.options.body));
  assert.equal(contacts.length, 2);
  for (const field of Object.keys(h.form.fields)) {
    assert.equal(contacts[0][field], h.form.fields[field]);
    assert.equal(contacts[1][field], h.form.fields[field]);
  }
  assert.equal(h.calls.filter(call => call.url === "/api/marketing-events").length, 1);
});

test("a discarded honeypot response completes without recording a lead", async () => {
  const h = formHarness(true);
  h.google.chooseGoogleAnalytics("allowed");
  h.google.updateGoogleAnalytics();
  h.context.fetch = async (url, options) => {
    h.calls.push({ url, options });
    return new Response(null, { status: 204 });
  };
  await h.submit({ preventDefault() {}, currentTarget: h.form });
  assert.equal(h.statuses.at(-1), "complete");
  assert.deepEqual(h.calls.map(call => call.url), ["/api/contact"]);
  assert.deepEqual(googleEvents(h).map(event => event.raw_event_name), ["page_view"]);
});

test("unavailable session storage disables counts and leaves inquiry delivery working", async () => {
  const h = formHarness(true);
  h.context.window.location.search = "?measurement_test=1";
  h.context.sessionStorage.setItem = () => { throw new Error("blocked"); };
  h.client.recordMarketingEvent("page_view");
  h.context.window.location.search = "";
  await h.submit({ preventDefault() {}, currentTarget: h.form });
  assert.equal(h.statuses.at(-1), "success");
  assert.deepEqual(h.calls.map(call => call.url === "/api/contact"), [true]);
});

test("Google tag is opt-in, uses one container and sends one clean page view per public path", () => {
  const h = formHarness(true);
  h.google.updateGoogleAnalytics();
  assert.equal(h.scripts.length, 0);
  h.google.chooseGoogleAnalytics("allowed");
  h.google.updateGoogleAnalytics();
  h.google.updateGoogleAnalytics();
  assert.equal(h.scripts.length, 1);
  assert.equal(h.scripts[0].src, "https://www.googletagmanager.com/gtm.js?id=GTM-KGVBPGTB");
  assert.equal(h.scripts[0].referrerPolicy, "no-referrer");
  assert.equal(h.context.window["ga-disable-G-RM5TK39Z4D"], true);
  assert.notEqual(h.context.window["ga-disable-G-SDD366LEYM"], true);
  const [permission] = h.context.window.dataLayer;
  assert.equal(permission.raw_analytics_allowed, true);
  assert.equal(googleEvents(h)[0].raw_page_location, "https://randallautomationworks.com/contact");
  assert.equal(googleEvents(h)[0].raw_page_referrer, "https://www.google.com/");
  h.context.window.location.pathname = "/it-services";
  h.google.updateGoogleAnalytics();
  for (const event of ["booking_click", "phone_click", "email_click", "connected_frontiers_click"]) h.google.recordGoogleEvent(event);
  assert.deepEqual(googleEvents(h).map(event => event.raw_event_name), ["page_view", "page_view", "service_page_view", "booking_click", "phone_click", "email_click", "connected_frontiers_click"]);
  assert.equal(googleEvents(h)[2].raw_service, "it");
  assert.equal(googleEvents(h)[2].raw_traffic_channel, "google");
  assert.doesNotMatch(JSON.stringify(googleEvents(h)), /never-measure|\?service=|mailto:|tel:/);
  h.google.chooseGoogleAnalytics("declined");
  h.google.recordGoogleEvent("phone_click");
  assert.equal(h.context.window["ga-disable-G-SDD366LEYM"], true);
  assert.equal(googleEvents(h).length, 7);
  h.google.chooseGoogleAnalytics("allowed");
  h.google.updateGoogleAnalytics();
  assert.equal(h.reloads(), 1);
});

test("Google tag stays off for blocked releases, privacy preferences, private paths, previews and test sessions", () => {
  for (const configure of [
    h => { h.context.navigator.globalPrivacyControl = true; },
    h => { h.context.navigator.doNotTrack = "1"; },
    h => { h.context.window.location.hostname = "preview.workers.dev"; },
    h => { h.context.window.location.pathname = "/demo-portal"; },
    h => { h.context.window.location.pathname = "/admin/dmph/login.html"; },
    h => { h.context.window.location.search = "?measurement_test=1"; h.client.recordMarketingEvent("page_view"); h.context.window.location.search = ""; },
  ]) {
    const h = formHarness(true);
    h.google.chooseGoogleAnalytics("allowed");
    configure(h);
    h.google.updateGoogleAnalytics();
    assert.equal(h.scripts.length, 0);
    assert.equal(googleEvents(h).length, 0);
  }
  const off = formHarness(true, { googleEnabled: false });
  off.google.chooseGoogleAnalytics("allowed");
  off.google.updateGoogleAnalytics();
  assert.equal(off.scripts.length, 0);
});

test("Google measurement requires a fresh document across the review boundary", () => {
  const h = formHarness(true);
  const { location } = h.context.window;
  location.pathname = "/demo-portal";
  h.google.chooseGoogleAnalytics("allowed");
  h.google.updateGoogleAnalytics();
  assert.equal(h.google.crossesGoogleAnalyticsBoundary(new URL(`${location.origin}/contact`)), true);
  assert.equal(h.google.crossesGoogleAnalyticsBoundary(new URL(`${location.origin}/client-portal`)), false);
  location.pathname = "/contact";
  h.google.updateGoogleAnalytics();
  assert.equal(h.scripts.length, 0);
  assert.equal(h.reloads(), 1);

  const publicPage = formHarness(true);
  publicPage.google.chooseGoogleAnalytics("allowed");
  publicPage.google.updateGoogleAnalytics();
  assert.equal(publicPage.google.crossesGoogleAnalyticsBoundary(new URL(`${location.origin}/demo-portal`)), true);
  publicPage.context.window.location.pathname = "/demo-portal";
  publicPage.google.updateGoogleAnalytics();
  assert.equal(publicPage.context.window["ga-disable-G-SDD366LEYM"], true);
  assert.equal(publicPage.reloads(), 1);
});

test("assistant visits keep a broad source through the inquiry and never copy conversation details", async () => {
  for (const [referrer, search, channel, origin] of [
    ["https://chatgpt.com/c/never-measure?q=private", "", "ai_assistant", "https://chatgpt.com/"],
    ["https://www.perplexity.ai/search/never-measure", "", "ai_assistant", "https://www.perplexity.ai/"],
    ["https://gemini.google.com/app/never-measure", "", "ai_assistant", "https://gemini.google.com/"],
    ["https://chatgpt.com.example.invalid/never-measure", "", "referral", ""],
    ["", "?utm_source=chatgpt.com&utm_content=never-measure", "ai_assistant", ""],
    ["", "?utm_source=chatgpt.com.evil", "direct", ""],
    ["https://www.google.com/", "?utm_source=chatgpt.com", "google", "https://www.google.com/"],
  ]) {
    const h = formHarness(true);
    const location = h.context.window.location;
    h.context.document.referrer = referrer;
    location.pathname = "/small-businesses";
    location.search = search;
    h.client.recordMarketingEvent("page_view");
    assert.equal(JSON.parse(h.calls[0].options.body).channel, channel);
    assert.equal(h.scripts.length, 0);
    h.google.chooseGoogleAnalytics("allowed");
    h.google.updateGoogleAnalytics();
    assert.equal(googleEvents(h)[0].raw_page_referrer, origin);
    assert.equal(googleEvents(h)[0].raw_traffic_channel, channel);
    location.pathname = "/contact";
    location.search = "";
    h.context.document.referrer = "https://randallautomationworks.com/small-businesses";
    await h.submit({ preventDefault() {}, currentTarget: h.form });
    const form = JSON.parse(h.calls.find(call => call.url === "/api/contact").options.body);
    assert.equal(form.website_source, channel);
    assert.equal(form.website_landing_page, "/small-businesses");
    assert.doesNotMatch(JSON.stringify([h.calls, googleEvents(h)]), /never-measure|chatgpt\.com\.evil/);
  }
});

test("Google campaign attribution accepts the Business Profile campaign and discards arbitrary tags", () => {
  for (const campaign of ["business-profile", "never-measure"]) {
    const h = formHarness(true);
    h.context.document.referrer = "";
    h.context.window.location.search = `?utm_source=google&utm_medium=organic&utm_campaign=${campaign}&utm_content=never-measure`;
    h.google.chooseGoogleAnalytics("allowed");
    h.google.updateGoogleAnalytics();
    const payload = h.context.window.dataLayer;
    assert.doesNotMatch(JSON.stringify(payload), /never-measure|utm_/);
    assert.equal(payload.find(item => item[1] === "campaign_name")?.[2], campaign === "business-profile" ? campaign : undefined);
    assert.equal(googleEvents(h)[0].raw_traffic_channel, campaign === "business-profile" ? "google" : "direct");
  }
});

test("approved campaign survives navigation and a form uses the submitted service only", async () => {
  const h = formHarness(true);
  const { location } = h.context.window;
  location.pathname = "/website-design";
  location.search = "";
  h.client.recordMarketingEvent("page_view");
  location.pathname = "/it-services";
  location.search = "?utm_source=partner&utm_medium=referral&utm_campaign=raw-partner-referral&utm_content=never-measure";
  h.client.recordMarketingEvent("page_view");
  location.pathname = "/contact";
  location.search = "?service=it&from=website-design";
  h.form.fields.service = "";
  h.google.chooseGoogleAnalytics("allowed");
  h.google.updateGoogleAnalytics();
  await h.submit({ preventDefault() {}, currentTarget: h.form });
  const sent = JSON.parse(h.calls.find(call => call.url === "/api/contact").options.body);
  assert.equal(sent.website_landing_page, "/it-services");
  assert.equal(sent.website_service_link, "website-design");
  assert.equal(sent.website_campaign, "raw-partner-referral");
  const aggregate = JSON.parse(h.calls.at(-1).options.body);
  assert.equal(aggregate.campaign, "raw-partner-referral");
  assert.equal(aggregate.service, "none");
  assert.equal(googleEvents(h).at(-1).raw_service, "none");
  assert.doesNotMatch(JSON.stringify(h.context.window.dataLayer), /never-measure|Private message|example.invalid/);
});

test("privacy preferences, blocked storage and failed analytics do not break the inquiry", async () => {
  const h = formHarness(true);
  h.context.navigator.globalPrivacyControl = true;
  await h.submit({ preventDefault() {}, currentTarget: h.form });
  assert.equal(h.calls.length, 1); assert.equal(h.statuses.at(-1), "success");
  h.context.navigator.globalPrivacyControl = false;
  h.context.sessionStorage.getItem = () => { throw new Error("blocked"); };
  h.context.sessionStorage.setItem = () => { throw new Error("blocked"); };
  h.context.fetch = async url => { if (url === "/api/contact") return { ok: true, json: async () => ({ ok: true }) }; throw new Error("measurement offline"); };
  await h.submit({ preventDefault() {}, currentTarget: h.form });
  assert.equal(h.statuses.at(-1), "success");
});

test("rapid duplicate submits deliver one inquiry", async () => {
  const h = formHarness(true);
  let finish;
  h.context.fetch = () => new Promise(resolve => { finish = resolve; });
  const first = h.submit({ preventDefault() {}, currentTarget: h.form });
  await h.submit({ preventDefault() {}, currentTarget: h.form });
  finish({ ok: false, json: async () => ({ ok: false }) }); await first;
  assert.equal(h.statuses.filter(s => s === "submitting").length, 1);
});

test("a deliberate test session stays isolated after internal navigation", () => {
  const h = formHarness(true);
  h.context.window.location.search = "?measurement_test=1";
  h.client.recordMarketingEvent("page_view");
  h.context.window.location.pathname = "/";
  h.context.window.location.search = "";
  h.client.recordMarketingEvent("booking_click");
  assert.ok(h.calls.every(call => JSON.parse(call.options.body).test === true));
  h.context.window.location.search = "?measurement_test=0";
  h.client.recordMarketingEvent("page_view");
  assert.equal(JSON.parse(h.calls.at(-1).options.body).test, false);
});

test("public measurement paths stay aligned with the canonical sitemap", async () => {
  const { default: worker } = await import("../dist/server/index.js");
  const ctx = { waitUntil() {}, passThroughOnException() {} };
  const response = await worker.fetch(new Request("http://localhost/sitemap.xml"), { ASSETS: { fetch: async () => new Response(null, { status: 404 }) } }, ctx);
  const paths = [...(await response.text()).matchAll(/<loc>(.*?)<\/loc>/g)].map(m => new URL(m[1]).pathname);
  assert.equal(JSON.stringify([...paths].sort()), JSON.stringify([...definitions.marketingPaths].sort()));
});
