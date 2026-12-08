import assert from "node:assert/strict";
import { access, cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = new URL("../", import.meta.url);
const fromRoot = name => new URL(name, root);
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

async function files(folder) {
  const entries = await readdir(fromRoot(folder), { withFileTypes: true, recursive: true });
  return entries.filter(entry => entry.isFile())
    .map(entry => path.join(entry.parentPath, entry.name)).sort();
}

function readJSON(filename) {
  return readFile(filename, "utf8").then(JSON.parse);
}

async function checkWebP(filename) {
  assert.equal(path.extname(filename), ".webp", filename + " must use .webp");
  const bytes = await readFile(filename);
  assert(bytes.length >= 20 && bytes.toString("ascii", 0, 4) === "RIFF" &&
    bytes.readUInt32LE(4) === bytes.length - 8 && bytes.toString("ascii", 8, 12) === "WEBP" &&
    ["VP8 ", "VP8L", "VP8X"].includes(bytes.toString("ascii", 12, 16)),
  filename + " is not a valid WebP");
}

function checkRecord(entry, label) {
  assert(entry.imageReview?.status !== "needs-regeneration", label + " has no qualified try-on asset; archive or replace it before publishing");
  for (const key of ["id", "title", "when", "region", "place", "era", "short", "caveat"]) {
    assert(typeof entry[key] === "string" && entry[key].trim(), label + " is missing " + key);
  }
  assert(entry.date === null || (Number.isInteger(entry.date) && entry.date !== 0), label + " has an invalid date");
  if (entry.date !== null) assert(entry.country?.trim(), label + " is missing a country or area");
  if (entry.yearRange) {
    const [start, end] = entry.yearRange;
    assert(entry.yearRange.length === 2 && Number.isInteger(start) && Number.isInteger(end) &&
      start <= entry.date && entry.date <= end, label + " has an invalid indexed date range");
  }
  for (const key of ["group", "tags"]) assert(Array.isArray(entry[key]) && entry[key].length, label + " is missing " + key);
  assert(Array.isArray(entry.sources), label + " is missing sources");
  if (entry.date !== null) assert(entry.sources.length, label + " is missing a historical source");
  for (const [name, link] of entry.sources) {
    assert(name && ["https:", "http:"].includes(new URL(link).protocol), label + " has an invalid source");
  }
}

const records = [];
const images = new Map();
const ids = new Set();
const countryLabels = new Map();
const catalogDirectory = new URL("catalog/", root);
const catalogFiles = await files("catalog/");
for (const filename of catalogFiles.filter(file => file.endsWith(".json"))) {
  const relative = path.relative(fileURLToPath(catalogDirectory), filename);
  const [countryFolder, regionFolder, basename] = relative.split(path.sep);
  const entry = await readJSON(filename);
  checkRecord(entry, relative);
  assert(relative.split(path.sep).length === 3 && [countryFolder, regionFolder, entry.id].every(value => slug.test(value)) &&
    basename === entry.id + ".json", "Invalid catalog path: " + relative);
  assert(!ids.has(entry.id), "Duplicate catalog ID: " + entry.id);
  ids.add(entry.id);
  if (countryLabels.has(countryFolder)) assert.equal(countryLabels.get(countryFolder), entry.country, relative);
  countryLabels.set(countryFolder, entry.country);

  const parent = path.dirname(filename);
  const wearing = path.join(parent, "images", entry.id + ".webp");
  images.set(wearing, "assets/worn/" + entry.id + ".webp");
  if (entry.reference) {
    const expected = "images/" + entry.id + "-reference.webp";
    assert.equal(entry.reference, expected, relative);
    const source = path.join(parent, expected);
    const destination = "assets/research/" + entry.id + ".webp";
    images.set(source, destination);
    if (entry.evidence) entry.reference = destination;
    else {
      entry.img = "research/" + entry.id + ".webp";
      delete entry.reference;
    }
  }
  records.push(entry);
}
assert(records.length > 0, "The catalog is empty");
for (const filename of catalogFiles.filter(file => !file.endsWith(".json"))) {
  assert(images.has(filename), "Unreferenced catalog image: " + filename);
}
await Promise.all([...images.keys()].map(checkWebP));
await Promise.all((await files("web/assets/")).map(checkWebP));

const comparisons = [];
const compared = new Set();
for (const filename of await files("comparisons/")) {
  const entry = await readJSON(filename);
  assert(entry.text?.trim() && Array.isArray(entry.ids) && entry.ids.length >= 2, filename);
  for (const id of entry.ids) {
    assert(ids.has(id), "Unknown comparison record: " + id);
    assert(!compared.has(id), "Record occurs in multiple comparisons: " + id);
    compared.add(id);
  }
  comparisons.push(entry);
}

const bootstrap = fromRoot("node_modules/bootstrap/");
await access(new URL("dist/css/bootstrap.min.css", bootstrap));
const output = fromRoot("dist/");
await rm(output, {recursive: true, force: true});
await cp(fromRoot("web/"), output, {recursive: true});
await Promise.all(["assets/worn/", "assets/research/", "vendor/"].map(dir =>
  mkdir(new URL(dir, output), {recursive: true})));
const js = (prefix, value, suffix) => prefix + JSON.stringify(value, null, 2) + suffix + "\n";
await Promise.all([
  writeFile(new URL("data.js", output), js("const catalog = ", records.filter(entry => !entry.evidence), ";")),
  writeFile(new URL("evidence.js", output), js("catalog.push(...", records.filter(entry => entry.evidence), ");")),
  writeFile(new URL("regional-comparisons.js", output), js("const regionalComparisons = ", comparisons, ";")),
  cp(new URL("dist/css/bootstrap.min.css", bootstrap), new URL("vendor/bootstrap.min.css", output)),
  cp(new URL("dist/css/bootstrap.min.css.map", bootstrap), new URL("vendor/bootstrap.min.css.map", output)),
  cp(new URL("LICENSE", bootstrap), new URL("vendor/bootstrap-LICENSE.txt", output)),
  ...[...images].map(([src, dst]) => cp(src, new URL(dst, output))),
]);
console.log(`Built ${records.length} records, ${comparisons.length} comparisons and ${images.size} record images into dist/.`);
