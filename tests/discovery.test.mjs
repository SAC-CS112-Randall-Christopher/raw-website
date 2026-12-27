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
  for (const path of ["/ai-services", "/insights"]) assert.ok((await render(path)).includes(`href="${route}"`));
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

test("service pages connect visible offers and answers to the same business identity", async () => {
  const homeNodes = schemas(await render("/"));
  const business = homeNodes.find(node => node["@type"] === "Organization");
  for (const slug of ["it-services", "ai-services", "cloud-backups", "business-software", "website-design", "cybersecurity"]) {
    const url = `https://randallautomationworks.com/${slug}`;
    const html = await render(`/${slug}`);
    const nodes = schemas(html);
    const service = nodes.find(node => node["@type"] === "Service");
    const page = nodes.find(node => node["@type"] === "WebPage");
    const faq = nodes.find(node => node["@type"] === "FAQPage");
    const offer = business.hasOfferCatalog.itemListElement.find(item => item.itemOffered.url === url)?.itemOffered;
    assert.equal(service["@id"], offer["@id"], slug);
    assert.equal(service.provider["@id"], business["@id"], slug);
    assert.equal(service.name, offer.name, slug);
    assert.equal(service.mainEntityOfPage["@id"], page["@id"], slug);
    assert.equal(page.mainEntity["@id"], service["@id"], slug);
    assert.equal(page.isPartOf["@id"], "https://randallautomationworks.com/#website", slug);
    assert.ok(text(html).includes(text(service.description)), `${slug}: visible service description`);
    assert.ok(text(html).includes(text(service.name)), `${slug}: visible service name`);
    assert.ok(faq.mainEntity.length >= 3, `${slug}: useful service answers`);
    assert.equal(page.hasPart["@id"], faq["@id"], slug);
    assert.ok(html.includes('id="faq"'), `${slug}: linked visible FAQ section`);
    for (const question of faq.mainEntity) {
      assert.ok(text(html).includes(text(question.name)), question.name);
      assert.ok(text(html).includes(text(question.acceptedAnswer.text)), question.name);
    }
    assert.equal(service.offers, undefined, "No invented price or offer terms");
    assert.equal(service.aggregateRating, undefined, "No invented ratings");
  }
});

test("website design shows the public portfolio and routes visitors to a website inquiry", async () => {
  const path = "/website-design";
  const html = await render(path);
  assert.ok(html.includes(`rel="canonical" href="https://randallautomationworks.com${path}"`));
  assert.match(html, /<h1>I built the website you’re on right now\.<\/h1>/);
  assert.ok(html.includes('href="#jbi-construction-case-study"'));
  const caseStudy = html.match(/<article[^>]+id="jbi-construction-case-study"[^>]*>([\s\S]*?)<\/article>/)?.[1];
  assert.ok(caseStudy?.includes('id="jbi-case-study-heading"'));
  assert.ok(caseStudy.includes('href="/case-studies/jbi-construction.pdf"'));
  assert.ok(caseStudy.includes('href="https://jbiconstructionoc.com/"'));
  assert.ok(caseStudy.includes('href="/contact?service=website&amp;from=website-design"'));
  assert.ok(html.includes('href="/contact?service=website&amp;from=website-design"'));
  for (const image of ["raw", "jbi-construction", "true-to-plan", "connected-frontiers"]) {
    assert.ok(html.includes(`src="/images/website-design/${image}.webp"`), image);
  }
  for (const site of ["https://jbiconstructionoc.com/", "https://truetoplan.com/", "https://connectedfrontiers.com/"]) {
    assert.ok(html.includes(`href="${site}"`), site);
  }
  assert.ok((await render("/sitemap.xml")).includes(`https://randallautomationworks.com${path}</loc>`));
  assert.ok((await render("/contact?service=website")).includes('<option value="website">Website Design</option>'));
  for (const incoming of ["/", "/services"]) {
    const main = (await render(incoming)).match(/<main\b[^>]*>[\s\S]*?<\/main>/)?.[0];
    assert.ok(main?.includes(`href="${path}"`), incoming);
  }
});

test("search guides offer a relevant project inquiry and consistent article metadata", async () => {
  const sitemap = await render("/sitemap.xml");
  for (const [slug, service] of [
    ["ai-assistant-action-approval", "ai"],
    ["ai-automation-for-small-business", "automation"],
    ["workflow-automation-audit-small-business", "automation"],
  ]) {
    const html = await render("/insights/" + slug);
    const article = schemas(html).find(item => item["@type"] === "Article");
    assert.ok(html.includes("<h1>" + article.headline + "</h1>"));
    const entry = sitemap.split("/insights/" + slug + "</loc>")[1].split("</url>")[0];
    assert.ok(entry.includes("<lastmod>" + article.dateModified));
    const href = html.match(/href="(\/contact\?[^"]*engagement=project[^"]*)"/)[1].replaceAll("&amp;", "&");
    const target = new URL(href, "https://randallautomationworks.com");
    assert.equal(target.searchParams.get("service"), service);
    assert.equal(target.hash, "#inquiry");
    assert.ok((await render(target.pathname + target.search)).includes('id="inquiry"'));
  }
  const cyber = await render("/cybersecurity");
  const faq = schemas(cyber).find(item => item["@type"] === "FAQPage").mainEntity;
  for (const question of ["What should a small business protect first?", "Can we start with one concern?"]) {
    assert.ok(cyber.includes("<h3>" + question + "</h3>"));
    assert.ok(faq.some(entry => entry.name === question));
  }
  const demos = await render("/demos");
  for (const id of ["huntress", "fortinet"]) {
    assert.ok(cyber.includes('href="/demos#' + id + '"'));
    assert.ok(demos.includes('id="' + id + '"'));
  }
  assert.match(await render("/it-services"), /href="\/packages\/office-network-care"/);
});

test("Website Design and Cybersecurity are featured services with a focused cybersecurity inquiry", async () => {
  const home = await render("/");
  const grid = home.match(/<div class="raw-service-grid">([\s\S]*?)<\/div>/)?.[1];
  assert.ok(grid);
  assert.equal((grid.match(/class="raw-service"/g) ?? []).length, 6);
  for (const [path, label] of [["/website-design", "Website Design"], ["/cybersecurity", "Cybersecurity"]]) {
    assert.ok(grid.includes(`href="${path}">${label}</a>`));
    const main = (await render("/services")).match(/<main\b[^>]*>[\s\S]*?<\/main>/)?.[0];
    assert.ok(main?.includes(`href="${path}"`));
  }
  const html = await render("/cybersecurity");
  assert.match(html, /sole person responsible for a water utility’s cybersecurity, IT infrastructure, and ongoing maintenance/);
  assert.doesNotMatch(html, /I[’']m Chris Randall/);
  assert.match(html, /Huntress analysts investigate threats on enrolled endpoints around the clock/);
  const endpointCard = html.match(/<h3>Huntress Managed EDR<\/h3>[\s\S]*?<\/a>/)?.[0];
  assert.ok(endpointCard);
  assert.match(endpointCard, /RAW helps confirm which computers are supported, enroll them and agree on who handles follow-up/);
  assert.match(endpointCard, /href="\/contact\?service=cybersecurity"[^>]*>Request endpoint security setup<\/a>/);
  assert.match(html, /<h3>Fortinet FortiGate<\/h3>/);
  assert.match(html, /Discuss your security setup/);
  assert.match(html, /href="\/contact\?service=cybersecurity"/);
  assert.match(html, /rel="canonical" href="https:\/\/randallautomationworks\.com\/cybersecurity"/);
  assert.match(await render("/contact?service=cybersecurity"), /<option value="cybersecurity">Cybersecurity<\/option>/);
  assert.match(await render("/sitemap.xml"), /<loc>https:\/\/randallautomationworks\.com\/cybersecurity<\/loc>/);
});

test("backup tools and Level appear with their relevant services", async () => {
  const cloud = await render("/cloud-backups");
  assert.match(cloud, /<h1>Be ready to get your data back\.<\/h1>/);
  assert.match(cloud, /Veeam Backup &amp; Replication/);
  assert.match(cloud, /Veeam Data Cloud Vault/);
  assert.match(cloud, /Backblaze B2 Cloud Storage/);
  assert.match(cloud, /href="\/contact\?service=cloud"/);
  assert.ok(cloud.includes('href="https://www.backblaze.com/cloud-storage/integrations/veeam"'));

  const it = await render("/it-services");
  assert.match(it, /<h1>IT support that keeps your team working\.<\/h1>/);
  assert.match(it, /Level remote monitoring and management/);
  assert.match(it, /which devices can be accessed, when remote access can be used, and who handles alerts/);
  assert.match(it, /href="\/contact\?service=it"/);
});

test("general answers, about page and contact page have accurate page identities", async () => {
  const html = await render("/frequently-asked-questions");
  const faq = schemas(html).find(node => node["@type"] === "FAQPage");
  assert.ok(faq.mainEntity.length >= 8);
  for (const question of faq.mainEntity) {
    assert.ok(text(html).includes(text(question.name)), question.name);
    assert.ok(text(html).includes(text(question.acceptedAnswer.text)), question.name);
  }
  const about = schemas(await render("/about")).find(node => node["@type"] === "AboutPage");
  assert.equal(about.about["@id"], "https://randallautomationworks.com/about#chris-randall");
  const contactHtml = await render("/contact?service=it&from=review");
  const contact = schemas(contactHtml).find(node => node["@type"] === "ContactPage");
  assert.equal(contact.url, "https://randallautomationworks.com/contact");
  assert.ok(contactHtml.includes('rel="canonical" href="https://randallautomationworks.com/contact"'));
});

test("company identity links are visible and do not introduce unverified business details", async () => {
  const html = await render("/");
  const business = schemas(html).find(node => node["@type"] === "Organization");
  assert.equal(business.alternateName, "RAW");
  assert.deepEqual(business.areaServed, ["United States", "Austin, Colorado", "Cedaredge, Colorado", "Clifton, Colorado", "Delta, Colorado", "Fruita, Colorado", "Fruitvale, Colorado", "Grand Junction, Colorado", "Gunnison, Colorado", "Hotchkiss, Colorado", "Montrose, Colorado", "Mountain Village, Colorado", "Olathe, Colorado", "Orchard City, Colorado", "Orchard Mesa, Colorado", "Ouray, Colorado", "Palisade, Colorado", "Paonia, Colorado", "Redlands, Colorado", "Ridgway, Colorado", "Telluride, Colorado", "Western Colorado"]);
  assert.equal(business.sameAs.length, 3);
  for (const url of business.sameAs) assert.ok(html.includes(`href="${url.replaceAll("&", "&amp;")}"`), url);
  assert.ok(business.sameAs.includes("https://www.linkedin.com/company/randall-automation-works/"));
  assert.ok(business.sameAs.includes("https://www.facebook.com/profile.php?id=61596442131168"));
  assert.ok(business.sameAs.includes("https://x.com/RandallAutoRAW"));
  for (const field of ["address", "openingHours", "openingHoursSpecification", "aggregateRating", "review", "taxID"]) assert.equal(business[field], undefined, field);
});

test("reports remote and physical work in their respective service areas", async () => {
  const areas = schemas(await render("/service-area")).find(node => node["@graph"])["@graph"];
  const remote = areas.find(service => service.url.endsWith("#remote"));
  const onSite = areas.find(service => service.url.endsWith("#on-site"));
  assert.deepEqual(remote.areaServed, ["United States"]);
  assert.ok(onSite.areaServed.includes("Western Colorado"));
  assert.ok(onSite.areaServed.includes("Montrose, Colorado"));
  assert.ok(!onSite.areaServed.includes("United States"));

  const website = schemas(await render("/website-design")).find(node => node["@type"] === "Service");
  assert.deepEqual(website.areaServed, remote.areaServed);
  const it = schemas(await render("/it-services")).find(node => node["@type"] === "Service");
  assert.deepEqual(it.areaServed, [...remote.areaServed, ...onSite.areaServed]);
});

test("public discovery permits useful previews while review-only demos remain noindex", async () => {
  for (const path of ["/", "/it-services", "/ai-services", "/cloud-backups", "/business-software", "/website-design", "/frequently-asked-questions"]) {
    const html = await render(path);
    const robots = html.match(/<meta name="robots" content="([^"]+)"/)?.[1];
    assert.match(robots, /max-image-preview:large/, path);
    assert.match(robots, /max-snippet:-1/, path);
    assert.doesNotMatch(robots, /noindex|nosnippet/, path);
  }
  const demo = await render("/demo-portal");
  assert.match(demo, /<meta name="robots" content="noindex, follow"/);
  const robots = await render("/robots.txt");
  assert.match(robots, /User-Agent: \*/i);
  assert.match(robots, /Allow: \//i);
  assert.match(robots, /Disallow: \/admin\//i);
  assert.doesNotMatch(robots, /OAI-SearchBot|GPTBot|Google-Extended/);
});

test("Microsoft 365 offboarding guide reflects approved access and is reachable from the related guide", async () => {
  const route = "/insights/microsoft-365-employee-offboarding-checklist";
  const html = await render(route);
  const article = schemas(html).find(node => node["@type"] === "Article");
  assert.equal(article.datePublished, "2026-12-13");
  assert.equal(article.mainEntityOfPage, `https://randallautomationworks.com${route}`);
  assert.match(html, /Synthetic example, not a client result/);
  assert.match(html, /retention policy/);
  for (const link of ["/it-services", "/contact?service=it", "/insights/business-email-domain-handoff-checklist"]) assert.ok(html.includes(`href="${link}"`));
  for (const page of ["/insights", "/insights/business-email-domain-handoff-checklist"]) assert.ok((await render(page)).includes(`href="${route}"`));
});

test("external sharing checklist has canonical Article metadata and two incoming links", async () => {
  const route = "/insights/external-file-sharing-checklist";
  const html = await render(route);
  const article = schemas(html).find(node => node["@type"] === "Article");
  assert.equal(article.datePublished, "2026-12-20");
  assert.equal(article.mainEntityOfPage, `https://randallautomationworks.com${route}`);
  assert.match(html, /https:\/\/randallautomationworks\.com\/insights\/external-file-sharing-checklist/);
  assert.match(html, /another authorized test identity/);
  assert.match(html, /support\.google\.com\/drive/);
  assert.match(html, /learn\.microsoft\.com\/sharepoint/);
  for (const page of ["/insights", "/insights/microsoft-365-employee-offboarding-checklist"]) assert.ok((await render(page)).includes(`href="${route}"`));
});

test("guest Wi-Fi checklist has Article metadata, evidence and useful incoming links", async () => {
  const route = "/insights/business-guest-wifi-checklist";
  const html = await render(route);
  const article = schemas(html).find(node => node["@type"] === "Article");
  assert.equal(article.datePublished, "2026-12-27");
  assert.equal(article.mainEntityOfPage, `https://randallautomationworks.com${route}`);
  assert.match(html, /Synthetic example/);
  assert.match(html, /ftc\.gov\/business-guidance/);
  assert.ok(html.includes('href="/it-services"'));
  for (const page of ["/insights", "/insights/external-file-sharing-checklist"]) assert.ok((await render(page)).includes(`href="${route}"`));
});
