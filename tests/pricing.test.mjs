import assert from "node:assert/strict";
import test from "node:test";
import worker from "../dist/server/index.js";
const env = { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } };
const ctx = { waitUntil() {}, passThroughOnException() {} };
const render = async path => { const response = await worker.fetch(new Request("https://randallautomationworks.com" + path), env, ctx); assert.equal(response.status, 200, path); return response.text(); };
test("published pricing is discoverable, explicit and connected to service-specific inquiries", async () => {
  const html = await render("/pricing");
  assert.ok(html.includes('rel="canonical" href="https://randallautomationworks.com/pricing"'));
  assert.equal((html.match(/<h1[ >]/g) ?? []).length, 1);
  for (const rate of ["$95 / hour", "$115 / hour", "$125 / hour", "$150 / hour", "$49", "$99/month", "$299/month", "$499/month", "$25 / device / month", "$149 / server / month", "$179 / month", "$249 / month", "$349", "$599"]) assert.ok(html.includes(rate), rate);
  for (const copy of ["Planned launch packages", "before a subscription begins", "No subscription starts from visiting this page", "$49 minimum monthly backup account charge", "not unlimited or round-the-clock emergency support"]) assert.ok(html.includes(copy), copy);
  for (const key of ["it","ai","cloud","software"]) assert.ok(html.includes('href="/contact?service=' + key + '"'), key);
  assert.ok((await render("/sitemap.xml")).includes("https://randallautomationworks.com/pricing</loc>"));
  for (const path of ["/","/services","/it-services","/ai-services","/cloud-backups","/business-software"]) assert.ok((await render(path)).includes('href="/pricing"'), path);
});
