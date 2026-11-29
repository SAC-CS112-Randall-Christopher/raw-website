import assert from "node:assert/strict";
import test from "node:test";

const { default: worker } = await import("../dist/server/index.js");
const env = { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } };
const ctx = { waitUntil() {}, passThroughOnException() {} };
const render = async path => {
  const response = await worker.fetch(new Request(`http://localhost${path}`), env, ctx);
  assert.equal(response.status, 200, path);
  return response.text();
};
const schemas = html => [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map(m => JSON.parse(m[1]));
const text = html => html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "").replace(/<[^>]+>/g, " ").replace(/&(?:amp|quot|#x27);/g, " ").replace(/[^\p{L}\p{N}]+/gu, " ").toLowerCase().trim();

test("retired product routes redirect only safe requests to the relevant new product page", async () => {
  for (const path of ["/raw-workspace", "/raw-workspace/demo"]) {
    for (const method of ["GET", "HEAD"]) {
      const response = await worker.fetch(new Request(`https://randallautomationworks.com${path}?email=private`, {method}), env, ctx);
      assert.equal(response.status, 308);
      assert.equal(response.headers.get("Location"), "https://connectedfrontiers.com/platform/");
    }
    const response = await worker.fetch(new Request(`https://randallautomationworks.com${path}`, {method:"POST",body:"private"}), env, ctx);
    assert.equal(response.status, 405);
    assert.equal(response.headers.get("Location"), null);
  }
  assert.equal((await worker.fetch(new Request("https://randallautomationworks.com/raw-workspace-unrelated"),env,ctx)).status,404);
});

test("FAQ structured answers are exactly supported by visible article text", async () => {
  for (const slug of ["ai-automation-consultant-small-business", "workflow-automation-audit-small-business", "ai-automation-for-small-business"]) {
    const html = await render(`/insights/${slug}`);
    const faq = schemas(html).find(node => node["@type"] === "FAQPage");
    assert.ok(faq?.mainEntity.length);
    for (const question of faq.mainEntity) {
      assert.ok(text(html).includes(text(question.name)), question.name);
      assert.ok(text(html).includes(text(question.acceptedAnswer.text)), question.name);
    }
  }
});

test("brand and website identities stay connected without exposing private routes", async () => {
  const nodes = schemas(await render("/"));
  const website = nodes.find(node => node["@type"] === "WebSite");
  assert.equal(website.publisher["@id"], "https://randallautomationworks.com/#business");
  assert.equal(website["@id"], "https://randallautomationworks.com/#website");
  const sitemap = await render("/sitemap.xml");
  assert.doesNotMatch(sitemap, /\/raw-workspace/);
  assert.match(sitemap, /\/insights\/ai-assistant-action-approval<\/loc>/);
  assert.doesNotMatch(sitemap, /\/admin\//);
});

test("pilot acceptance guide keeps synthetic results bounded and has discovery links", async () => {
  const route = "/insights/ai-assistant-pilot-acceptance-tests";
  const html = await render(route);
  const article = schemas(html).find(node => node["@type"] === "Article");
  assert.equal(article.datePublished, "2026-11-15");
  assert.equal(article.dateModified, "2026-11-15");
  assert.equal(article.mainEntityOfPage, `https://randallautomationworks.com${route}`);
  assert.match(html, /synthetic worked example/);
  assert.match(html, /a RAW benchmark/);
  assert.match(html, /not a recommended sample size/);
  assert.match(html, /mark it as exposed/);
  assert.doesNotMatch(html, /RAW Business Workspace|href="\/raw-workspace/);
  assert.ok(html.includes('href="https://airc.nist.gov/airmf-resources/playbook/measure/"'));
  assert.ok(html.includes('href="https://developers.openai.com/api/docs/guides/evaluation-best-practices"'));
  for (const path of ["/services", "/contact", "https://connectedfrontiers.com/platform/", "/insights/ai-integration-readiness-checklist", "/insights/ai-assistant-action-approval"]) assert.ok(html.includes(`href="${path}"`));
  for (const path of ["/services", "/insights"]) assert.ok((await render(path)).includes(`href="${route}"`));
});

test("offline inspection guide has verified entry points and bounded synthetic results", async () => {
  const path = "/insights/offline-field-inspection-sync-checklist";
  const html = await render(path);
  const article = schemas(html).find(node => node["@type"] === "Article");
  assert.equal(article.datePublished, "2026-11-22");
  assert.equal(article.dateModified, "2026-11-22");
  assert.equal(article.mainEntityOfPage, `https://randallautomationworks.com${path}`);
  assert.match(html, /Synthetic worked example/);
  assert.match(html, /An Outbox entry is not a server receipt/);
  assert.match(html, /TEST-041/);
  for (const link of ["/gis-and-field-operations", "/gis-modernization", "/insights/ai-integration-readiness-checklist", "https://doc.arcgis.com/en/field-maps/11.4/prepare-maps/prepare-maps-for-download.htm", "https://doc.esri.com/en/arcgis-survey123/latest/capture/field-app/submitsurveyresults.html"]) assert.ok(html.includes(`href="${link}"`));
  for (const link of ["/insights", "/gis-and-field-operations"]) assert.ok((await render(link)).includes(`href="${path}"`));
});

test("quote-to-job guide preserves accepted scope and is discoverable from the buyer journey", async () => {
  const route = "/insights/quote-to-job-handoff-checklist";
  const html = await render(route);
  const article = schemas(html).find(node => node["@type"] === "Article");
  const sitemap = await render("/sitemap.xml");
  assert.equal(article.mainEntityOfPage, `https://randallautomationworks.com${route}`);
  assert.ok(html.includes(`rel="canonical" href="https://randallautomationworks.com${route}"`));
  assert.doesNotMatch(html, /noindex/);
  assert.equal((html.match(/<h1[ >]/g) ?? []).length, 1);
  assert.match(html, /Fictional example/);
  assert.match(html, /no second job/);
  assert.match(html, /no silent overwrite/i);
  assert.ok(html.includes('href="/contact?service=automation&amp;from=small-business"'));
  assert.ok((await render("/insights")).includes(`href="${route}"`));
  assert.ok((await render("/small-businesses")).includes(`href="${route}"`));
  assert.ok(sitemap.includes(`https://randallautomationworks.com${route}</loc>`));
});
