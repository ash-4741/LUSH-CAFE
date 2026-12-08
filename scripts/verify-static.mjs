import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HTML_PAGES = ['index.html', 'menu.html', 'about.html', 'contact.html', '404.html'];
const JS_FILES = [
  'server.mjs',
  'scripts/verify-static.mjs',
  'js/data.js',
  'js/logic.js',
  'js/icons.js',
  'js/store.js',
  'js/common.js',
  'js/home.js',
  'js/menu.js',
  'js/contact.js',
  'tests/cafe-logic.test.mjs',
];

const errors = [];

for (const jsFile of JS_FILES) {
  const full = path.join(ROOT_DIR, jsFile);
  if (!fs.existsSync(full)) {
    errors.push(`Missing JS file: ${jsFile}`);
    continue;
  }
  try {
    execFileSync(process.execPath, ['--check', full], { stdio: 'pipe' });
  } catch (err) {
    errors.push(`Syntax error in ${jsFile}: ${err.stderr?.toString() || err.message}`);
  }
}

const attrPattern = /(?:src|href)="([^"]+)"/g;

for (const page of HTML_PAGES) {
  const full = path.join(ROOT_DIR, page);
  if (!fs.existsSync(full)) {
    errors.push(`Missing HTML page: ${page}`);
    continue;
  }
  const html = fs.readFileSync(full, 'utf8');
  let match;
  while ((match = attrPattern.exec(html)) !== null) {
    const ref = match[1].trim();
    if (
      !ref ||
      ref.startsWith('http://') ||
      ref.startsWith('https://') ||
      ref.startsWith('mailto:') ||
      ref.startsWith('tel:') ||
      ref.startsWith('#') ||
      ref.startsWith('data:')
    ) {
      continue;
    }
    const localRel = ref.split('#')[0].split('?')[0];
    if (!localRel) continue;
    const assetFull = path.resolve(ROOT_DIR, localRel);
    if (!fs.existsSync(assetFull)) {
      errors.push(`Broken reference in ${page}: "${ref}"`);
    }
  }
}

const dataSource = fs.readFileSync(path.join(ROOT_DIR, 'js/data.js'), 'utf8');
const imgPattern = /'(assets\/images\/[^']+)'/g;
let imgMatch;
while ((imgMatch = imgPattern.exec(dataSource)) !== null) {
  const rel = imgMatch[1];
  if (!fs.existsSync(path.join(ROOT_DIR, rel))) {
    errors.push(`Missing image referenced in js/data.js: "${rel}"`);
  }
}

if (errors.length > 0) {
  console.error('Static site verification failed:');
  for (const err of errors) {
    console.error(` - ${err}`);
  }
  process.exit(1);
}

console.log(
  `Verified ${HTML_PAGES.length} HTML pages, ${JS_FILES.length} JS modules, and all local assets cleanly.`
);
