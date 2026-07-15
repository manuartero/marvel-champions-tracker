#!/usr/bin/env node
// Downloads hero/villain card images from MarvelCDB and crops each to a 300x300 square.
// Requires: ImageMagick 7 (magick command), Node 18+.
// Caches raw downloads under scripts/.cache/cards/ (gitignored).

import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { HEROES, VILLAINS } from './canonical-names.mjs';

const MARVELCDB = 'https://marvelcdb.com';
const CACHE_DIR = new URL('.cache/cards/', import.meta.url).pathname;
const HEROES_OUT = new URL('../public/images/heroes/', import.meta.url)
  .pathname;
const VILLAINS_OUT = new URL('../public/images/villains/', import.meta.url)
  .pathname;
const CARDS_CACHE = new URL('.cache/cards.json', import.meta.url).pathname;
const VILLAIN_CODES_CACHE = new URL(
  '.cache/villain-codes.json',
  import.meta.url
).pathname;

// Per-slug vertical offset (px) to tune the crop window.
// Positive = shift crop window down (skip more of the card top).
// Add entries here after eyeballing the output images.
const OFFSETS = {};

// ---------------------------------------------------------------------------

async function fetchCards() {
  if (existsSync(CARDS_CACHE)) {
    console.log('Using cached cards.json');
    return JSON.parse(await readFile(CARDS_CACHE, 'utf-8'));
  }
  console.log('Fetching all cards from MarvelCDB…');
  const res = await fetch(`${MARVELCDB}/api/public/cards/`, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
  });
  if (!res.ok) throw new Error(`Cards API failed: ${res.status}`);
  const cards = await res.json();
  await mkdir(new URL('.cache/', import.meta.url).pathname, {
    recursive: true,
  });
  await writeFile(CARDS_CACHE, JSON.stringify(cards));
  console.log(`Cached ${cards.length} cards.`);
  return cards;
}

function buildIndex(cards, typeCode) {
  const byName = new Map();
  for (const c of cards) {
    if (c.type_code !== typeCode) continue;
    const key = c.name.toLowerCase();
    if (!byName.has(key)) byName.set(key, []);
    byName.get(key).push(c);
  }
  return byName;
}

async function fetchCardByCode(code) {
  const cacheFile = `${CACHE_DIR}meta-${code}.json`;
  if (existsSync(cacheFile)) {
    return JSON.parse(await readFile(cacheFile, 'utf-8'));
  }
  const res = await fetch(`${MARVELCDB}/api/public/card/${code}.json`, {
    headers: { 'User-Agent': 'Mozilla/5.0' },
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) return null;
  const text = await res.text();
  const name = text.match(/"name":"([^"]+)"/)?.[1];
  const imagesrc = text.match(/"imagesrc":"([^"]+)"/)?.[1];
  const pack_code = text.match(/"pack_code":"([^"]+)"/)?.[1];
  if (!imagesrc) return null;
  const card = { code, name, imagesrc, pack_code };
  await writeFile(cacheFile, JSON.stringify(card));
  return card;
}

function resolveCard(entry, index) {
  if (entry.code) return null; // handled separately via fetchCardByCode
  const name = (entry.lookupName ?? entry.canonical).toLowerCase();
  const candidates = index.get(name) ?? [];
  if (candidates.length === 0) return null;
  if (entry.pack) {
    const inPack = candidates.find((c) => c.pack_code === entry.pack);
    return inPack ?? candidates[0];
  }
  return candidates[0];
}

async function downloadRaw(imgSrc, code) {
  const outPath = `${CACHE_DIR}${code}.png`;
  if (existsSync(outPath)) return outPath;
  const url = `${MARVELCDB}${imgSrc}`;
  console.log(`  Downloading ${url}`);
  const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!res.ok) throw new Error(`Image fetch failed for ${code}: ${res.status}`);
  const buf = await res.arrayBuffer();
  await writeFile(outPath, Buffer.from(buf));
  return outPath;
}

function cropToSquare(inPath, outPath, slug) {
  const dims = execSync(`magick identify -format "%w %h" "${inPath}"`)
    .toString()
    .trim();
  const [w] = dims.split(' ').map(Number);
  const offset = OFFSETS[slug] ?? 0;
  execSync(
    `magick "${inPath}" -gravity North -crop ${w}x${w}+0+${offset} +repage -resize 300x300 "${outPath}"`
  );
}

async function processEntries(entries, index, outDir, label) {
  const seen = new Set();
  const unmatched = [];
  let written = 0;

  for (const entry of entries) {
    if (seen.has(entry.imageSlug)) continue;
    seen.add(entry.imageSlug);

    const card = entry.code
      ? await fetchCardByCode(entry.code)
      : resolveCard(entry, index);
    if (!card) {
      unmatched.push({
        slug: entry.imageSlug,
        lookup: entry.lookupName ?? entry.canonical,
      });
      continue;
    }

    const outPath = `${outDir}${entry.imageSlug}.png`;
    if (existsSync(outPath)) {
      console.log(`  [skip] ${entry.imageSlug}.png already exists`);
      written++;
      continue;
    }

    try {
      const rawPath = await downloadRaw(card.imagesrc, card.code);
      cropToSquare(rawPath, outPath, entry.imageSlug);
      console.log(
        `  [ok]   ${label}/${entry.imageSlug}.png  (card: ${card.name}, ${card.pack_code})`
      );
      written++;
    } catch (err) {
      console.error(`  [err]  ${entry.imageSlug}: ${err.message}`);
      unmatched.push({
        slug: entry.imageSlug,
        lookup: entry.lookupName ?? entry.canonical,
        error: err.message,
      });
    }
  }

  return { written, unmatched };
}

// ---------------------------------------------------------------------------

const cards = await fetchCards();
const heroIndex = buildIndex(cards, 'hero');

// Villain cards are NOT in the bulk API — load from probe cache
if (!existsSync(VILLAIN_CODES_CACHE)) {
  console.error(
    'Missing .cache/villain-codes.json — run probe-villain-codes.mjs first'
  );
  process.exit(1);
}
const villainCards = JSON.parse(await readFile(VILLAIN_CODES_CACHE, 'utf-8'));
const villainIndex = buildIndex(villainCards, 'villain');

await mkdir(CACHE_DIR, { recursive: true });
await mkdir(HEROES_OUT, { recursive: true });
await mkdir(VILLAINS_OUT, { recursive: true });

console.log('\n── Heroes ──');
const heroEntries = Object.values(HEROES).filter(
  (e, i, arr) => arr.findIndex((x) => x.imageSlug === e.imageSlug) === i
);
const heroResult = await processEntries(
  heroEntries,
  heroIndex,
  HEROES_OUT,
  'heroes'
);

console.log('\n── Villains ──');
const villainEntries = Object.values(VILLAINS).filter(
  (e, i, arr) => arr.findIndex((x) => x.imageSlug === e.imageSlug) === i
);
const villainResult = await processEntries(
  villainEntries,
  villainIndex,
  VILLAINS_OUT,
  'villains'
);

console.log('\n── Summary ──');
console.log(
  `Heroes:   ${heroResult.written} written, ${heroResult.unmatched.length} unmatched`
);
console.log(
  `Villains: ${villainResult.written} written, ${villainResult.unmatched.length} unmatched`
);

const allUnmatched = [
  ...heroResult.unmatched.map((u) => ({ ...u, type: 'hero' })),
  ...villainResult.unmatched.map((u) => ({ ...u, type: 'villain' })),
];
if (allUnmatched.length > 0) {
  console.log('\nUnmatched (add lookupName or code to canonical-names.mjs):');
  for (const u of allUnmatched) {
    const note = u.error ? ` [${u.error}]` : '';
    console.log(
      `  ${u.type.padEnd(8)} slug="${u.slug}"  searched="${u.lookup}"${note}`
    );
  }
}
