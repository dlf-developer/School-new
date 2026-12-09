import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const PUBLIC_DIR = path.join(ROOT, 'public');
const SCAN_TARGETS = ['src', 'dlf-next/src', 'dlf-next/scripts', 'index.html', 'dlf-next/index.html'];

function walkFiles(dirPath) {
  const results = [];
  if (!fs.existsSync(dirPath)) return results;
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full));
    } else if (entry.isFile()) {
      results.push(full);
    }
  }
  return results;
}

const publicAssets = walkFiles(PUBLIC_DIR)
  .map((abs) => '/' + path.relative(PUBLIC_DIR, abs).replace(/\\/g, '/'))
  .filter((rel) => /\.(webp|avif|pdf)$/i.test(rel));

const prefixes = ['/images/dlps/student-life', '/images/dlws/student-life'];
const targets = Array.from(new Set([...publicAssets, ...prefixes])).sort((a, b) => b.length - a.length);

const codeFiles = [];
for (const target of SCAN_TARGETS) {
  const abs = path.join(ROOT, target);
  if (!fs.existsSync(abs)) continue;
  const stat = fs.statSync(abs);
  if (stat.isFile()) {
    codeFiles.push(abs);
  } else if (stat.isDirectory()) {
    for (const f of walkFiles(abs)) {
      if (/\.(js|jsx|mjs|ts|tsx|css|html)$/i.test(f)) {
        codeFiles.push(f);
      }
    }
  }
}

let filesModified = 0;
let totalReplacements = 0;

for (const file of codeFiles) {
  let content = fs.readFileSync(file, 'utf8');
  const original = content;
  let fileHits = 0;

  for (const assetPath of targets) {
    const candidates = [assetPath];
    const encoded = encodeURI(assetPath);
    if (encoded !== assetPath) candidates.push(encoded);

    for (const candidate of candidates) {
      const escaped = candidate.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      // Match after ", ', `, or url( so we never re-prefix /media/... or external https://... paths
      const re = new RegExp(`(["'\`]|url\\()(${escaped})`, 'g');
      content = content.replace(re, (_full, lead, matched) => {
        fileHits++;
        return `${lead}/media${matched}`;
      });
    }
  }

  if (content !== original) {
    fs.writeFileSync(file, content, 'utf8');
    filesModified++;
    totalReplacements += fileHits;
    console.log(`[UPDATED] ${path.relative(ROOT, file)} (${fileHits} refs)`);
  }
}

console.log('--- MIGRATION SUMMARY ---');
console.log(`Assets tracked: ${publicAssets.length}`);
console.log(`Files scanned: ${codeFiles.length}`);
console.log(`Files modified: ${filesModified}`);
console.log(`Total path updates: ${totalReplacements}`);
