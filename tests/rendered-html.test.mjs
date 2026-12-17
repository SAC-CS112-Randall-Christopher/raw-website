import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";

const publishedRouteCount = 58;
const productionTitle = /<title>Small Business IT, AI &amp; Cybersecurity \| RAW<\/title>/i;
const developmentPreviewMeta = /<meta(?=[^>]*\bname=["']codex-preview["'])[^>]*>/i;
const productionCanonical = /<link(?=[^>]*\brel=["']canonical["'])(?=[^>]*\bhref=["']https:\/\/randallautomationworks\.com\/?["'])[^>]*>/i;

test("public analytics permits GA4 and Cloudflare while excluding advertising hosts", async () => {
  const { default: worker } = await import("../dist/server/index.js");
  const origin = "https://randallautomationworks.com";
  const context = { waitUntil() {} };
  const response = await worker.fetch(new Request(origin + "/contact"), {}, context);
  const policy = response.headers.get("Content-Security-Policy");
  assert.equal(response.status, 200);
  assert.match(policy, /connect-src[^;]+https:\/\/\*\.google-analytics\.com/);
  assert.match(policy, /connect-src[^;]+https:\/\/cloudflareinsights\.com/);
  assert.match(policy, /img-src[^;]+https:\/\/\*\.google-analytics\.com/);
  assert.doesNotMatch(policy, /doubleclick|googlesyndication|googleadservices/);
  await response.body?.cancel();
  const privatePage = await worker.fetch(new Request(origin + "/owner/analytics"), {}, context);
  assert.match(privatePage.headers.get("Content-Security-Policy"), /default-src 'none'/);
  await privatePage.body?.cancel();
});

test("Demos hosts click-to-play vendor videos with direct fallbacks and scoped framing", async () => {
  const { default: worker } = await import("../dist/server/index.js");
  const origin = "https://randallautomationworks.com";
  const context = { waitUntil() {} };
  const [response, home] = await Promise.all([
    worker.fetch(new Request(origin + "/demos"), {}, context),
    renderReviewPage("/"),
  ]);
  assert.equal(response.status, 200);
  assert.match(response.headers.get("Content-Security-Policy"), /frame-src https:\/\/www\.youtube-nocookie\.com(?:;|$)/);
  const html = await response.text();
  assert.match(html, /<h1[^>]*>Demos<\/h1>/);
  assert.equal(canonicalUrl(html), origin + "/demos");
  assert.match(home, /<nav[^>]*aria-label="Primary navigation"[\s\S]*?href="\/demos"[^>]*>Demos<\/a>[\s\S]*?<\/nav>/);
  assert.equal((html.match(/class="demo-play"/g) ?? []).length, 4);
  assert.doesNotMatch(html, /<iframe\b|<link[^>]*youtube-nocookie|<img[^>]*ytimg/);
  for (const id of ["FiGnykYVkQE", "D-64xfl4b18", "TMtvQD1nUS4", "1yBEK7Eb_i8"]) {
    assert.ok(html.includes(`href="https://www.youtube.com/watch?v=${id}`), id);
  }
  assert.match(html, /href="https:\/\/tour\.huntress\.com\/share\/stut8x6fkiyn"/);
  const contact = await worker.fetch(new Request(origin + "/contact"), {}, context);
  assert.doesNotMatch(contact.headers.get("Content-Security-Policy"), /youtube-nocookie/);
  await contact.body?.cancel();
});

test("serves the current RAW favicon through explicit and default icon URLs", async () => {
  const html = await renderReviewPage("/");
  for (const [rel, asset] of [
    ["icon", "favicon-192.png"],
    ["shortcut icon", "favicon.ico"],
    ["apple-touch-icon", "apple-touch-icon.png"],
  ]) {
    const link = html.match(new RegExp('<link\\b(?=[^>]*\\brel="' + rel + '")(?=[^>]*\\bhref="https://randallautomationworks\\.com/' + asset.replace(".", "\\.") + '")[^>]*>'));
    assert.ok(link, rel);
    const bytes = await readFile(new URL("../dist/client/" + asset, import.meta.url));
    if (asset.endsWith(".png")) {
      const size = asset === "favicon-192.png" ? 192 : 180;
      assert.equal(bytes.readUInt32BE(16), size);
      assert.equal(bytes.readUInt32BE(20), size);
    } else {
      assert.equal(bytes.readUInt16LE(2), 1);
      assert.equal(bytes.readUInt16LE(4), 4);
    }
  }
  assert.doesNotMatch(html, /rel="icon"[^>]+raw-favicon-32\.png/);
});

test("shows trusted providers with their actual relationship, artwork and service links", async () => {
  const [page, home, sitemap] = await Promise.all(
    ["/partners", "/", "/sitemap.xml"].map(renderReviewPage),
  );
  const main = page.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1];
  assert.ok(main);
  assert.match(main, /<h1>Trusted partners<\/h1>/);
  assert.match(main, /<ul class="partners-list" role="list"/);

  const cards = main.match(/<li class="partner-profile">[\s\S]*?<\/li>/g);
  const expected = [
    ["DigitalOcean", "Registered Channel Partner", "digitalocean.png", "/cloud-backups"],
    ["Google Cloud", "Member of the Google Cloud Partner Network", null, "/microsoft-365-google-workspace#google-workspace"],
    ["Microsoft", "Member of the Microsoft AI Cloud Partner Program", null, "/microsoft-365-google-workspace#microsoft-365"],
    ["Pax8", "Cloud software distributor", null, "https://app.pax8.com/public/storefronts/randallautomationworkscom"],
    ["Veeam", "Member of the Veeam Value-Added Reseller program and the Veeam Cloud &amp; Service Provider program", "veeam.png", "/cloud-backups"],
    ["Backblaze", "Backblaze B2 Cloud Storage MSP", "backblaze.png", "/cloud-backups"],
    ["Level.io", "Level Affiliate", "level.png", "/it-services"],
    ["Huntress", "Huntress MSP Partner", "huntress.png", "/cybersecurity"],
    ["Fortinet", "Fortinet Engage Advocate Partner · Integrator", "fortinet.png", "/cybersecurity"],
  ];
  assert.equal(cards?.length, expected.length);
  for (const [index, [name, relationship, image, href]] of expected.entries()) {
    const card = cards[index];
    const heading = card.match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/)?.[1];
    assert.ok(heading?.includes(name), name);
    assert.ok(card.includes(relationship), relationship);
    assert.ok(card.includes('href="' + href + '"'), href);
    if (image) {
      assert.ok(card.includes('src="/partners/' + image + '"'), image);
      const bytes = await readFile(new URL("../dist/client/partners/" + image, import.meta.url));
      assert.equal(bytes.subarray(1, 4).toString(), "PNG");
    } else {
      assert.doesNotMatch(card, /<img\b/);
    }
  }

  assert.match(main, /RAW sets up Huntress Managed EDR for supported business computers/);
  assert.doesNotMatch(main, /pilot in preparation|preparing a pilot of Huntress/);
  assert.match(main, /<a\b[^>]*\bhref="\/contact"[^>]*>Talk to Chris<\/a>/);
  assert.ok(main.includes("Fortinet® and FortiGate® are trademarks of Fortinet, Inc."));
  assert.ok(main.includes("Veeam is a registered trademark of Veeam Software."));
  assert.equal(canonicalUrl(page), "https://randallautomationworks.com/partners");
  assert.match(home, /href="\/partners">Trusted partners<\/a>/);
  assert.match(sitemap, /https:\/\/randallautomationworks\.com\/partners<\/loc>/);
});


test("renders all published partner slides with text, individually downloadable assets and the original archive", async () => {
  const [gallery, partners, sitemap] = await Promise.all(
    ["/partner-graphics", "/partners", "/sitemap.xml"].map(renderReviewPage),
  );
  assert.match(gallery, /<h1>Partner graphics<\/h1>/);
  assert.equal(metaContent(gallery, "robots"), "noindex, follow");
  assert.equal(canonicalUrl(gallery), "https://randallautomationworks.com/partner-graphics");
  assert.doesNotMatch(partners, /Partner graphics|partner-graphics|partner-series|partner-slide/);
  assert.doesNotMatch(sitemap, /https:\/\/randallautomationworks\.com\/partner-graphics<\/loc>/);
  const panels = gallery.match(/<details class="partner-series">[\s\S]*?<\/details>/g) ?? [];
  const folders = ["DigitalOcean", "Google-Cloud", "Fortinet", "Veeam", "Backblaze", "Huntress"];
  assert.equal(panels.length, folders.length);
  assert.match(gallery, /Download all 24 graphics \(ZIP\)/);
  assert.match(panels.at(-1), /In a controlled RAW lab exercise/);
  assert.doesNotMatch(panels.at(-1), /pilot|Official Huntress Partner/i);
  const files = ["01-What-it-offers.png", "02-What-stands-out.png", "03-Small-business-example.png", "04-How-it-fits-with-RAW.png"];
  for (const [position, panel] of panels.entries()) {
    const summary = panel.match(/<summary>([\s\S]*?)<\/summary>/)?.[1];
    assert.ok(summary?.includes(folders[position].replaceAll("-", " ")));
    assert.doesNotMatch(summary, /<img\b/);
    const slides = panel.match(/<figure class="partner-slide">[\s\S]*?<\/figure>/g) ?? [];
    assert.equal(slides.length, 4);
    for (const [index, slide] of slides.entries()) {
      const asset = "affiliate-kit/partner-graphics/" + folders[position] + "/" + files[index];
      assert.ok(slide.includes('src="/' + asset + '"'), asset);
      assert.match(slide, /<img[^>]*alt="[^"]{50,}"[^>]*>/);
      assert.match(slide, /<figcaption>[\s\S]*<h2>[^<]+<\/h2>[\s\S]*<dl>[\s\S]*<dt>[^<]+<\/dt><dd>[^<]+<\/dd>/);
      assert.ok(slide.includes('href="/' + asset + '"'), asset);
      assert.ok(slide.includes('download="' + folders[position] + "-" + files[index] + '"'), asset);
      const bytes = await readFile(new URL("../dist/client/" + asset, import.meta.url));
      assert.equal(bytes.subarray(1, 4).toString(), "PNG");
      assert.equal(bytes.readUInt32BE(16), 1280);
      assert.equal(bytes.readUInt32BE(20), 720);
      assert.deepEqual(bytes, await readFile(new URL("../public/" + asset, import.meta.url)));
    }
  }
  const archive = "affiliate-kit/partner-graphics/RAW-Partner-Marketing-Graphics.zip";
  assert.match(gallery, /<a(?=[^>]*href="\/affiliate-kit\/partner-graphics\/RAW-Partner-Marketing-Graphics\.zip")(?=[^>]*download="")[^>]*>/);
  const archiveBytes = await readFile(new URL("../dist/client/" + archive, import.meta.url));
  assert.equal(archiveBytes.readUInt32LE(0), 0x04034b50);
  for (const folder of folders) {
    for (const file of files) {
      const entry = folder + "/" + file;
      assert.ok(archiveBytes.includes(Buffer.from(entry)), entry);
    }
  }
  assert.deepEqual(archiveBytes, await readFile(new URL("../public/" + archive, import.meta.url)));
});

test("shows the founder's verified credentials on About with their original badges and verification links", async () => {
  const [about, partners] = await Promise.all(["/about", "/partners"].map(renderReviewPage));
  const credentials = about.match(/<section\b[^>]*\bid="credentials"[^>]*>[\s\S]*?<\/section>/)?.[0];
  assert.ok(credentials);
  assert.match(about, /href="#credentials">Credentials<\/a>/);
  assert.match(credentials, />Credentials<\/h2>/);
  assert.match(credentials, /Professional credentials earned by Christopher Randall/);
  const cards = credentials.match(/<li\b[^>]*\bclass="plain-card credential-card"[^>]*>[\s\S]*?<\/li>/g);
  const expected = [
    ["OpenAI Consultative Solutions Practitioner", "openai-consultative-solutions-practitioner", "c7951411-d846-429a-974a-1008d621bfcf"],
    ["OpenAI Technical Practitioner", "openai-technical-practitioner", "8a22e1b8-76c7-4912-99e8-542c1b58628d"],
    ["ChatGPT Solutions Practitioner", "chatgpt-solutions-practitioner", "a855d53b-023f-48ac-bfc8-c776272706cd"],
    ["ChatGPT Deployment Practitioner", "chatgpt-deployment-practitioner", "a8a6270e-e38e-4cd7-962f-441795d5a0ec"],
  ];
  assert.equal(cards?.length, expected.length);
  for (const [index, [title, badge, verificationId]] of expected.entries()) {
    const card = cards[index];
    assert.ok(card.includes("<h3>" + title + "</h3>"), title);
    assert.match(card, /<p>OpenAI Partner Network<\/p>/);
    assert.match(card, /<time dateTime="2026-12-09">Dec 9, 2026<\/time>/i);
    assert.match(card, /<time dateTime="2027-12-09">Dec 9, 2027<\/time>/i);
    assert.ok(card.includes('href="https://oaipartnernetwork.credential.net/' + verificationId + '"'), title);
    assert.ok(card.includes('aria-label="Verify credential for ' + title + '"'), title);
    assert.ok(card.includes('src="/credentials/' + badge + '.png"'), badge);
    const artwork = await readFile(new URL("../dist/client/credentials/" + badge + ".png", import.meta.url));
    assert.equal(artwork.subarray(1, 4).toString(), "PNG");
  }
  assert.doesNotMatch(partners, /OpenAI Consultative Solutions Practitioner|oaipartnernetwork\.credential\.net/);
});

test("renders production branding without staging metadata", async () => {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  const response = await worker.fetch(
    new Request("http://localhost/", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );

  assert.equal(response.status, 200);
  assert.match(
    response.headers.get("content-type") ?? "",
    /^text\/html\b/i,
  );
  const html = await response.text();
  assert.match(html, productionTitle);
  assert.match(html, productionCanonical);
  const headline = html.match(/<h1[^>]*>(.*?)<\/h1>/)?.[1].replace(/<[^>]+>/g, "");
  assert.equal(headline, "Small-town service. Big-business standards.");
  assert.doesNotMatch(html, /raw-copper-brand\.jpg|raw-brand-art/);
  assert.match(html, /Connected Frontiers/);
  assert.match(html, /<meta name="viewport" content="width=device-width, initial-scale=1"/);
  assert.doesNotMatch(html, /RAW Business Workspace|RAW Workspace|RAW Harness/);
  for (const path of ["/it-services", "/ai-services", "/cloud-backups", "/business-software"]) assert.ok(html.includes(`href="${path}"`));
  const nav = html.match(/<nav class="desktop-nav"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
  assert.ok(nav);
  const navPaths = ["/it-services", "/pricing#monthly-it-care", "/services", "/pricing", "/demos", "/service-area", "/about", "/contact"];
  const portal = "https://app.connectedfrontiers.com/portal";
  const enabled = process.env.NEXT_PUBLIC_RAW_CUSTOMER_PORTAL_ENABLED === "true";
  if (enabled) navPaths.push(portal);
  const mobile = html.match(/<nav aria-label="Mobile navigation"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
  const contact = await renderReviewPage("/contact");
  const clientHelp = contact.match(/id="existing-client-help"([\s\S]*?)<\/aside>/)?.[1];
  const footer = html.match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/)?.[1];
  for (const area of [nav, mobile, clientHelp, footer]) {
    assert.ok(area);
    assert.equal(area.includes('href="' + portal + '">Customer portal</a>'), enabled);
  }
  assert.ok(clientHelp.includes("Use the support method and hours in your agreement"));
  assert.equal((nav.match(/<a /g) ?? []).length, navPaths.length);
  for (const path of navPaths) assert.ok(nav.includes(`href="${path}"`));
  assert.match(html, /href="\/responsible-ai-and-security"/i);
  assert.match(html, /free 30-minute consultation/i);
  assert.match(html, /paid assessment/i);
  assert.doesNotMatch(html, /AI agents \+ RAG|solution-fit-card/i);
  const mainText = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)[1]
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<[^>]+>/g, " ").trim();
  assert.ok(mainText.split(/\s+/).length < 700, "Homepage stays concise");
  assert.doesNotMatch(html, developmentPreviewMeta);
});

test("leads Services with everyday needs while preserving founder expertise", async () => {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("capability-test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);
  const env = { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } };
  const ctx = { waitUntil() {}, passThroughOnException() {} };

  const [servicesResponse, aboutResponse] = await Promise.all([
    worker.fetch(new Request("http://localhost/services", { headers: { accept: "text/html" } }), env, ctx),
    worker.fetch(new Request("http://localhost/about", { headers: { accept: "text/html" } }), env, ctx),
  ]);
  const services = await servicesResponse.text();
  const about = await aboutResponse.text();

  assert.equal(servicesResponse.status, 200);
  assert.equal(aboutResponse.status, 200);
  for (const path of ["/it-services", "/ai-services", "/cloud-backups", "/business-software"]) assert.ok(services.includes(`href="${path}"`));
  assert.match(services, /computers, printers, Wi-Fi, networks and business email/i);
  assert.match(services, /Microsoft 365/);
  assert.match(services, /Google Workspace/);
  assert.match(services, /Three ways to work with RAW/);
  assert.match(services, /Serving small businesses remotely across the United States/);
  assert.match(about, /Python, C#, SQL/i);
  assert.match(about, /JSON, APIs and SDKs/i);
});

test("publishes production robots and sitemap URLs", async () => {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("seo-test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);
  const env = {
    ASSETS: {
      fetch: async () => new Response("Not found", { status: 404 }),
    },
  };
  const ctx = {
    waitUntil() {},
    passThroughOnException() {},
  };

  const robotsResponse = await worker.fetch(new Request("http://localhost/robots.txt"), env, ctx);
  const sitemapResponse = await worker.fetch(new Request("http://localhost/sitemap.xml"), env, ctx);
  const robots = await robotsResponse.text();
  const sitemap = await sitemapResponse.text();

  assert.equal(robotsResponse.status, 200);
  assert.equal(sitemapResponse.status, 200);
  assert.match(robots, /https:\/\/randallautomationworks\.com\/sitemap\.xml/i);
  assert.match(sitemap, /https:\/\/randallautomationworks\.com\/utilities-and-special-districts/i);
  assert.match(sitemap, /https:\/\/randallautomationworks\.com\/workflow-automation-examples/i);
  assert.doesNotMatch(sitemap, /https:\/\/randallautomationworks\.com\/expertise/i);
  assert.match(sitemap, /https:\/\/randallautomationworks\.com\/about/i);
  assert.match(sitemap, /https:\/\/randallautomationworks\.com\/local-ai-deployments/i);
  assert.match(sitemap, /https:\/\/randallautomationworks\.com\/hosted-ai-deployments/i);
  assert.match(sitemap, /https:\/\/randallautomationworks\.com\/insights<\/loc>/i);
  assert.match(sitemap, /https:\/\/randallautomationworks\.com\/insights\/first-ai-automation-project/i);
  assert.doesNotMatch(`${robots}\n${sitemap}`, /\.invalid/i);
});

test("publishes generalized workflow examples and founder expertise", async () => {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("credibility-test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);
  const env = { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } };
  const ctx = { waitUntil() {}, passThroughOnException() {} };

  const [examplesResponse, aboutResponse] = await Promise.all([
    worker.fetch(new Request("http://localhost/workflow-automation-examples", { headers: { accept: "text/html" } }), env, ctx),
    worker.fetch(new Request("http://localhost/about", { headers: { accept: "text/html" } }), env, ctx),
  ]);
  const examples = await examplesResponse.text();
  const about = await aboutResponse.text();

  assert.equal(examplesResponse.status, 200);
  assert.equal(aboutResponse.status, 200);
  assert.match(examples, /Recurring customer-notification lists/i);
  for (const label of ["Illustrative IT setup", "Illustrative recovery check", "Illustrative security review", "Published website work", "RAW-owned software examples"]) assert.ok(examples.includes(label), label);
  assert.match(examples, /Asset and business-data reconciliation/i);
  assert.match(examples, /published client work and RAW product sites are labeled/i);
  assert.match(about, /Python/i);
  assert.match(about, /SQL, JSON, APIs and SDKs/i);
  assert.match(about, /GIS, assets and field operations/i);
  assert.match(about, /growing family/i);
  assert.match(about, /roots in Montrose, Colorado/i);
  assert.match(about, /plumbing, office administration, accounts payable and receivable, project management/i);
  assert.match(about, /bartending and serving/i);
  assert.doesNotMatch(about, /href="\/expertise"/);
  for (const path of ["/expertise", "/expertise/"]) {
    for (const method of ["GET", "HEAD"]) {
      let response = await worker.fetch(new Request(`http://localhost${path}`, {method}), env, ctx);
      assert.equal(response.status, 308, `${method} ${path}`);
      // The framework normalizes a trailing slash before resolving the route.
      if (response.headers.get("Location") === "/expertise") {
        response = await worker.fetch(new Request("http://localhost/expertise", {method}), env, ctx);
        assert.equal(response.status, 308);
      }
      assert.equal(response.headers.get("Location"), "https://randallautomationworks.com/about");
    }
  }
  assert.doesNotMatch(`${examples}\n${about}`, /Tri-County Water/i);
});

test("explains AI setup, technical options and safety boundaries", async () => {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("responsible-ai-test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);
  const env = { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } };
  const ctx = { waitUntil() {}, passThroughOnException() {} };

  const response = await worker.fetch(
    new Request("http://localhost/responsible-ai-and-security", { headers: { accept: "text/html" } }),
    env,
    ctx,
  );
  const html = await response.text();

  assert.equal(response.status, 200);
  assert.match(html, /An AI assistant set up for your business/i);
  assert.match(html, /What the setup includes/i);
  assert.match(html, /Model Context Protocol \(MCP\)/i);
  assert.match(html, /retrieval-augmented generation \(RAG\)/i);
  assert.match(html, /deterministic C#/i);
  assert.match(html, /Human review before consequential actions/i);
  assert.match(html, /SCADA, PLCs or operational controls/i);
  assert.match(html, /href="\/local-ai-deployments"/i);
  assert.match(html, /href="\/hosted-ai-deployments"/i);

});

test("publishes local and hosted AI deployment options under AI systems", async () => {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("deployment-options-test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);
  const env = { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } };
  const ctx = { waitUntil() {}, passThroughOnException() {} };

  const [localResponse, hostedResponse] = await Promise.all([
    worker.fetch(new Request("http://localhost/local-ai-deployments", { headers: { accept: "text/html" } }), env, ctx),
    worker.fetch(new Request("http://localhost/hosted-ai-deployments", { headers: { accept: "text/html" } }), env, ctx),
  ]);
  const local = await localResponse.text();
  const hosted = await hostedResponse.text();

  assert.equal(localResponse.status, 200);
  assert.equal(hostedResponse.status, 200);
  assert.match(local, /Run AI on your own hardware/i);
  assert.match(local, /Local does not automatically mean secure/i);
  assert.match(local, /Connected tools may still send data elsewhere/i);
  assert.match(local, /Test the fit before buying hardware/i);
  assert.match(hosted, /AI your team can use, with a clear support plan/i);
  assert.match(hosted, /Hybrid setup/i);
  assert.match(hosted, /Review data handling before launch/i);
  assert.match(hosted, /Optional ongoing support/i);
  assert.match(`${local}\n${hosted}`, /Custom AI assistants/i);

});

test("renders the first Insights article as an indexable Article", async () => {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("article-test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);
  const env = {
    ASSETS: {
      fetch: async () => new Response("Not found", { status: 404 }),
    },
  };
  const ctx = {
    waitUntil() {},
    passThroughOnException() {},
  };
  const response = await worker.fetch(
    new Request("http://localhost/insights/first-ai-automation-project", { headers: { accept: "text/html" } }),
    env,
    ctx,
  );
  const html = await response.text();

  assert.equal(response.status, 200);
  assert.match(html, /How to Choose a Practical First AI Automation Project/i);
  assert.match(html, /https:\/\/randallautomationworks\.com\/insights\/first-ai-automation-project/i);
  assert.match(html, /"@type":"Article"/i);
  assert.match(html, /"@type":"BreadcrumbList"/i);
  assert.doesNotMatch(html, /noindex/i);
});


test("keeps contact, booking and related service paths accessible", async () => {
  const { default: worker } = await import("../dist/server/index.js");
  const env = { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } };
  const ctx = { waitUntil() {}, passThroughOnException() {} };
  const paths = ["/", "/services", "/it-services", "/ai-services", "/cloud-backups", "/business-software", "/responsible-ai-and-security", "/local-ai-deployments", "/hosted-ai-deployments", "/contact", "/gis-and-field-operations", "/gis-modernization", "/utilities-and-special-districts", "/small-businesses"];
  for (const path of paths) {
    const response = await worker.fetch(new Request(`http://localhost${path}`, { headers: { accept: "text/html" } }), env, ctx);
    const html = await response.text();
    assert.equal(response.status, 200, path);
    assert.match(html, /href="https:\/\/calendar\.app\.google\/Qwnjw6tS5TdDo5Hh7"/, path);
    assert.match(html, /href="mailto:chris@randallautomationworks\.com"/, path);
    assert.match(html, /href="tel:\+19707872161"/, path);
    assert.equal((html.match(/<h1\b/g) ?? []).length, 1, path);
    assert.doesNotMatch(html, /noindex/i, path);
    if (path === "/contact") {
      assert.ok(html.includes('method="post"') && html.includes('action="/api/contact"'));
      assert.match(html, /<form\b/);
      assert.match(html, /<input(?=[^>]*name="email")(?=[^>]*required)[^>]*>/);
      for (const [id, label] of [["it", "IT Setup &amp; Support"], ["ai", "AI Setup &amp; Training"], ["cloud", "Cloud &amp; Backups"], ["software", "Business Software"]]) assert.ok(html.includes(`<option value="${id}">${label}</option>`));
    }
  }
});

const reviewEnv = { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } };
const reviewCtx = { waitUntil() {}, passThroughOnException() {} };

async function renderReviewPage(path) {
  const { default: worker } = await import("../dist/server/index.js");
  const response = await worker.fetch(new Request(`http://localhost${path}`, { headers: { accept: "text/html" } }), reviewEnv, reviewCtx);
  assert.equal(response.status, 200, path);
  return response.text();
}

function metaContent(html, name, attribute = "name") {
  const tag = html.match(new RegExp(`<meta(?=[^>]*\\b${attribute}="${name}")[^>]*>`, "i"))?.[0];
  return tag?.match(/\bcontent="([^"]*)"/i)?.[1];
}

function canonicalUrl(html) {
  return html.match(/<link(?=[^>]*\brel="canonical")[^>]*>/i)?.[0].match(/\bhref="([^"]*)"/i)?.[1];
}

test("workplace comparison keeps plan choices, service links and verified membership public", async () => {
  const path = "/microsoft-365-google-workspace";
  const html = await renderReviewPage(path);
  assert.equal(canonicalUrl(html), "https://randallautomationworks.com" + path);
  const main = html.match(/<main[^>]*class="workplace"[^>]*>([\s\S]*?)<\/main>/)?.[1];
  assert.ok(main);
  for (const [id, count] of [["microsoft-365", 3], ["google-workspace", 3], ["setup", 4]]) {
    assert.ok(main.includes(`href="#${id}"`));
    const section = main.split(`id="${id}"`)[1].split("</section>")[0];
    assert.equal(section.match(/<article>/g)?.length, count, id);
  }
  assert.match(main, /Exchange Online Plan 1/);
  for (const [id, program] of [["microsoft-365", "Microsoft AI Cloud Partner Program"], ["google-workspace", "Google Cloud Partner Network"]]) {
    const section = main.split(`id="${id}"`)[1].split("</section>")[0];
    assert.ok(section.includes(`href="/partners">member of the ${program}</a>`), program);
  }
  assert.doesNotMatch(main, /Microsoft (?:Solutions )?Partner|CSP reseller/i);
  assert.match(main, /href="https:\/\/calendar\.app\.google\//);
  assert.match(main, /href="\/contact\?service=it"/);
  for (const [, href] of main.matchAll(/href="(\/[^"]+)"/g)) {
    await renderReviewPage(href);
  }
  for (const route of [path, "/partners", "/it-services", "/cloud-backups"]) {
    const page = route === path ? html : await renderReviewPage(route);
    const body = page.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1];
    assert.deepEqual(body.match(/href="https:\/\/app\.pax8\.com\/[^"]+"/g),
      ['href="https://app.pax8.com/public/storefronts/randallautomationworkscom"'], route);
    if (route !== path) assert.ok(body.includes(`href="${path}`), route);
  }
  assert.ok((await renderReviewPage("/")).includes(`href="${path}"`));
});

test("keeps all demo routes out of search with route-specific metadata", async () => {
  const paths = ["/client-portal", "/demo-portal", "/demo-portal/organization", "/demo-portal/utility"];
  const titles = new Set();
  const sitemap = await renderReviewPage("/sitemap.xml");
  for (const path of paths) {
    const html = await renderReviewPage(path);
    const title = html.match(/<title>(.*?)<\/title>/i)?.[1];
    assert.ok(title && !titles.has(title), `${path}: distinct title`);
    titles.add(title);
    assert.equal(metaContent(html, "robots"), "noindex, follow", path);
    assert.equal(canonicalUrl(html), `https://randallautomationworks.com${path}`, path);
    assert.equal(metaContent(html, "og:url", "property"), `https://randallautomationworks.com${path}`, path);
    assert.equal(metaContent(html, "og:title", "property"), title, path);
    assert.equal(metaContent(html, "twitter:title"), title, path);
    assert.equal((html.match(/<h1\b/g) ?? []).length, 1, path);
    assert.ok(!sitemap.includes(`https://randallautomationworks.com${path}</loc>`), path);
  }
});

test("serves the existing fonts from public URLs without build paths", async () => {
  const html = await renderReviewPage("/");
  const fontCss = await readFile(new URL("../app/fonts.css", import.meta.url), "utf8");
  const paths = [...fontCss.matchAll(/url\((\/fonts\/[^)]+)\)/g)].map((match) => match[1]);
  assert.equal(paths.length, 12, "All existing language subsets remain available");
  for (const path of paths) {
    const file = await readFile(new URL(`../dist/client${path}`, import.meta.url));
    assert.equal(file.subarray(0, 4).toString(), "wOF2", path);
  }
  const preloads = [...html.matchAll(/<link(?=[^>]*\bas="font")[^>]*>/g)].map((match) => match[0]);
  assert.equal(preloads.length, 2, "Only the two Latin subsets are preloaded");
  for (const tag of preloads) assert.match(tag, /href="\/fonts\//);
  const cssFiles = (await readdir(new URL("../dist/client/assets/", import.meta.url))).filter((name) => name.endsWith(".css"));
  const compiledCss = await Promise.all(cssFiles.map((name) => readFile(new URL(`../dist/client/assets/${name}`, import.meta.url), "utf8")));
  assert.doesNotMatch([html, fontCss, ...compiledCss].join("\n"), /\/workspace\/|\.vinext\/fonts\//);
});

test("redirects production HTTP and www permanently while preserving path and query", async () => {
  const { default: worker } = await import("../dist/server/index.js");
  for (const origin of ["http://randallautomationworks.com", "http://www.randallautomationworks.com", "https://www.randallautomationworks.com"]) {
    const response = await worker.fetch(new Request(`${origin}/services?topic=AI%20setup&source=review`), reviewEnv, reviewCtx);
    assert.equal(response.status, 308, origin);
    assert.equal(response.headers.get("location"), "https://randallautomationworks.com/services?topic=AI%20setup&source=review", origin);
  }
  const response = await worker.fetch(new Request("https://randallautomationworks.com/services"), reviewEnv, reviewCtx);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("location"), null);
});

test("preserves unique indexable metadata for every sitemap route", async () => {
  const sitemap = await renderReviewPage("/sitemap.xml");
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  assert.equal(urls.length, publishedRouteCount);
  assert.equal(new Set(urls).size, urls.length);
  const titles = new Set();
  const descriptions = new Set();
  for (const url of urls) {
    const path = new URL(url).pathname;
    const html = await renderReviewPage(path);
    const title = html.match(/<title>(.*?)<\/title>/i)?.[1];
    const description = metaContent(html, "description");
    assert.ok(title && !titles.has(title), `${path}: distinct title`);
    assert.ok(description && !descriptions.has(description), `${path}: distinct description`);
    titles.add(title);
    descriptions.add(description);
    assert.equal(canonicalUrl(html)?.replace(/\/$/, ""), url.replace(/\/$/, ""), path);
    assert.doesNotMatch(metaContent(html, "robots") ?? "", /noindex/, path);
    assert.equal((html.match(/<h1\b/g) ?? []).length, 1, path);
  }
  for (const [path, date] of [["pricing", "2026-12-14"], ["packages/personal-care", "2026-12-14"], ["build-your-plan", "2026-12-14"], ["workflow-automation-examples", "2026-12-06"], ["insights", "2026-12-13"], ["insights/microsoft-365-employee-offboarding-checklist", "2026-12-13"], ["insights/business-email-domain-handoff-checklist", "2026-12-13"], ["small-businesses", "2026-12-11"], ["insights/quote-to-job-handoff-checklist", "2026-11-29"], ["gis-and-field-operations", "2026-12-07"], ["insights/offline-field-inspection-sync-checklist", "2026-11-22"], ["services", "2026-12-07"], ["cybersecurity", "2026-12-11"], ["it-services", "2026-12-15"], ["ai-services", "2026-12-07"], ["cloud-backups", "2026-12-15"], ["business-software", "2026-12-07"], ["insights/ai-assistant-pilot-acceptance-tests", "2026-11-15"], ["insights/ai-assistant-action-approval", "2026-12-11"], ["insights/ai-integration-readiness-checklist", "2026-10-18"], ["local-ai-deployments", "2026-12-07"], ["insights/local-vs-hosted-ai-assistants", "2026-10-11"], ["insights/prepare-sops-for-ai-assistant", "2026-10-04"], ["privacy", "2026-12-11"], ["demos", "2026-12-10"], ["terms", "2026-09-30"]]) {
    assert.match(sitemap, new RegExp(`<loc>https://randallautomationworks\\.com/${path}</loc>\\s*<lastmod>${date}</lastmod>`), path);
  }
});

test("email and domain handoff guide uses current sources and can be reached from Insights", async () => {
  const path = "/insights/business-email-domain-handoff-checklist";
  const html = await renderReviewPage(path);
  assert.match(html, /Business Email and Domain Handoff Checklist/);
  assert.match(html, /Example, not a client result/);
  assert.equal(canonicalUrl(html), "https://randallautomationworks.com" + path);
  const schema = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map(match => JSON.parse(match[1]));
  const article = schema.find(item => item["@type"] === "Article");
  assert.ok(article);
  assert.equal(article.datePublished, "2026-12-06");
  assert.equal(article.mainEntityOfPage, "https://randallautomationworks.com" + path);
  for (const href of ["/it-services", "/contact?service=it", "/insights/small-business-it-support-plans", "https://www.icann.org/resources/pages/name-holder-faqs-2017-10-10-en", "https://learn.microsoft.com/en-us/entra/identity/role-based-access-control/security-emergency-access"]) {
    assert.ok(html.includes('href="' + href + '"'), href);
  }
  assert.ok((await renderReviewPage("/insights")).includes('href="' + path + '"'));
});

test("describes the Montrose organization and distinguishes product proof from opportunities", async () => {
  const html = await renderReviewPage("/");
  const schema = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map((match) => JSON.parse(match[1]));
  const organization = schema.find((item) => item["@type"] === "Organization");
  assert.ok(organization);
  assert.equal(organization.legalName, "Randall Automation Works LLC");
  assert.equal(organization.location.name, "Montrose, Colorado");
  assert.equal(organization.address, undefined);
  assert.ok(organization.hasOfferCatalog.itemListElement.every((offer) => ["Service", "SoftwareApplication"].includes(offer.itemOffered["@type"])));
  const workspace = organization.hasOfferCatalog.itemListElement.find((offer) => offer.itemOffered.name === "Connected Frontiers workspace setup");
  assert.equal(workspace.itemOffered.url, "https://connectedfrontiers.com/");
  assert.doesNotMatch(html, /ProfessionalService/);
  const examples = await renderReviewPage("/workflow-automation-examples");
  assert.match(examples, /Connected Frontiers/);
  assert.match(examples, /Published client work and RAW product sites are labeled/);
  assert.doesNotMatch(examples, /RAW Business Workspace|RAW Workspace|RAW Harness/);
  assert.match(examples, /href="https:\/\/connectedfrontiers\.com\/platform\/"/);
});

test("privacy notices are reachable from the public and portal footers, with working policy anchors", async () => {
  const home = await renderReviewPage("/");
  const { default: worker } = await import("../dist/server/index.js");
  const portal = await worker.fetch(new Request("https://randallautomationworks.com/portal"), reviewEnv, reviewCtx);
  const footers = [home, await portal.text()].map(html => html.match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/)?.[1]);
  for (const footer of footers) {
    assert.ok(footer);
    for (const path of ["/privacy", "/privacy/california", "/privacy/eu"]) assert.ok(footer.includes(`href="${path}"`), path);
  }
  const main = await renderReviewPage("/privacy");
  for (const path of ["/privacy/california", "/privacy/eu"]) {
    const html = await renderReviewPage(path);
    const anchors = [...html.matchAll(/href="\/privacy#([a-z-]+)"/g)];
    assert.ok(anchors.length);
    for (const [, anchor] of anchors) assert.ok(main.includes(`id="${anchor}"`), anchor);
  }
  const unknown = await worker.fetch(new Request("https://randallautomationworks.com/privacy/unknown"), reviewEnv, reviewCtx);
  assert.equal(unknown.status, 404);
});

test("discloses the currently observed website providers without launch placeholders", async () => {
  const privacy = await renderReviewPage("/privacy");
  const terms = await renderReviewPage("/terms");
  assert.match(privacy, /Randall Automation Works LLC/);
  assert.match(terms, /Randall Automation Works LLC/);
  assert.match(privacy, /Cloudflare Web Analytics measures/);
  assert.match(privacy, /Formspree/);
  assert.match(privacy, /Google Calendar/);
  assert.match(privacy, /chris@randallautomationworks\.com/);
  assert.doesNotMatch(`${privacy}\n${terms}`, /private-stage|public-launch date|before public launch|enabled later|Final contact details/);
});


test("publishes integration readiness with consistent dates and acceptance evidence", async () => {
  const path = "/insights/ai-integration-readiness-checklist";
  const html = await renderReviewPage(path);
  assert.equal(canonicalUrl(html), `https://randallautomationworks.com${path}`);
  assert.match(html, /<time dateTime="2026-10-18">October 18, 2026<\/time>/i);
  assert.match(html, /"datePublished":"2026-10-18"/);
  assert.match(html, /"dateModified":"2026-10-18"/);
  assert.match(html, /"@type":"Article"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  assert.match(html, /This example is fictional/);
  for (const phrase of ["Stale data", "Deleted or restricted record", "Retry and replay", "Review boundary", "Recovery"]) assert.ok(html.includes(phrase), phrase);
  for (const anchor of ["access", "contract", "example", "tests", "handoff", "next-step"]) {
    assert.ok(html.includes(`href="#${anchor}"`), anchor);
    assert.ok(html.includes(`id="${anchor}"`), anchor);
  }
  for (const source of ["https://learn.microsoft.com/en-us/graph/delta-query-overview", "https://learn.microsoft.com/en-us/graph/throttling"]) assert.ok(html.includes(`href="${source}"`));
  for (const incoming of ["/insights", "/ai-services"]) assert.ok((await renderReviewPage(incoming)).includes(`href="${path}"`));
  for (const destination of ["/services", "/workflow-automation-examples", "/how-engagements-work", "/contact"]) assert.ok(html.includes(`href="${destination}"`));
});


test("all current public pages retire the old product brand and keep a small-business discovery path", async () => {
  const sitemap = await renderReviewPage("/sitemap.xml");
  const urls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);
  assert.equal(urls.length, publishedRouteCount);
  for (const url of urls) {
    const html = await renderReviewPage(new URL(url).pathname);
    assert.doesNotMatch(html, /RAW (?:Business Workspace|Workspace|Harness)/, url);
    assert.match(html, /href="\/small-businesses"/, url);
    assert.match(html, /href="https:\/\/connectedfrontiers\.com\/"/, url);
  }
  assert.match(await renderReviewPage("/contact"), /Connected Frontiers workspace setup/);
});
