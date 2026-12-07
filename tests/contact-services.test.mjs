import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

function load(name, dependencies = {}) {
  const source = ts.transpileModule(readFileSync(new URL(`../lib/${name}.ts`, import.meta.url), "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const compiled = { exports: {} };
  vm.runInNewContext(`(function(require,module,exports){${source}\n})`, { URLSearchParams, process })(
    key => dependencies[key], compiled, compiled.exports,
  );
  return compiled.exports;
}
const discovery = load("discovery");
const launch = load("launch-offer");
const catalog = load("service-catalog", { "./launch-offer": launch });
const quotePricing = load("quote-pricing", { "./launch-offer": launch, "./service-catalog": catalog });
const { quantityLabel, needsQuantityQuote } = quotePricing;
const { contactServiceOptions, inquirySelection } = load("contact-services", {
  "./discovery": discovery, "./launch-offer": launch, "./quote-pricing": quotePricing, "./service-catalog": catalog,
});
const select = search => inquirySelection(new URLSearchParams(search));

test("existing service routes keep a readable canonical selection", () => {
  for (const [id, label] of [
    ["it", "IT Setup & Support"], ["ai", "AI Setup & Training"], ["cloud", "Cloud & Backups"],
    ["software", "Business Software"], ["website", "Website Design"], ["cybersecurity", "Cybersecurity"],
    ["gis", "GIS or field operations"], ["automation", "Reporting or a recurring task"],
  ]) {
    assert.equal(select(`?service=${id}&from=small-business`).service, id);
    assert.ok(contactServiceOptions.some(option => option.value === id && option.label === label));
  }
});

test("direct contact and unknown or obsolete query values fall back safely", () => {
  for (const query of ["", "?from=it", "?service=", "?service=constructor", "?service=__proto__", "?service=%3Cscript%3E", "?service=private%40example.com", "?service=unknown&service=it", "?offer=old-price&service=it"]) {
    assert.equal(select(query).service, "", query);
    assert.equal(select(query).offer, "", query);
  }
  assert.equal(select("?service=it&email=private%40example.com&engagement=one-time").engagement, "one-time");
});

test("package links override mismatched families and keep meaningful counts", () => {
  for (const offer of catalog.offers) {
    const selection = select(`?offer=${offer.id}&service=ai&engagement=project&quantity=20`);
    assert.equal(selection.offer, offer.id);
    assert.equal(selection.service, offer.service);
    assert.equal(selection.engagement, "ongoing");
    assert.ok(quantityLabel(offer));
    assert.equal(selection.quantity, "20");
  }
  assert.equal(select("?offer=microsoft-365-identity-recovery&quantity=4").quantity, "");
  assert.equal(select("?offer=standalone-managed-file-backup&quantity=1").quantity, "");
  assert.equal(select("?offer=business-care&term=7").term, "monthly");
  assert.equal(select("?offer=business-care&term=12").term, "12");
  assert.equal(select("?offer=office-and-website-care&quantity=7&term=6").quantity, "");
  assert.equal(select("?offer=business-server-protection&quantity=2&term=6").quantity, "2");
  assert.ok(needsQuantityQuote(catalog.offerById("website-care"), 2));
  assert.ok(needsQuantityQuote(catalog.offerById("business-app-care"), 2));
});
