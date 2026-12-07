import assert from "node:assert/strict";
import test from "node:test";
import worker from "../dist/server/index.js";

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
  assert.equal(catalog.itemListElement.length, offers.length);
  for (const [id, label,, display, amount, minimum] of offers) {
    const offer = catalog.itemListElement.find(item => item.url === origin + "/packages/" + id);
    const price = offer.priceSpecification;
    assert.equal(offer.name, label);
    assert.equal(price[display.startsWith("From ") ? "minPrice" : "price"], amount);
    assert.equal(price.priceCurrency, "USD");
    assert.equal(price.eligibleQuantity?.minValue ?? 1, minimum);
    assert.ok(html.includes(display), display);
  }

  for (const rate of ["$95 / hour","$115 / hour","$125 / hour","$150 / hour","$49","From $89","From $149","From $199","From $129","From $125","From $79","From $99","From $119","From $159","From $249","From $349","From $599","$149 / server / month","$179 / month","$249 / month","$195/month minimum","$78/month minimum","$773/month","$598/month","$1,148/month"]) {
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
    const result = await submit({ ...query, quantity: String(minimum), price: "$0", _next: "https://example.invalid" });
    assert.deepEqual(await result.json(), { ok: true });
    const payload = captured.at(-1);
    assert.equal(payload.package, label);
    assert.equal(payload.package_id, id);
    assert.equal(payload.service_id, service);
    assert.equal(payload.engagement_id, "ongoing");
    assert.equal(payload.published_price_basis, price);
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
  for (const [id, storage] of [["it-essentials", "500 GB"], ["business-care", "2 TB"], ["business-plus", "5 TB"]]) {
    const html = await render("/packages/" + id);
    assert.match(html, /Security included/);
    assert.ok(html.includes(storage));
    if (id !== "it-essentials") assert.match(html, /Banked time never expires/);
    else assert.doesNotMatch(html, /Banked time never expires/);
  }
});

test("coverage links keep package, scope and location while choosing a delivery preference", async t => {
  const preselected = { location: "Outside Colorado", quantity: "5", custom: "yes" };
  const packageQuery = new URLSearchParams({ ...preselected, offer: "business-plus", delivery: "remote" });
  const packageHtml = await render("/packages/business-care?" + packageQuery);
  const coverageHref = packageHtml.match(/href="(\/service-area\?[^"]+)"/)?.[1];
  assert.ok(coverageHref);
  const context = { ...preselected, offer: "business-care", service: "it", engagement: "ongoing", delivery: "remote" };
  const coverage = new URL(coverageHref.replaceAll("&amp;", "&"), origin);
  assert.deepEqual(Object.fromEntries(coverage.searchParams), context);
  const directHref = packageHtml.replaceAll("<!-- -->", "").match(/href="(\/contact\?[^"]+)"[^>]*>Ask about Business Care/)?.[1];
  assert.ok(directHref);
  assert.deepEqual(Object.fromEntries(new URL(directHref.replaceAll("&amp;", "&"), origin).searchParams), context);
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
