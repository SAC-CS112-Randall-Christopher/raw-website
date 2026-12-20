import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import ts from "typescript";
// Set the default transport before the SSR runtime captures fetch. Every permitted delivery in this file uses a scoped mock.
globalThis.fetch = async () => { throw new Error("External transport is disabled in pricing tests"); };
const worker = (await import("../dist/server/index.js")).default;

function assertWebProtection(html) {
  for (const feature of ["at no extra charge", "Where supported", "Quad9 DNS", "phishing and download warnings", "uBlock Origin Lite", "Microsoft Edge Scareware Blocker", "Setup does not include continuous checks"]) {
    assert.ok(html.includes(feature), feature);
  }
}

const origin = "https://randallautomationworks.com";
const env = { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } };
const ctx = { waitUntil() {}, passThroughOnException() {} };
async function render(path) {
  const response = await worker.fetch(new Request(origin + path), env, ctx);
  assert.equal(response.status, 200, path);
  return response.text();
}
const offers = [
  ["it-essentials", "IT Essentials", "it", "$199/month", 199, 1],
  ["business-care", "Business Care", "it", "$449/month", 449, 1],
  ["business-plus", "Business Plus", "it", "$849/month", 849, 1],
  ["critical-workstation-recovery", "Critical Workstation Recovery", "cloud", "$129/computer/month", 129, 1],
  ["microsoft-365-identity-recovery", "Microsoft 365 Identity & Recovery", "cybersecurity", "$39/user/month", 39, 5],
  ["website-care", "Website Care", "website", "$149/website/month", 149, 1],
  ["business-app-care", "Business App Care", "software", "From $299/application/month", 299, 1],
  ["office-network-care", "Office Network Care", "cybersecurity", "From $149/site/month", 149, 1],
  ["standalone-managed-file-backup", "Standalone Managed File Backup", "cloud", "$39/computer/month", 39, 2],
];
const requiredFields = { name: "Test only", email: "test@example.invalid", message: "Controlled verification", location: "Western Colorado", consent: "on" };
function submit(fields, { host = origin, requestOrigin = host } = {}) {
  return worker.fetch(new Request(host + "/api/contact", {
    method: "POST", headers: { Origin: requestOrigin, "Content-Type": "application/json" },
    body: JSON.stringify({ ...requiredFields, ...fields }),
  }), env, ctx);
}

test("published pricing agrees with the offer graph and preserves one-time and workload pricing", async () => {
  const html = await render("/pricing");
  assert.ok(html.includes('rel="canonical" href="https://randallautomationworks.com/pricing"'));
  assert.equal((html.match(/<h1[ >]/g) ?? []).length, 1);
  const catalog = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)]
    .map(match => JSON.parse(match[1])).find(item => item["@type"] === "OfferCatalog");
  assert.equal(catalog.itemListElement.length, 18);
  for (const [id, label,, display, amount, minimum] of offers) {
    const offer = catalog.itemListElement.find(item => item.url === origin + "/packages/" + id);
    const price = offer.priceSpecification;
    assert.equal(offer.name, label);
    assert.equal(price[display.startsWith("From ") ? "minPrice" : "price"], amount);
    assert.equal(price.priceCurrency, "USD");
    assert.equal(price.eligibleQuantity?.minValue ?? 1, minimum);
    assert.ok(html.includes(display), display);
  }

  for (const rate of ["$95 / hour","$115 / hour","$125 / hour","$150 / hour","$49","From $89","From $149","From $199","From $129","From $125","From $79","From $99","From $119","From $159","From $249","From $349","From $599","$149/server/month","$179/month","$249/month","$195/month minimum","$78/month minimum","$773/month","$598/month","$1,148/month"]) {
    assert.ok(html.includes(rate), rate);
  }
  for (const old of [/Planned launch/i,/Indicative launch/i,/from \$99\/month/i,/\$25 \/ device \/ month/,/\$49 \/ device \/ month/,/\$6–\$10/,/basic managed business website/i]) assert.doesNotMatch(html, old);
  for (const route of ["/","/services","/it-services","/cloud-backups","/cybersecurity","/business-software","/website-design"]) {
    assert.match(await render(route), /href="\/pricing(?:#|")/, route);
  }
});

test("every rendered package CTA carries canonical selection through the Worker transport", async t => {
  const html = await render("/pricing");
  const captured = [];
  t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.equal(url, "https://formspree.io/f/mpqvpoza");
    assert.equal(init.redirect, "manual");
    assert.equal(init.headers.Referer, origin + "/contact");
    captured.push(JSON.parse(init.body));
    return captured.length === 1 ? Response.json({ next: "https://example.invalid/thank-you" }) : Response.json({ ok: true });
  });
  for (const [id, label, service, price, , minimum] of offers) {
    const href = [...html.matchAll(/href="(\/contact\?[^"]+)"/g)]
      .map(m => m[1].replaceAll("&amp;", "&"))
      .find(link => new URL(link, origin).searchParams.get("offer") === id);
    assert.ok(href, id);
    const query = Object.fromEntries(new URL(href, origin).searchParams);
    const result = await submit({ ...query, quantity: String(minimum), _next: "https://example.invalid" });
    assert.deepEqual(await result.json(), { ok: true });
    const payload = captured.at(-1);
    assert.equal(payload.package, label);
    assert.equal(payload.package_id, id);
    assert.equal(payload.service_id, service);
    assert.equal(payload.engagement_id, "ongoing");
    assert.equal(payload.published_price_basis, price);
    if (id === "business-plus" || id === "critical-workstation-recovery") assert.equal(payload.pricing_status, "scope_quote_required");
    assert.equal(payload.requested_quantity, minimum);
    assert.equal(Object.hasOwn(payload, "price"), false);
    assert.equal(Object.hasOwn(payload, "_next"), false);
    if (minimum > 1) assert.match(payload.package_minimum, new RegExp(`^${minimum} `));
  }
  assert.equal(captured.length, offers.length);
});

test("Worker rejects unsafe requests, keeps general inquiries usable and reports provider failures", async t => {
  const captured = [];
  let providerStatus = 200;
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    captured.push(JSON.parse(init.body));
    if (providerStatus === 307) return Response.redirect("https://example.invalid/other-inbox", 307);
    return Response.json(providerStatus === 201 ? { ok: false, next: "https://example.invalid" } : { ok: providerStatus === 200 }, { status: providerStatus });
  });
  assert.equal((await submit({}, { requestOrigin: "https://other.invalid" })).status, 403);
  assert.equal((await submit({ message: "" })).status, 400);
  assert.equal((await submit({ message: "a".repeat(20_000) })).status, 400);
  assert.equal((await submit({ offer: "microsoft-365-identity-recovery", quantity: "4" })).status, 400);
  assert.equal((await submit({ offer: "standalone-managed-file-backup", quantity: "1" })).status, 400);
  const discarded = await submit({ _gotcha: "bot" });
  assert.equal(discarded.status, 204);
  assert.equal(await discarded.text(), "");
  assert.equal((await submit({}, { host: "https://example.workers.dev" })).status, 503);
  assert.equal(captured.length, 0);
  assert.equal((await submit({ offer: "obsolete", service: "it", engagement: "ongoing" })).status, 200);
  assert.equal(captured.at(-1).service, "General inquiry");
  assert.equal(captured.at(-1).package, undefined);
  for (const id of ["website-care", "business-app-care", "office-network-care", "it-essentials"]) {
    assert.equal((await submit({ offer: id, quantity: "12" })).status, 200);
    assert.equal(captured.at(-1).requested_quantity, 12);
    assert.match(captured.at(-1).scope_note, /separate scope quote/);
  }
  providerStatus = 429;
  assert.equal((await submit({ service: "it", engagement: "one-time" })).status, 429);
  assert.equal(captured.at(-1).engagement, "One-time help");
  providerStatus = 201;
  assert.equal((await submit({ service: "it", engagement: "one-time" })).status, 502);
  providerStatus = 307;
  assert.equal((await submit({ offer: "business-care", location: "Fruita" })).status, 502);
  providerStatus = 500;
  assert.equal((await submit({ service: "it", engagement: "one-time" })).status, 502);
  providerStatus = 200;
  assert.equal((await submit({ service: "it", engagement: "one-time" })).status, 200);
});

test("specialist project actions lead to a supported service and engagement", async t => {
  let lead;
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    lead = JSON.parse(init.body);
    return Response.json({ ok: true });
  });
  for (const [route, service] of [
    ["/gis-modernization", "GIS or field operations"],
    ["/local-ai-deployments", "AI Setup & Training"],
    ["/hosted-ai-deployments", "AI Setup & Training"],
    ["/responsible-ai-and-security", "AI Setup & Training"],
  ]) {
    const html = await render(route);
    const closing = html.match(/<section class="cta-section[^"]*">([\s\S]*?)<\/section>/)?.[1];
    const href = closing?.match(/href="(\/contact[^"]*)"/)?.[1];
    assert.ok(href, route);
    const query = new URL(href.replaceAll("&amp;", "&"), origin).searchParams;
    assert.equal((await submit(Object.fromEntries(query))).status, 200);
    assert.equal(lead.service, service, route);
    assert.equal(lead.engagement, "Defined project", route);
  }
});

test("linked package pages preserve the offer and the editable custom quote through delivery", async t => {
  const index = await render("/pricing");
  const sitemap = await render("/sitemap.xml");
  let lead;
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    lead = JSON.parse(init.body);
    return Response.json({ ok: true });
  });
  for (const [id, label, , price] of offers) {
    const path = "/packages/" + id;
    assert.ok(index.includes('href="' + path + '"'));
    assert.ok(sitemap.includes(origin + path + "</loc>"));
    const html = await render(path);
    assert.ok(html.includes('rel="canonical" href="' + origin + path + '"'));
    assert.equal((html.match(/<h1[ >]/g) ?? []).length, 1);
    const offer = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)]
      .map(m => JSON.parse(m[1])).find(item => item["@type"] === "Offer");
    assert.equal(offer.name, label);
    assert.equal(offer.url, origin + path);
    const custom = [...html.matchAll(/href="(\/contact\?[^"]+)"/g)]
      .map(m => new URL(m[1].replaceAll("&amp;", "&"), origin)).find(url => url.searchParams.has("custom"));
    assert.ok(custom);
    assert.equal((await submit({ ...Object.fromEntries(custom.searchParams), quantity: "1", location: "Ridgway" })).status, 200);
    assert.equal(lead.package_id, id);
    assert.equal(lead.inquiry_type, "Custom package quote");
    assert.equal(lead.published_price_basis, price);
    assert.equal(lead.location, "Ridgway");
  }
  const locations = await render("/service-area");
  for (const town of ["Austin", "Cedaredge", "Clifton", "Delta", "Fruita", "Fruitvale", "Grand Junction", "Gunnison", "Hotchkiss", "Montrose", "Mountain Village", "Olathe", "Orchard City", "Orchard Mesa", "Ouray", "Palisade", "Paonia", "Redlands", "Ridgway", "Telluride"]) {
    const links = [...locations.matchAll(/href="(\/contact\?[^"]+)"/g)];
    const query = links.map(match => new URL(match[1].replaceAll("&amp;", "&"), origin).searchParams)
      .find(params => params.get("location") === town);
    assert.equal(query?.get("delivery"), "on-site", town);
    assert.equal((await submit(Object.fromEntries(query))).status, 200);
    assert.equal(lead.location, town);
    assert.equal(lead.delivery_id, "on-site");
  }
  assert.ok(sitemap.includes(origin + "/service-area</loc>"));
  const unknown = await worker.fetch(new Request(origin + "/packages/unknown-offer"), env, ctx);
  assert.equal(unknown.status, 404);
  for (const [id, storage] of [["it-essentials", "1 TB"], ["business-care", "2 TB"], ["business-plus", "5 TB"]]) {
    const html = await render("/packages/" + id);
    assert.match(html, /Security included/);
    assertWebProtection(html);
    assert.ok(html.includes(storage));
    if (id.startsWith("business-")) assert.match(html, /Banked time never expires/);
    else assert.doesNotMatch(html, /Banked time never expires/);
  }
});

test("support banks are capped separately from the current allowance on every term", async () => {
  for (const path of ["/pricing", "/it-services", "/frequently-asked-questions"]) {
    const html = await render(path);
    assert.match(html, /Business Care can bank up to 3 hours/);
    assert.match(html, /Business Plus can bank up to 6 hours/);
    assert.doesNotMatch(html, /no balance cap|without a cap|unlimited rollover/i);
  }
  for (const [id, limit, total] of [["business-care", 3, 4], ["business-plus", 6, 8]]) {
    const config = id + ":business:1:windows:0:0:0";
    for (const term of ["", "6", "12"]) {
      const query = new URLSearchParams(term ? { term } : {});
      const detail = await render("/packages/" + id + "?" + query);
      assert.ok(detail.includes(`up to ${limit} banked hours`));
      assert.ok(detail.includes(`${total} hours available in total`));
      assert.match(detail, /Banked time never expires/);
      assert.match(detail, /current month’s allowance is separate/);
      query.set("config", config);
      const builder = await render("/build-your-plan?" + query);
      assert.ok(builder.includes(`up to ${limit} banked hours`));
    }
  }
  for (const path of ["/packages/it-essentials", "/personal-family", "/build-your-plan"]) {
    assert.doesNotMatch(await render(path), /banked hours|Banked time never expires/i);
  }
});

test("core plans distinguish optional local images from off-site Vault coverage", async () => {
  for (const id of ["it-essentials", "business-care", "business-plus"]) {
    const html = await render("/packages/" + id);
    assert.match(html, /Veeam Data Cloud Vault/);
    assert.match(html, /encrypted full-PC backup/);
    assert.match(html, /eligible Windows PCs/);
    assert.match(html, /Restore assistance follows your support agreement/);
  }
  for (const path of ["/pricing", "/cloud-backups", "/packages/standalone-managed-file-backup"]) {
    assert.doesNotMatch(await render(path), /Backblaze/i);
  }
  assert.match(await render("/build-your-plan"), /encrypted full-PC backup/);
  const mac = new URLSearchParams({ config: "business-care:business:3:mac:0:0:0" });
  assert.doesNotMatch(await render("/build-your-plan?" + mac), /encrypted full-PC backup/);
  assert.doesNotMatch(await render("/personal-family"), /encrypted full-PC backup/);
});

test("coverage links keep package, scope and location while choosing a delivery preference", async t => {
  const preselected = { location: "Outside Colorado", quantity: "5", custom: "yes", term: "6" };
  const packageQuery = new URLSearchParams({ ...preselected, offer: "business-plus", delivery: "remote" });
  const packageHtml = await render("/packages/business-care?" + packageQuery);
  const coverageHref = packageHtml.match(/href="(\/service-area\?[^"]+)"[^>]*>See remote and on-site coverage/)?.[1];
  assert.ok(coverageHref);
  const context = { ...preselected, offer: "business-care", service: "it", engagement: "ongoing", delivery: "remote" };
  const coverage = new URL(coverageHref.replaceAll("&amp;", "&"), origin);
  assert.deepEqual(Object.fromEntries(coverage.searchParams), context);
  const directHref = packageHtml.replaceAll("<!-- -->", "").match(/href="(\/contact\?[^"]+)"[^>]*>Get my launch quote/)?.[1];
  assert.ok(directHref);
  assert.deepEqual(Object.fromEntries(new URL(directHref.replaceAll("&amp;", "&"), origin).searchParams), context);
  const builderHref = packageHtml.match(/href="(\/build-your-plan\?[^"]+)"[^>]*>Customize this package/)?.[1];
  assert.ok(builderHref);
  const builder = new URL(builderHref.replaceAll("&amp;", "&"), origin);
  assert.equal(builder.searchParams.get("config"), "business-care:business:5:windows:0:0:0");
  const builderHtml = await render(builder.pathname + builder.search);
  const requestHref = builderHtml.match(/href="(\/contact\?[^"]+)"[^>]*>Request this package/)?.[1];
  assert.ok(requestHref);
  const request = new URL(requestHref.replaceAll("&amp;", "&"), origin);
  assert.deepEqual(Object.fromEntries(request.searchParams), { config: builder.searchParams.get("config"), location: "Outside Colorado", delivery: "remote", term: "6" });
  const areaHtml = await render(coverage.pathname + coverage.search);
  assert.match(areaHtml, /Asking about <strong>Business Care/);
  const inquiry = [...areaHtml.matchAll(/href="(\/contact\?[^"]+)"/g)]
    .map(match => Object.fromEntries(new URL(match[1].replaceAll("&amp;", "&"), origin).searchParams))
    .find(fields => fields.delivery === "remote");
  assert.deepEqual(inquiry, context);
  const handsOnHref = areaHtml.match(/href="(\/contact\?[^"]+)"[^>]*>Discuss hands-on work/)?.[1];
  const anotherLocationHref = areaHtml.match(/href="(\/contact\?[^"]+)"[^>]*>Ask about another location/)?.[1];
  assert.ok(handsOnHref);
  assert.ok(anotherLocationHref);
  assert.deepEqual(Object.fromEntries(new URL(handsOnHref.replaceAll("&amp;", "&"), origin).searchParams), { ...context, delivery: "discuss" });
  const selectionWithoutLocation = { ...context };
  delete selectionWithoutLocation.location;
  assert.deepEqual(Object.fromEntries(new URL(anotherLocationHref.replaceAll("&amp;", "&"), origin).searchParams), { ...selectionWithoutLocation, delivery: "discuss" });

  let lead;
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    lead = JSON.parse(init.body);
    return Response.json({ ok: true });
  });
  const message = "Portland, OR. Prefer 10 a.m. Pacific. Quote additional workstation coverage.";
  assert.equal((await submit({ ...inquiry, message })).status, 200);
  assert.equal(lead.message, message);
  assert.equal(lead.location, "Outside Colorado");
  assert.equal(lead.delivery, "Remote help");
  assert.equal(lead.delivery_id, "remote");
  assert.equal(lead.inquiry_type, "Custom package quote");
  assert.equal(lead.service_id, "it");
  assert.equal(lead.engagement_id, "ongoing");
  assert.equal(lead.package_id, "business-care");
  assert.equal(lead.published_price_basis, "$449/month");
  assert.equal(lead.requested_quantity, 5);
  assert.equal(lead.billing_term_months, 6);
  assert.equal(lead.discount_bps, 500);
  assert.equal(lead.pricing_status, "scope_quote_required");
  assert.equal(lead.service_total_cents, undefined);
  assert.equal((await submit({ ...inquiry, location: "Montrose" })).status, 200);
  assert.equal(lead.location, "Montrose");
  assert.equal(lead.delivery_id, "remote");
  assert.equal(lead.delivery_note, undefined);
  for (const location of ["Outside Colorado", "Elsewhere in Colorado"]) {
    assert.equal((await submit({ ...inquiry, location, delivery: "on-site" })).status, 200);
    assert.equal(lead.location, location);
    assert.equal(lead.delivery_id, "on-site");
    assert.match(lead.delivery_note, /chosen local technician/);
  }
  assert.equal((await submit({ ...inquiry, location: "Montrose", delivery: "on-site" })).status, 200);
  assert.equal(lead.delivery_note, undefined);

  const serviceHtml = await render("/service-area?service=cloud&engagement=project&location=Elsewhere+in+Colorado");
  const serviceInquiry = [...serviceHtml.matchAll(/href="(\/contact\?[^"]+)"/g)]
    .map(match => Object.fromEntries(new URL(match[1].replaceAll("&amp;", "&"), origin).searchParams))
    .find(fields => fields.delivery === "remote");
  assert.deepEqual(serviceInquiry, { service: "cloud", engagement: "project", location: "Elsewhere in Colorado", delivery: "remote" });
});

test("requires a valid location, bounds delivery input and accepts prior inquiry values", async t => {
  const captured = [];
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    captured.push(JSON.parse(init.body));
    return Response.json({ ok: true });
  });
  for (const fields of [
    { location: "" }, { location: "Atlantis" }, { location: "x".repeat(41) },
    { delivery: "dispatch" }, { delivery: "x".repeat(17) }, { delivery: false },
  ]) assert.equal((await submit(fields)).status, 400, JSON.stringify(fields));
  assert.equal(captured.length, 0);
  for (const location of ["Outside Colorado", "Elsewhere in Colorado", "Western Colorado", "Grand Junction"]) {
    assert.equal((await submit({ service: "it", engagement: "one-time", location })).status, 200);
    assert.equal(captured.at(-1).location, location);
    assert.equal(captured.at(-1).delivery_id, "discuss");
    assert.equal(captured.at(-1).service_id, "it");
  }
});

test("calculates one half-up discount in cents and reconciles the invoice lines", async () => {
  const source = await readFile(new URL("../lib/launch-offer.ts", import.meta.url), "utf8");
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext } });
  const { calculateRecurringPrice } = await import("data:text/javascript;base64," + Buffer.from(outputText).toString("base64"));

  const rounding = calculateRecurringPrice([1995], "6");
  assert.equal(rounding.termSubtotalCents, 11970);
  assert.equal(rounding.discountCents, 599);
  assert.equal(rounding.serviceTotalCents, 11371);
  assert.equal(rounding.monthlyEquivalentCents, 1895);
  assert.notEqual(rounding.monthlyEquivalentCents * 6, rounding.serviceTotalCents);
  assert.equal(calculateRecurringPrice([1999], "12").serviceTotalCents, 21589);

  const care = calculateRecurringPrice([44900], "6", 59900);
  assert.equal(care.serviceTotalCents, 255930);
  assert.equal(care.discountCents, 13470);
  assert.equal(care.totalDueCents, 315830);

  const mixed = calculateRecurringPrice([1995, 1995], "6", 19900);
  assert.deepEqual(mixed.lines, [
    { subtotalCents: 11970, discountCents: 599, serviceTotalCents: 11371 },
    { subtotalCents: 11970, discountCents: 598, serviceTotalCents: 11372 },
  ]);
  assert.equal(mixed.discountCents, 1197);
  assert.equal(mixed.totalDueCents, mixed.lines.reduce((sum, line) => sum + line.serviceTotalCents, mixed.separateChargesCents));
  assert.throws(() => calculateRecurringPrice([1995], "3"), RangeError);
  assert.throws(() => calculateRecurringPrice([1995.2], "6"), RangeError);
  assert.throws(() => calculateRecurringPrice([Number.MAX_SAFE_INTEGER], "6"), RangeError);
});

function contactLink(html, offerId, term) {
  const links = [...html.matchAll(/href="(\/contact\?[^"]+)"/g)]
    .map(match => new URL(match[1].replaceAll("&amp;", "&"), origin));
  return links.find(url => url.searchParams.get("offer") === offerId && url.searchParams.get("term") === term);
}

function offerGraph(html) {
  return [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)]
    .map(match => JSON.parse(match[1])).find(item => item["@type"] === "OfferCatalog").itemListElement;
}

const paidFixtures = [
  ["it-essentials", "6", 113430, 18905], ["it-essentials", "12", 214920, 17910],
  ["business-care", "6", 255930, 42655], ["business-care", "12", 484920, 40410],
  ["business-plus", "6", 483930, 80655], ["business-plus", "12", 916920, 76410],
  ["microsoft-365-identity-recovery", "6", 111150, 18525], ["microsoft-365-identity-recovery", "12", 210600, 17550],
  ["standalone-managed-file-backup", "6", 44460, 7410], ["standalone-managed-file-backup", "12", 84240, 7020],
  ["office-and-website-care", "6", 340860, 56810], ["office-and-website-care", "12", 645840, 53820],
];
const amountText = cents => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(cents / 100);

test("published prepaid fixtures agree across pricing, detail, schema and captured inquiry", async t => {
  let lead;
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    lead = JSON.parse(init.body);
    return Response.json({ ok: true });
  });
  for (const term of ["6", "12"]) {
    const html = await render("/pricing?term=" + term);
    const graph = offerGraph(html);
    for (const [id, months, total, equivalent] of paidFixtures.filter(fixture => fixture[1] === term)) {
      const option = graph.find(node => new URL(node.url).pathname.endsWith("/" + id) || new URL(node.url).hash === "#" + id);
      assert.equal(option.priceSpecification.price, total / 100, id);
      assert.equal(option.priceSpecification.billingDuration, "P" + term + "M", id);
      const card = html.match(new RegExp('<article[^>]+id="' + id + '"[^>]*>([\\s\\S]*?)</article>'))?.[1];
      assert.ok(card?.includes(amountText(total)), id);
      assert.ok(card?.includes(amountText(equivalent)), id);
      const href = contactLink(card, id, term);
      assert.ok(href, id);
      assert.equal((await submit(Object.fromEntries(href.searchParams))).status, 200, id);
      assert.equal(lead.promotion, "RAW Nationwide Launch Offer");
      assert.equal(lead.service_total_cents, total, id);
      assert.equal(lead.monthly_equivalent_cents, equivalent, id);
      assert.equal(lead.billing_term_months, Number(term));
      assert.match(lead.recurring_service_total, /paid upfront$/);
      assert.match(lead.separate_charges, /third-party pass-through/);
      const lines = JSON.parse(lead.quote_lines);
      assert.equal(lines.reduce((sum, line) => sum + line.serviceTotalCents, 0), total, id);
      assert.equal(lines.reduce((sum, line) => sum + line.discountCents, 0), lead.discount_cents, id);
      if (id === "office-and-website-care") assert.equal(lead.regular_monthly_cents, 59800);
      if (id === "microsoft-365-identity-recovery") assert.equal(lines[0].quantity, 5);
      if (id === "standalone-managed-file-backup") assert.equal(lines[0].quantity, 2);
      if (id !== "office-and-website-care") {
        const detail = await render("/packages/" + id + "?term=" + months);
        assert.ok(detail.includes(amountText(total)), id);
        assert.ok(contactLink(detail, id, term), id);
      }
    }
  }
  const monthly = await render("/pricing");
  assert.match(monthly, /aria-current="true"[^>]*>Monthly<\/a>/);
  assert.ok(monthly.includes("$449/month"));
  assert.ok(!monthly.includes("$2,559.30"));
  const href = contactLink(monthly, "business-care", null);
  assert.equal((await submit(Object.fromEntries(href.searchParams))).status, 200);
  assert.equal(lead.billing, "Monthly at the regular price");
  assert.equal(lead.discount_cents, 0);
  assert.equal(lead.service_total_cents, 44900);
  const care = await render("/packages/business-care?term=6");
  assert.match(care, /1 new hour each month/);
  assert.match(care, /Bank 50% of each month/);
  assert.ok(care.includes("2 TB"));
});

test("all recurring offers and combinations follow the quote path, including quote-only scopes", async t => {
  let lead;
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    lead = JSON.parse(init.body);
    return Response.json({ ok: true });
  });
  const term = "12";
  const html = await render("/pricing?term=" + term);
  for (const offer of offerGraph(html)) {
    const url = new URL(offer.url);
    const id = url.hash.slice(1) || url.pathname.split("/").at(-1);
    const href = contactLink(html, id, term);
    assert.ok(href, id);
    assert.equal((await submit(Object.fromEntries(href.searchParams))).status, 200, id);
    assert.equal(lead.package_id, id);
    assert.equal(lead.discount_bps, 1000, id);
    if (!offer.priceSpecification) {
      assert.equal(id, "managed-custom-hosting");
      assert.equal(lead.pricing_status, "scope_quote_required");
      assert.equal(lead.service_total_cents, undefined);
      continue;
    }
    const { price, minPrice } = offer.priceSpecification;
    assert.equal(lead.service_total_cents, Math.round((price ?? minPrice) * 100), id);
    assert.equal(lead.pricing_status, id === "critical-workstation-recovery" ? "scope_quote_required" : minPrice ? "starting_price" : "published_price");
    if (minPrice) assert.match(lead.recurring_service_total, /^From /);
  }

  assert.equal((await submit({ offer: "microsoft-365-identity-recovery", quantity: "7", term: "6" })).status, 200);
  assert.equal(lead.requested_quantity, 7);
  assert.equal(lead.service_total_cents, 155610);
  assert.equal((await submit({ offer: "business-server-protection", quantity: "2", term: "12" })).status, 200);
  assert.equal(lead.requested_quantity, 2);
  assert.equal(lead.service_total_cents, 321840);
  assert.equal(lead.setup_total_cents, 39800);
  assert.equal(lead.server_setup, "2 physical servers × $199");
  assert.equal((await submit({ engagement: "ongoing", custom: "yes", term: "12" })).status, 200);
  assert.equal(lead.inquiry_type, "Custom package quote");
  assert.equal(lead.pricing_status, "scope_quote_required");
  assert.equal(lead.service_total_cents, undefined);
  assert.equal((await submit({ offer: "business-care", quantity: "6", term: "6" })).status, 200);
  assert.equal(lead.pricing_status, "scope_quote_required");
  assert.equal(lead.service_total_cents, undefined);
});

test("rejects unsupported terms, quantities and client-supplied prices or stacked discounts", async t => {
  let captures = 0;
  t.mock.method(globalThis, "fetch", async () => {
    captures += 1;
    return Response.json({ ok: true });
  });
  for (const fields of [
    { offer: "business-care", term: "3" },
    { offer: "business-care", term: ["6", "12"] },
    { offer: "business-care", term: "6", price: "$1" },
    { offer: "business-care", term: "6", service_total_cents: 1 },
    { offer: "business-care", term: "6", discount_bps: 1500 },
    { offer: "business-care", term: "6", coupon: "stacked" },
    { offer: "business-care", term: "6", quantity: "1000" },
    { offer: "microsoft-365-identity-recovery", term: "12", quantity: "4" },
    { offer: "office-and-website-care", term: "6", quantity: "2" },
    { offer: "retired", term: "6" },
    { engagement: "one-time", term: "6" },
  ]) assert.equal((await submit(fields)).status, 400, JSON.stringify(fields));
  assert.equal(captures, 0);
  assert.equal((await submit({ engagement: "one-time", term: "monthly" })).status, 200);
  assert.equal(captures, 1);
});

test("prepaid context survives coverage and service links, and package metadata follows the requested scope", async () => {
  const pricing = await render("/pricing?term=6");
  assert.match(pricing, /href="\/service-area\?term=6"[^>]*>See service coverage/);
  assert.match(pricing, /href="\/it-services\?term=6"[^>]*>IT Setup/);
  const selectedPlan = await render("/packages/business-care?term=12");
  for (const label of ["Primary navigation", "Mobile navigation"]) {
    const nav = selectedPlan.match(new RegExp('<nav[^>]*aria-label="' + label + '"[^>]*>([\\s\\S]*?)</nav>'))?.[1];
    assert.ok(nav, label);
    assert.match(nav, /href="\/personal-family\?term=12"[^>]*>Personal &amp; Family<\/a>/);
    assert.match(nav, /href="\/pricing\?term=12"[^>]*>Pricing<\/a>/);
    assert.match(nav, /href="\/pricing\?term=12#monthly-it-care"[^>]*>Monthly IT Care<\/a>/);
  }
  const coverage = await render("/service-area?term=6");
  assert.match(coverage, /href="\/pricing\?term=6#billing-term"[^>]*>Compare small-business/);

  const meta = html => [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)]
    .map(match => JSON.parse(match[1])).find(item => item["@type"] === "Offer");
  const sevenUsers = await render("/packages/microsoft-365-identity-recovery?term=6&quantity=7");
  assert.ok(sevenUsers.includes("$1,556.10"));
  assert.equal(meta(sevenUsers).priceSpecification.price, 1556.10);
  assert.equal(meta(sevenUsers).priceSpecification.referenceQuantity.value, 7);
  assert.equal(new URL(meta(sevenUsers).url).searchParams.get("quantity"), "7");
  const expanded = await render("/packages/business-care?term=6&quantity=6");
  assert.equal(meta(expanded).priceSpecification, undefined);
  const custom = await render("/packages/business-care?term=6&custom=yes");
  assert.equal(meta(custom).priceSpecification, undefined);
});

const essentials = "it-essentials:home:1:windows:0:0:0";

test("the builder displays the same catalog, keeps selections on package links and rejects malformed URLs", async () => {
  const pricing = await render("/pricing");
  const catalog = offerGraph(pricing);
  for (const [id, storage] of [["it-essentials", "1 TB"], ["business-care", "2 TB"], ["business-plus", "5 TB"]]) {
    const description = catalog.find(item => item.url.endsWith("/" + id)).itemOffered.description;
    assert.ok(description.includes(storage), id);
    assert.ok(description.includes("Daily backup"), id);
    assert.match(description, /Windows, Mac and Linux/);
    assert.match(await render("/packages/" + id), /Windows, Mac and Linux/);
  }
  assert.match(pricing, /500 GB of additional retained cloud backup capacity per selected PC/);
  const page = await render("/build-your-plan");
  assert.match(page, /Build your own package/);
  assertWebProtection(page);
  assert.ok(page.includes("$199/month") && page.includes("1 TB"));
  assert.match(page, /1 TB shared|1 TB<!-- --> shared/);
  assert.doesNotMatch(page, /type="checkbox"[^>]*standalone-managed-file-backup/);
  const config = essentials + ",website-care:1";
  const params = new URLSearchParams({ config, term: "12" });
  const combo = await render("/build-your-plan?" + params);
  assert.ok(combo.includes("$3,758.40") && combo.includes("$313.20/month") && combo.includes("$348/month"));
  const detail = await render("/packages/it-essentials?" + params);
  for (const path of ["/contact", "/build-your-plan"]) {
    const href = [...detail.matchAll(/href="([^"]+)"/g)].map(m => new URL(m[1].replaceAll("&amp;", "&"), origin))
      .find(link => link.pathname === path && link.searchParams.get("config") === config);
    assert.equal(href?.searchParams.get("term"), "12");
  }
  for (const bad of ["config=", "config=unknown", "config=" + essentials + "&config=" + essentials,
    "term=6&term=12", "config=" + essentials + "&offer=business-care", "offer=it-essentials&quantity=-1"]) {
    const html = await render("/build-your-plan?" + bad);
    assert.match(html, /start a new package/);
    assert.doesNotMatch(html, /Request this package/);
  }
});

test("builder inquiries recalculate plans and extras once, with quoted setup separate", async t => {
  let lead;
  t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.equal(url, "https://formspree.io/f/mpqvpoza");
    lead = JSON.parse(init.body);
    return Response.json({ ok: true });
  });
  for (const [config, term, regular, total, equivalent] of [
    [essentials, "monthly", 19900, 19900, 19900],
    [essentials, "6", 19900, 113430, 18905],
    [essentials, "12", 19900, 214920, 17910],
    [essentials + ",website-care:1", "monthly", 34800, 34800, 34800],
    [essentials + ",website-care:1", "12", 34800, 375840, 31320],
    ["it-essentials:business:2:windows:0:0:0,microsoft-365-identity-recovery:5", "monthly", 39400, 39400, 39400],
    ["business-care:business:3:windows:0:0:0,website-care:1", "monthly", 59800, 59800, 59800],
  ]) {
    assert.equal((await submit({ config, term, message: "" })).status, 200);
    assert.equal(lead.organization, "");
    assert.equal(lead.package_id, config.split(":")[0]);
    assert.equal(lead.requested_quantity, Number(config.split(":")[2]));
    assert.equal(lead.pricing_status, "published_price");
    assert.equal(lead.regular_monthly_cents, regular);
    assert.equal(lead.service_total_cents, total);
    assert.equal(lead.monthly_equivalent_cents, equivalent);
    const lines = JSON.parse(lead.quote_lines);
    assert.equal(lines[0].quantity, 1);
    assert.equal(lines.reduce((sum, line) => sum + line.discountCents, 0), lead.discount_cents);
    assert.equal(lines.reduce((sum, line) => sum + line.serviceTotalCents, 0), total);
    if (config.startsWith(essentials)) {
      assert.equal(lead.included_retained_backup_gb, 1000);
    }
    assert.equal(lead.setup_total_cents, Number(config.split(":")[2]) * 9900);
  }

  for (const platform of ["windows", "mac", "linux", "mixed"]) {
    const config = "it-essentials:home:1:" + platform + ":0:0:0";
    assert.equal((await submit({ config, term: "monthly" })).status, 200);
    assert.equal(lead.pricing_status, "published_price");
    assert.equal(lead.platform_id, platform);
    assert.equal(lead.regular_monthly_cents, 19900);
    assert.equal(lead.unresolved_scope, undefined);
  }
  assert.equal((await submit({ config: essentials + ",office-network-care:1", term: "6" })).status, 200);
  assert.equal(lead.pricing_status, "starting_price");
  assert.match(lead.recurring_service_total, /^From /);
  assert.equal(lead.regular_monthly_cents, 34800);
});

test("out-of-scope quantities survive as requests and never become an all-in quote", async t => {
  let lead;
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    lead = JSON.parse(init.body);
    return Response.json({ ok: true });
  });
  const config = "it-essentials:business:3:mixed:768:2:1,microsoft-365-identity-recovery:1,website-care:2,critical-workstation-recovery:2";
  assert.equal((await submit({ config, term: "monthly", message: "Include a separate recovery review." })).status, 200);
  assert.equal(lead.message, "Include a separate recovery review.");
  assert.equal(lead.pricing_status, "scope_quote_required");
  assert.equal(lead.included_computers, 2);
  assert.equal(lead.requested_quantity, 3);
  assert.equal(lead.platform_id, "mixed");
  assert.equal(lead.requested_additional_backup_gb, 768);
  assert.equal(lead.additional_support_hours_per_month, 2);
  assert.equal(lead.regular_monthly_cents, 63600);
  assert.match(lead.recurring_service_total, /^Known subtotal only/);
  assert.match(lead.unresolved_scope, /below the 5-user minimum/);
  assert.match(lead.unresolved_scope, /additional computer/);
  assert.deepEqual(JSON.parse(lead.requested_services).map(item => [item.id, item.quantity, item.covered]), [
    ["extra-retained-backup", 3, 3], ["critical-workstation-recovery", 2, 2], ["microsoft-365-identity-recovery", 1, 0], ["website-care", 2, 1],
  ]);
  assert.deepEqual(JSON.parse(lead.quote_lines).map(item => item.id), ["it-essentials", "extra-retained-backup", "critical-workstation-recovery", "website-care"]);
  for (const scope of ["it-essentials:home:1:other:0:0:0", "it-essentials:home:3:windows:0:0:0",
    "it-essentials:home:1:windows:0:1:0", essentials + ",microsoft-365-identity-recovery:1"]) {
    assert.equal((await submit({ config: scope, term: "12" })).status, 200);
    assert.equal(lead.pricing_status, "scope_quote_required");
    assert.equal(lead.service_total_cents, 214920);
    assert.match(lead.published_price_basis, /subtotal only/);
  }
});

test("builder refuses malformed, duplicate, overlapping or conflicting requests before transport", async t => {
  let sends = 0;
  t.mock.method(globalThis, "fetch", async () => { sends++; return Response.json({ ok: true }); });
  for (const config of [
    "", null, [], {}, "unknown:home:1:windows:0:0:0", "it-essentials:home:1:bogus:0:0:0",
    "it-essentials:home:0:windows:0:0:0", "it-essentials:business:1000:windows:0:0:0",
    "it-essentials:home:1:windows:1000000:0:0", "it-essentials:home:1:windows:1:1000:0",
    "it-essentials:home:1:windows:50:0:0", "it-essentials:home:1:windows:1000:0:0", "it-essentials:home:1:windows:256.5:0:0",
    essentials + ",extra-retained-backup:1", essentials + ",business-server-protection:0", essentials + ",managed-custom-hosting:2",
    essentials + ",managed-linux-vm-2gb:1,managed-linux-vm-2gb:2", essentials + ",managed-linux-vm-16gb:1",
    essentials + ":1", essentials + ",website-care:1,website-care:2", essentials + ",unknown:1",
    essentials + ",standalone-managed-file-backup:2", essentials + ",business-care:1", essentials + ",critical-workstation-recovery:2",
    essentials + ",website-care:-1", essentials + ",website-care:1.5", essentials + ",website-care:0", essentials + ",website-care:1:1",
    essentials + ",__proto__:1", essentials + ",microsoft-365-identity-recovery:1000", "x".repeat(321),
  ]) assert.equal((await submit({ config, term: "monthly" })).status, 400, JSON.stringify(config));
  for (const fields of [
    { requested_additional_backup_gb: 256 }, { server_setup: "free" }, { setup_total_cents: 0 }, { plan_backup_gb: 1024 },
    { term: "" }, { term: "3" }, { offer: "it-essentials" }, { quantity: "2" }, { custom: "yes" }, { service: "cloud" },
    { engagement: "project" }, { price: 0 }, { discount_bps: 9900 }, { quote_lines: [] }, { service_total_cents: 1 },
    { config: "it-essentials:home:1:windows:0:0:1", message: "" },
  ]) assert.equal((await submit({ config: essentials, term: "6", ...fields })).status, 400, JSON.stringify(fields));
  assert.equal(sends, 0);
});

test("storage steps are recurring line items and preserve decimal core allowances", async t => {
  let lead;
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    lead = JSON.parse(init.body);
    return Response.json({ ok: true });
  });
  const builder = (await render("/build-your-plan")).replaceAll("<!-- -->", "");
  assert.match(builder, /\$10 per 256 GB per month/);
  assert.match(builder, /id="computer-backup"/);
  assert.match(builder, /id="extra-backup"[^>]*step="256"/);
  assert.match(builder, /Veeam Data Cloud Vault/);
  for (const id of ["it-essentials", "business-care", "business-plus"]) {
    const html = await render("/packages/" + id);
    assert.match(html, /Veeam Data Cloud Vault/);
    assert.match(html, /\$10 per 256 GB per month/);
    assert.doesNotMatch(html, /Backblaze B2 for off-site retained copies/);
  }
  for (const [base, gb, term, monthly, due, capacity] of [
    ["it-essentials", 512, "6", 21900, 124830, 1512],
    ["it-essentials", 256, "12", 20900, 225720, 1256],
    ["business-care", 512, "monthly", 46900, 46900, 2512],
    ["business-plus", 1024, "monthly", 88900, 88900, 6024],
  ]) {
    const config = base + ":home:1:mac:" + gb + ":0:0";
    assert.equal((await submit({ config, term })).status, 200);
    assert.equal(lead.pricing_status, base === "business-plus" ? "scope_quote_required" : "published_price");
    if (base === "business-plus") assert.match(lead.unresolved_scope, /two eligible named Windows PCs/);
    assert.equal(lead.regular_monthly_cents, monthly);
    assert.equal(lead.service_total_cents, due);
    assert.equal(lead.requested_additional_backup_gb, gb);
    assert.equal(lead.plan_backup_gb, capacity);
    const lines = JSON.parse(lead.quote_lines);
    assert.equal(lines.length, 2);
    assert.equal(lines[1].id, "extra-retained-backup");
    assert.equal(lines[1].quantity, gb / 256);
    assert.equal(lines[1].regularMonthlyCents, gb / 256 * 1000);
    assert.equal(lines[0].discountCents + lines[1].discountCents, lead.discount_cents);
    assert.equal(lines[0].serviceTotalCents + lines[1].serviceTotalCents, due);
  }
});

test("setup counts enrolled devices once and leaves prepaid service totals separate", async t => {
  let lead;
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    lead = JSON.parse(init.body);
    return Response.json({ ok: true });
  });
  const pricing = await render("/pricing");
  assert.ok(pricing.includes("$99 per computer"));
  assert.ok(pricing.includes("$199 per physical server"));
  for (const offer of ["business-care", "contractor-office", "standalone-managed-file-backup"]) {
    assert.equal((await submit({ offer, term: "monthly" })).status, 200);
    assert.equal(lead.setup, "$99 per computer");
    assert.equal(lead.setup_total_cents, undefined);
  }
  for (const term of ["monthly", "6", "12"]) {
    assert.equal((await submit({ offer: "business-plus", quantity: "3", term })).status, 200);
    assert.equal(lead.setup_total_cents, 29700);
    const config = "business-care:business:5:windows:0:0:0,microsoft-365-identity-recovery:5";
    const query = new URLSearchParams({ config, term });
    const html = (await render("/build-your-plan?" + query)).replaceAll("<!-- -->", "");
    assert.ok(html.includes("$495 · 5 computers × $99"));
    assert.equal((await submit({ config, term })).status, 200);
    assert.equal(lead.setup_total_cents, 49500);
    if (term === "12") {
      assert.equal(lead.service_total_cents, 695520);
      assert.ok(html.includes("$7,450.20"));
    }
  }
  assert.equal((await submit({ config: essentials + ",critical-workstation-recovery:1", term: "monthly" })).status, 200);
  assert.equal(lead.setup_total_cents, 9900);
  assert.equal((await submit({ offer: "managed-linux-vm-2gb", term: "monthly" })).status, 200);
  assert.equal(lead.setup_total_cents, undefined);
});

test("server and VM options use catalog prices and separate workload scope", async t => {
  let lead;
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    lead = JSON.parse(init.body);
    return Response.json({ ok: true });
  });
  const config = "it-essentials:business:2:linux:512:0:0,business-server-protection:2,managed-linux-vm-4gb:1";
  const html = (await render("/build-your-plan?" + new URLSearchParams({ config, term: "12" }))).replaceAll("<!-- -->", "");
  assert.match(html, /id="servers-and-vms"/);
  assert.match(html, /Servers &amp; virtual machines/);
  assert.ok(html.includes("From $696/month") && html.includes("From $7,516.80") && html.includes("1,512 GB plan total"));
  assert.equal((await submit({ config, term: "12" })).status, 200);
  assert.equal(lead.pricing_status, "starting_price");
  assert.equal(lead.setup, "2 computers × $99");
  assert.equal(lead.server_setup, "2 physical servers × $199");
  assert.equal(lead.setup_total_cents, 59600);
  assert.ok(html.includes("$596 · 2 computers × $99 + 2 physical servers × $199"));
  assert.equal(lead.service_total_cents, 751680);
  assert.equal(lead.plan_backup_gb, 1512);
  assert.deepEqual(JSON.parse(lead.quote_lines).map(item => [item.id, item.quantity, item.regularMonthlyCents]), [
    ["it-essentials", 1, 19900], ["extra-retained-backup", 2, 2000],
    ["business-server-protection", 2, 29800], ["managed-linux-vm-4gb", 1, 17900],
  ]);
  for (const [size, monthly] of [[2, 34800], [4, 37800], [8, 44800]]) {
    const config = essentials + ",managed-linux-vm-" + size + "gb:1";
    assert.equal((await submit({ config, term: "monthly" })).status, 200);
    assert.equal(lead.regular_monthly_cents, monthly);
    assert.equal(lead.pricing_status, "starting_price");
    assert.equal(lead.server_setup, undefined);
  }
  assert.equal((await submit({ config: essentials + ",managed-linux-vm-2gb:3,managed-custom-hosting:1", term: "6" })).status, 200);
  assert.equal(lead.pricing_status, "scope_quote_required");
  assert.equal(lead.regular_monthly_cents, 34800);
  assert.deepEqual(JSON.parse(lead.requested_services).map(item => [item.quantity, item.covered]), [[3, 1], [1, 0]]);
  assert.match(lead.unresolved_scope, /first VM/);
  assert.match(lead.unresolved_scope, /Windows hosting/);
  assert.match(lead.published_price_basis, /subtotal only.*From/);
});

test("residential quotes include only requested extras and stay separate from business plans", async t => {
  const page = (await render("/personal-family")).replaceAll("<!-- -->", "");
  assert.doesNotMatch(page, /phones? or tablets?|plus a phone|phone and tablet support/i);
  assert.match(page, /One supported computer or tablet/);
  const cards = [...page.matchAll(/<article[^>]*>\s*<h2>(Personal|Family)<\/h2>[\s\S]*?<\/article>/g)].map(match => match[0]);
  assert.equal(cards.length, 2);
  const [personalCard, familyCard] = cards;
  for (const card of cards) {
    assert.match(card, /Request a quote<\/a>/);
    assert.match(card, /See what’s included<\/a>/);
    assert.doesNotMatch(card, /planned customer portal|people|one person|Level RMM|Huntress/i);
  }
  assert.match(personalCard, /Choose a tablet for guided help only/);
  assert.match(personalCard, /256 GB for computer files/);
  assert.match(familyCard, /Two supported computers/);
  assert.match(familyCard, /30 minutes of shared, scheduled remote help each month/);
  assert.match(familyCard, /quarterly check-in within that time/);
  assert.match(familyCard, /512 GB shared for computer files/);
  assert.match(familyCard, /Full enrollment example · \$297/);
  assert.match(page, /licensing and verified activation/);
  assert.match(page, /Help restoring a backed-up file uses your support time/);
  assert.match(page, /checking iCloud or Google backup settings while you use the tablet/);
  assert.match(page, /Extra devices share the plan’s monthly support time/);
  assert.match(page, /Additional tablet/);
  assertWebProtection(page);
  assertWebProtection(await render("/pricing"));
  assert.doesNotMatch(await render("/pricing"), /Personal Care|packages\/personal-care|offer=residential-/);
  for (const price of ["$59/month", "$99/month", "$39/month each", "$10/month each"]) assert.ok(page.includes(price), price);
  let lead;
  t.mock.method(globalThis, "fetch", async (_url, init) => {
    lead = JSON.parse(init.body);
    return Response.json({ ok: true });
  });
  for (const [id, base] of [["residential-personal", 5900], ["residential-family", 9900]]) {
    const link = [...page.matchAll(/href="([^"]+)"/g)].map(m => new URL(m[1].replaceAll("&amp;", "&"), origin))
      .find(url => url.pathname === "/contact" && url.searchParams.get("offer") === id);
    assert.equal(link.hash, "#inquiry");
    const fields = Object.fromEntries(link.searchParams);
    assert.equal((await submit(fields)).status, 200);
    const pcs = id === "residential-personal" ? 1 : 2;
    assert.equal(lead.regular_monthly_cents, base);
    assert.equal(lead.setup_total_cents, pcs * 9900);
    assert.equal(lead.service_plus_setup_cents, base + pcs * 9900);
    assert.deepEqual(JSON.parse(lead.home_equipment), { computers: pcs, tablets: 0, devices: pcs, enrolled: pcs });
    assert.equal(lead.pricing_status, "published_price");
    assert.equal(lead.unresolved_scope, undefined);
    assert.equal((await submit({ ...fields, emailProtection: "yes", extraTablet: "1" })).status, 200);
    assert.equal(lead.pricing_status, "scope_quote_required");
    assert.match(lead.unresolved_scope, /Email protection and backup/);
    assert.match(lead.recurring_service_total, /Known subtotal only/);
    assert.equal(lead.regular_monthly_cents, base + 1000);
    assert.equal(lead.setup_total_cents, (pcs + 1) * 9900);
    assert.equal(lead.service_plus_setup_cents, undefined);
    assert.equal((await submit({ ...fields, extraComputer: "1", extraTablet: "2", term: "12" })).status, 200);
    assert.equal(lead.service_total_cents, (base + 5900) * 12 * 9 / 10);
    assert.equal(lead.setup_total_cents, (pcs + 3) * 9900);
    if (pcs === 2) assert.equal(lead.service_plus_setup_cents, 220140);
    assert.deepEqual(JSON.parse(lead.quote_lines).map(line => line.quantity), [1, 1, 2]);
  }
  assert.equal((await submit({ offer: "residential-family", extraMobile: "1" })).status, 400);
  assert.equal((await submit({ offer: "it-essentials", emailProtection: "yes" })).status, 400);
  assert.equal((await submit({ offer: "residential-family", emailProtection: "free" })).status, 400);
  for (const extraTablet of ["-1", "0.5", 2, "1000"]) {
    assert.equal((await submit({ offer: "residential-personal", extraTablet })).status, 400);
  }
  assert.equal((await submit({ offer: "it-essentials", extraComputer: "1" })).status, 400);
  assert.equal((await submit({ offer: "personal-care", term: "monthly" })).status, 400);
});


test("device count, guided tablet and setup stay canonical in Worker quotes", async t => {
  const delivered = [];
  t.mock.method(globalThis, "fetch", async (url, init) => {
    assert.equal(new URL(url).hostname, "formspree.io");
    delivered.push(JSON.parse(init.body));
    return Response.json({ ok: true });
  });
  const personal = { offer: "residential-personal", homeDevice: "tablet" };
  const family = { offer: "residential-family" };
  for (const [input, monthly, service, setup, total] of [
    [{ ...personal, newDevices: "1" }, 5900, 5900, 9900, 15800],
    [{ ...family, newDevices: "2" }, 9900, 9900, 19800, 29700],
    [{ ...family, extraTablet: "1", newDevices: "3" }, 10900, 10900, 29700, 40600],
    [{ ...family, extraTablet: "2", extraComputer: "1", term: "12", newDevices: "5" }, 15800, 170640, 49500, 220140],
    [{ ...family, newDevices: "0" }, 9900, 9900, 0, 9900],
    [{ offer: "business-care", quantity: "5", term: "6" }, 44900, 255930, 49500, 305430],
  ]) {
    assert.equal((await submit(input)).status, 200);
    const row = delivered.at(-1);
    assert.deepEqual([row.regular_monthly_cents, row.service_total_cents, row.setup_total_cents, row.service_plus_setup_cents],
      [monthly, service, setup, total]);
  }
  assert.deepEqual(JSON.parse(delivered[0].home_equipment), {computers: 0, tablets: 1, devices: 1, enrolled: 1});
  const config = "business-care:business:5:windows:0:0:0:2:2,business-server-protection:3,managed-linux-vm-2gb:1";
  assert.equal((await submit({ config, term: "monthly" })).status, 200);
  const built = delivered.at(-1);
  assert.deepEqual([built.new_computers, built.new_servers, built.setup_total_cents], [2, 2, 59600]);
  assert.equal(built.service_plus_setup_cents, undefined, "workload price is a starting point");
  const before = delivered.length;
  for (const bad of [
    { ...family, homeDevice: "tablet" }, { ...personal, homeDevice: "smartphone" }, { ...family, newDevices: "3" },
    { ...personal, newDevices: "-1" }, { ...family, newDevices: 1 }, { ...family, newDevices: "01" },
    { ...family, newDevices: "1.5" }, { ...family, home_equipment: "{}" }, { ...family, service_plus_setup_cents: 1 },
    { ...personal, quantity: "1" }, { offer: "it-essentials", newDevices: "1" },
    { config: config.replace(":2:2,", ":6:2,"), term: "6" }, { config: config.replace(":2:2,", ":2:4,"), term: "6" },
    { config: config.replace(":2:2,", ":1,"), term: "6" }, { config, term: "6", newServers: "0" },
  ]) assert.equal((await submit(bad)).status, 400, JSON.stringify(bad));
  assert.equal(delivered.length, before);
});

test("coverage guide, plan links and structured offers preserve billing terms", async () => {
  assert.match(await render("/sitemap.xml"), /\/whats-included<\/loc>/);
  for (const term of ["monthly", "6", "12"]) {
    const home = await render("/personal-family?term=" + term);
    const catalog = [...home.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)]
      .map(match => JSON.parse(match[1])).find(item => item["@type"] === "OfferCatalog");
    const family = catalog.itemListElement.find(item => item.name === "Residential Family");
    assert.match(family.itemOffered.description, /Two supported computers/);
    assert.equal(family.priceSpecification.price, {monthly: 99, 6: 564.3, 12: 1069.2}[term]);
    const links = html => [...html.matchAll(/href="([^"]+)"/g)].map(m => new URL(m[1].replaceAll("&amp;", "&"), origin));
    const guide = links(home).find(item => item.pathname === "/whats-included" && item.searchParams.get("plan") === "residential-family");
    assert.equal(guide.searchParams.get("term") || "monthly", term);
    const page = await render(guide.pathname + guide.search);
    const back = links(page).find(item => item.hash === "#residential-family");
    assert.equal(back.searchParams.get("term") || "monthly", term);
    for (const section of ["monitoring", "safer-browsing", "remote-support", "backup-and-restores", "support-banking", "device-limits", "optional-services"]) {
      assert.ok(page.includes('id="' + section + '"'), section);
      assert.ok(links(page).some(item => item.hash === "#" + section));
    }
    assert.match(page, /With 170 already banked, only 10 fit/);
  }
});

test("a new Care month credits unused current minutes only up to the remaining cap", async () => {
  const moduleUrl = source => {
    const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } });
    return "data:text/javascript;base64," + Buffer.from(outputText).toString("base64");
  };
  const billing = moduleUrl(await readFile("lib/launch-offer.ts", "utf8"));
  const catalog = await readFile("lib/service-catalog.ts", "utf8");
  const { monthEndCredit, corePlans } = await import(moduleUrl(catalog.replace('"./launch-offer"', JSON.stringify(billing))));
  const care = corePlans.find(plan => plan.id === "business-care");
  assert.deepEqual([0,170,180].map(bank => monthEndCredit(care, 20, bank)), [20,10,0]);
  assert.equal(monthEndCredit(care, 60, 100), 0);
  assert.equal(monthEndCredit(corePlans.find(plan => plan.id === "business-plus"), 0, 355), 5);
  assert.equal(monthEndCredit(corePlans.find(plan => plan.id === "it-essentials"), 0, 0), 0);
});

test("direct setup counts only new equipment and rejects incompatible selections", async t => {
  const sent = [];
  t.mock.method(globalThis, "fetch", async (_, init) => {
    sent.push(JSON.parse(init.body));
    return Response.json({ ok: true });
  });
  const care = { offer: "business-care", quantity: "5", newComputers: "2" };
  for (const [fields, setup] of [[care, 19800],
    [{ offer: "business-server-protection", quantity: "3", newServers: "1" }, 19900],
    [{ offer: "standalone-managed-file-backup", quantity: "3", newComputers: "0" }, 0]]) {
    assert.equal((await submit(fields)).status, 200);
    assert.equal(sent.at(-1).setup_total_cents, setup);
  }
  for (const extra of [{newComputers: "6"}, {newComputers: "1.5"}, {newComputers: "02"}, {newServers: "0"}, {quantity: ""},
    {engagement: "one-time"}, {service: "cloud"}, {custom: "no"}, {offer: "residential-personal"}]) {
    assert.equal((await submit({ ...care, ...extra })).status, 400);
  }
  assert.equal(sent.length, 3);
});

test("new enrollment counts survive package detail, term selection and customization", async () => {
  const detail = (await render("/packages/business-care?quantity=5&newComputers=2&term=6")).replaceAll("<!-- -->", "").replaceAll("&amp;", "&");
  assert.match(detail, /One-time setup · \$198/);
  assert.match(detail, /Service plus setup to start · \$2,757\.30/);
  for (const prefix of ["/contact?", "/packages/business-care?"]) {
    const links = [...detail.matchAll(/href="([^"]+)"/g)].map(m => m[1]).filter(href => href.startsWith(prefix));
    assert(links.some(href => new URL(href, origin).searchParams.get("newComputers") === "2"), prefix);
  }
  assert.match(detail.replaceAll("%3A", ":"), /business-care:business:5:windows:0:0:0:2:0/);
  assert.match(await render("/packages/business-care?quantity=5&newComputers=6"), /Check the number of new devices/);
});
