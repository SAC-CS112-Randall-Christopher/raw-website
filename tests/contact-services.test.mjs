import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";

const source = ts.transpileModule(readFileSync(new URL("../lib/contact-services.ts", import.meta.url), "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
}).outputText;
const compiled = { exports: {} };
vm.runInNewContext(`(function(module,exports){${source}\n})`, { URLSearchParams })(compiled, compiled.exports);
const { contactServiceOptions, contactServiceValue } = compiled.exports;

test("service-page links select readable form options", () => {
  const expected = {
    it: "IT Setup & Support",
    ai: "AI Setup & Training",
    cloud: "Cloud & Backups",
    software: "Business Software",
    website: "Website Design",
    cybersecurity: "Cybersecurity",
  };
  for (const [key, value] of Object.entries(expected)) {
    assert.equal(contactServiceValue(`?service=${key}`), value);
    assert.ok(contactServiceOptions.some(option => option.value === value && option.label === value));
  }
});

test("existing GIS and automation links retain their inquiry meaning", () => {
  for (const [query, value] of [
    ["?service=gis&from=gis-field", "GIS or field operations"],
    ["?service=automation&from=small-business", "Small automation pilot"],
  ]) {
    assert.equal(contactServiceValue(query), value);
    assert.ok(contactServiceOptions.some(option => option.value === value));
  }
});

test("unrecognized query data cannot create a form option", () => {
  for (const query of ["", "?from=it", "?service=", "?service=constructor", "?service=__proto__", "?service=%3Cscript%3E", "?service=private%40example.com", "?service=unknown&service=it"]) {
    assert.equal(contactServiceValue(query), "", query);
  }
  assert.equal(contactServiceValue("?service=it&email=private%40example.com"), "IT Setup & Support");
});
