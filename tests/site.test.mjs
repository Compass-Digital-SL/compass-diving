import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const html = readFileSync(join(root, "index.html"), "utf8");
const js = readFileSync(join(root, "script.js"), "utf8");
const css = readFileSync(join(root, "style.css"), "utf8");

const attr = (re) => (html.match(re) || [])[1];

test("one h1, headings in order", () => {
  assert.equal((html.match(/<h1[\s>]/g) || []).length, 1);
  const levels = [...html.matchAll(/<h([1-6])[\s>]/g)].map((m) => Number(m[1]));
  for (let i = 1; i < levels.length; i++) {
    assert.ok(levels[i] - levels[i - 1] <= 1, `heading jumps from h${levels[i - 1]} to h${levels[i]}`);
  }
});

test("title and description lengths", () => {
  const title = attr(/<title>([^<]+)<\/title>/);
  const desc = attr(/<meta name="description" content="([^"]+)"/);
  assert.ok(title.length >= 30 && title.length <= 60, `title is ${title.length} chars`);
  assert.ok(desc.length >= 120 && desc.length <= 160, `description is ${desc.length} chars`);
  assert.match(desc, /concept/i);
});

test("canonical matches og:url and og:image is absolute", () => {
  const canonical = attr(/<link rel="canonical" href="([^"]+)"/);
  const ogUrl = attr(/<meta property="og:url" content="([^"]+)"/);
  const ogImage = attr(/<meta property="og:image" content="([^"]+)"/);
  assert.equal(canonical, ogUrl);
  assert.match(ogImage, /^https:\/\//);
});

test("every img has alt, width and height", () => {
  for (const tag of html.match(/<img\b[^>]*>/g) || []) {
    assert.match(tag, /\balt="/, tag);
    assert.match(tag, /\bwidth="\d+"/, tag);
    assert.match(tag, /\bheight="\d+"/, tag);
  }
});

test("every local asset referenced exists", () => {
  const refs = [
    ...html.matchAll(/(?:src|href)="([^"#:]+?)(?:\?[^"]*)?"/g),
    ...css.matchAll(/url\("([^")]+)"\)/g),
  ].map((m) => m[1]).filter((p) => p && !p.startsWith("http") && !p.startsWith("mailto"));
  assert.ok(refs.length > 5);
  for (const p of refs) assert.ok(existsSync(join(root, p)), `missing ${p}`);
  assert.ok(existsSync(join(root, "assets/og.jpg")));
});

test("no placeholder text or invented contacts", () => {
  const text = html.replace(/<svg[\s\S]*?<\/svg>/g, "");
  for (const [name, src] of [["index.html", text], ["script.js", js]]) {
    assert.doesNotMatch(src, /\bTODO\b|lorem ipsum|\[X\]/i, name);
    // The only number and email allowed are Compass Digital's own (landing-registry.md).
    const phones = src.match(/\+?\d[\d\s-]{8,}\d/g) || [];
    for (const ph of phones) assert.match(ph, /^(\+94 76 365 1998|94763651998)$/, `${name} has an unknown number: ${ph}`);
    const emails = src.match(/[\w.+-]+@[\w-]+\.[\w.]+/g) || [];
    for (const e of emails) assert.equal(e, "info@compassdigital.space", `${name} has an unknown email: ${e}`);
    assert.doesNotMatch(src, /href="(tel|mailto):[^"?]/i, `${name} links a contact`);
  }
  assert.doesNotMatch(html, /review|testimonial|★|rating|certif|licen[cs]ed|award/i);
});

test("CONFIG holds Compass Digital's contact details", () => {
  const block = js.match(/const CONFIG = \{([\s\S]*?)\};/);
  assert.ok(block, "CONFIG block present");
  assert.match(block[1], /whatsapp: "94763651998"/);
  assert.match(block[1], /email: "info@compassdigital\.space"/);
  assert.match(block[1], /phone: "\+94 76 365 1998"/);
  assert.match(block[1], /address: "Colombo, Sri Lanka"/);
  assert.doesNotMatch(block[1], /instagram|facebook|linkedin/i, "social links are still placeholders upstream");
});

test("JSON-LD parses and says it is a concept", () => {
  const raw = attr(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  const data = JSON.parse(raw);
  const org = data["@graph"].find((n) => n["@type"] === "Organization");
  assert.match(org.description, /fictional/i);
  for (const key of ["address", "telephone", "aggregateRating", "review", "priceRange"]) {
    assert.equal(org[key], undefined, key);
  }
});

test("sample data is labelled and the page says it is a concept", () => {
  assert.match(html, /data-sample/);
  assert.match(html, /sample data/i);
  assert.match(html, /fictional dive centre/i);
  assert.match(html, /Sample feedback written for this concept/);
  assert.match(html, /your message goes to Compass Digital/);
});
