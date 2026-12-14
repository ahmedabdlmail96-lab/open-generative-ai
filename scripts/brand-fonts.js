#!/usr/bin/env node
/**
 * brand-fonts.js — status / installer for the Zanova brand typefaces.
 *
 *   node scripts/brand-fonts.js                 report which faces exist
 *   node scripts/brand-fonts.js --from <dir>    copy + wire whatever is in <dir>
 *   node scripts/brand-fonts.js --from <dir> --dry-run
 *
 * The kit ships TBJ Cinea Sans (Latin) and HS Ishraq (Kurdish/Arabic) only as
 * outlined PDF glyphs, so until real font files are supplied the app renders in
 * Plus Jakarta Sans — the declared fallback in app/globals.css.
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const DEST = path.join(ROOT, 'public', 'fonts');
const CSS = path.join(ROOT, 'app', 'globals.css');

const FAMILIES = [
  { key: 'cinea', family: 'TBJ Cinea Sans', stem: 'TBJCineaSans' },
  { key: 'ishraq', family: 'HS Ishraq', stem: 'HSIshraq' },
];

const WEIGHTS = [
  { weight: 300, name: 'Light', words: ['light', 'thin'] },
  { weight: 400, name: 'Regular', words: ['regular', 'book', 'normal'] },
  { weight: 500, name: 'Medium', words: ['medium'] },
  { weight: 600, name: 'SemiBold', words: ['semibold', 'demibold', 'semi', 'demi'] },
  { weight: 700, name: 'Bold', words: ['bold'] },
];

const SOURCE_EXT = ['.woff2', '.woff', '.ttf', '.otf'];
const FALLBACK_FORMAT = { '.woff2': 'woff2', '.woff': 'woff', '.ttf': 'truetype', '.otf': 'opentype' };

function expectedFiles() {
  const out = [];
  for (const fam of FAMILIES) {
    for (const w of WEIGHTS) {
      // Ishraq is RTL-only and not wired into the UI yet; report it as optional.
      out.push({
        family: fam.family,
        stem: fam.stem,
        weight: w.weight,
        name: w.name,
        file: `${fam.stem}-${w.name}.woff2`,
        optional: fam.key === 'ishraq',
      });
    }
  }
  return out;
}

function report() {
  console.log('\nZanova brand fonts — expected in public/fonts/\n');
  let missing = 0;
  const byFamily = {};
  for (const f of expectedFiles()) {
    const base = f.file.replace(/\.woff2$/, '');
    const found = SOURCE_EXT.map((e) => base + e).find((n) => fs.existsSync(path.join(DEST, n)));
    const tag = found ? 'ok      ' : f.optional ? 'optional' : 'MISSING ';
    if (!found && !f.optional) missing++;
    console.log(`  ${tag} ${f.family} ${f.name} (${f.weight})${found ? '  -> ' + path.basename(found) : ''}`);
    byFamily[f.family] = byFamily[f.family] || { found: 0, total: 0 };
    byFamily[f.family].total++;
    if (found) byFamily[f.family].found++;
  }
  console.log('');
  for (const [family, s] of Object.entries(byFamily)) {
    console.log(`  ${family}: ${s.found}/${s.total} faces present`);
  }
  console.log(
    missing
      ? `\n  ${missing} required face(s) missing — the UI falls back to Plus Jakarta Sans.\n`
      : '\n  All Latin faces present. Rebuild the app to pick them up.\n'
  );
  return missing;
}

function classify(filename) {
  const lower = path.basename(filename).toLowerCase().replace(/[\s_]+/g, '-');
  const ext = path.extname(lower);
  if (!SOURCE_EXT.includes(ext)) return null;

  const fam = FAMILIES.find((f) => lower.includes(f.key));
  if (!fam) return null;

  // Longest weight word first so "semibold" is not read as "bold".
  const sorted = [...WEIGHTS].sort((a, b) => b.name.length - a.name.length);
  let match = null;
  for (const w of sorted) {
    if (w.words.some((word) => lower.includes(word))) {
      match = w;
      break;
    }
  }
  if (!match) match = WEIGHTS.find((w) => w.weight === 400); // unqualified file = Regular

  return { family: fam.family, stem: fam.stem, weight: match.weight, name: match.name, ext };
}

/** Rewrite one @font-face src for `family` + `weight` to the file actually on disk. */
function wireCss(cssFile, family, weight, files, dryRun) {
  const css = fs.readFileSync(cssFile, 'utf8');
  const src = files
    .map((f) => `url('/fonts/${f}') format('${FALLBACK_FORMAT[path.extname(f)]}')`)
    .join(', ');

  const blockRe = /@font-face\s*\{[^}]*\}/g;
  const familyNeedle = `font-family: '${family}'`;
  let changed = false;

  const next = css.replace(blockRe, (block) => {
    if (changed) return block;
    const hasFamily = block.replace(/\s+/g, ' ').includes(familyNeedle);
    const hasWeight = new RegExp(`font-weight:\\s*${weight}\\s*;`).test(block);
    if (!hasFamily || !hasWeight) return block;
    if (!/src:[^;]+;/.test(block)) return block;
    changed = true;
    return block.replace(/src:[^;]+;/, `src: ${src};`);
  });

  if (!changed) return false;
  if (!dryRun) fs.writeFileSync(cssFile, next, 'utf8');
  return true;
}

function importFrom(dir, dryRun) {
  const entries = fs.readdirSync(dir, { withFileTypes: true }).filter((e) => e.isFile());
  const groups = new Map(); // family|weight -> [ext]
  let copied = 0;

  for (const entry of entries) {
    const info = classify(entry.name);
    if (!info) continue;
    const target = `${info.stem}-${info.name}${info.ext}`;
    const key = `${info.family}|${info.weight}`;
    groups.set(key, [...(groups.get(key) || []), target]);
    if (!dryRun) {
      fs.mkdirSync(DEST, { recursive: true });
      fs.copyFileSync(path.join(dir, entry.name), path.join(DEST, target));
    }
    console.log(`  ${dryRun ? 'would copy' : 'copied'}  ${entry.name}  ->  public/fonts/${target}`);
    copied++;
  }

  if (!copied) {
    console.log(`\n  No recognisable font files in ${dir}`);
    console.log('  Expected names containing "cinea" or "ishraq" plus light/regular/medium/semibold/bold.\n');
    return 1;
  }

  for (const [key, files] of groups) {
    const [family, weight] = key.split('|');
    const done = wireCss(CSS, family, Number(weight), files, dryRun);
    console.log(`  ${done ? (dryRun ? 'would wire' : 'wired') : 'left as-is'}  ${family} ${weight} -> ${files.join(', ')}`);
  }
  console.log('\n  Next: npm run build:packages && npm run dev   (or npm run electron:build:win)\n');
  return 0;
}

function main() {
  const args = process.argv.slice(2);
  const fromIdx = args.indexOf('--from');
  const dryRun = args.includes('--dry-run');

  if (fromIdx === -1) {
    report();
    return 0;
  }
  const dir = args[fromIdx + 1];
  if (!dir || !fs.existsSync(dir)) {
    console.error(`\n  Folder not found: ${dir}\n`);
    return 1;
  }
  console.log(`\nImporting brand fonts from ${dir}${dryRun ? ' (dry run)' : ''}\n`);
  return importFrom(dir, dryRun);
}

process.exit(main());
