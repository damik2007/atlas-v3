// Create v2 Handover Zip Packages for ATLAS with Mandatory Secret Scanning
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'os';

const ATLAS_DIR = path.resolve('.');
const HANDOVER_DIR = path.resolve('handover');
const DOWNLOADS_DIR = '/Users/damikreddy/Downloads';

fs.mkdirSync(HANDOVER_DIR, { recursive: true });
fs.mkdirSync(DOWNLOADS_DIR, { recursive: true });

// Load forbidden secret patterns exclusively from local git-ignored files or env
const forbiddenStrings = [];

if (process.env.FORBIDDEN_SECRET_PATTERNS) {
  for (const item of process.env.FORBIDDEN_SECRET_PATTERNS.split(',')) {
    const cleaned = item.trim();
    if (cleaned) forbiddenStrings.push(cleaned);
  }
}

const handoverPath = path.join(ATLAS_DIR, 'docs/HANDOVER_PRIVATE.md');
if (fs.existsSync(handoverPath)) {
  const handoverDoc = fs.readFileSync(handoverPath, 'utf8');
  const secretEntries = [...handoverDoc.matchAll(/\*\*([A-Z_]+)\*\*:\s*`([^`]+)`/g)].map((m) => ({
    key: m[1],
    val: m[2],
  }));
  for (const s of secretEntries) {
    if (['DEMO_PASSWORD_A', 'DEMO_PASSWORD_B', 'PASSWORD_DAMIK', 'PASSWORD_RAGU', 'PASSWORD_ADITYA', 'JWT_SECRET', 'EXPORT_KEY'].includes(s.key)) {
      forbiddenStrings.push(s.val);
    }
  }
}

console.log(`[Packaging] Loaded ${forbiddenStrings.length} forbidden secret strings for verification scan.`);

// 1. Create atlas-docs-pack-v2.zip
console.log('\n[Packaging] Building atlas-docs-pack-v2.zip...');
const docsZipHandover = path.join(HANDOVER_DIR, 'atlas-docs-pack-v2.zip');
const docsZipDownloads = path.join(DOWNLOADS_DIR, 'atlas-docs-pack-v2.zip');

if (fs.existsSync(docsZipHandover)) fs.unlinkSync(docsZipHandover);
if (fs.existsSync(docsZipDownloads)) fs.unlinkSync(docsZipDownloads);

// Include: README_FIRST.txt docs facts diagrams code-samples screenshots demo qr project-info postman README.md
execSync(
  `zip -r -q "${docsZipHandover}" README_FIRST.txt docs facts diagrams code-samples screenshots demo qr project-info postman README.md -x "docs/HANDOVER_PRIVATE.md" "*.DS_Store" "*__MACOSX*"`,
  { cwd: ATLAS_DIR }
);
fs.copyFileSync(docsZipHandover, docsZipDownloads);

// 2. Create atlas-source-v2.zip
console.log('\n[Packaging] Building atlas-source-v2.zip...');
const sourceZipHandover = path.join(HANDOVER_DIR, 'atlas-source-v2.zip');
const sourceZipDownloads = path.join(DOWNLOADS_DIR, 'atlas-source-v2.zip');

if (fs.existsSync(sourceZipHandover)) fs.unlinkSync(sourceZipHandover);
if (fs.existsSync(sourceZipDownloads)) fs.unlinkSync(sourceZipDownloads);

execSync(
  `zip -r -q "${sourceZipHandover}" . -x "node_modules/*" "dist/*" "dist-deploy/*" ".git/*" "demo/temp/*" "demo/frames/*" "handover/*" "*.zip" "docs/HANDOVER_PRIVATE.md" ".env*" "*.key" "*.pem" "*.DS_Store" "*__MACOSX*"`,
  { cwd: ATLAS_DIR }
);
fs.copyFileSync(sourceZipHandover, sourceZipDownloads);

// 3. Perform Secret Scanning on both generated zips
console.log('\n[Packaging] 3. Performing automated secret scan on both generated archives...');

const tempScanDir = path.join(os.tmpdir(), `atlas-zip-scan-${Date.now()}`);
fs.mkdirSync(tempScanDir, { recursive: true });

function scanZip(zipPath, zipName) {
  console.log(`-> Scanning ${zipName}...`);
  const extractDir = path.join(tempScanDir, zipName.replace('.zip', ''));
  fs.mkdirSync(extractDir, { recursive: true });
  execSync(`unzip -q "${zipPath}" -d "${extractDir}"`);

  // Recursively inspect all text/code files
  let scannedCount = 0;
  let leaks = [];

  function walk(dir) {
    const files = fs.readdirSync(dir);
    for (const f of files) {
      const full = path.join(dir, f);
      const stat = fs.statSync(full);
      if (stat.isDirectory()) {
        walk(full);
      } else {
        // Skip binary multimedia
        if (/\.(png|jpg|jpeg|mp4|woff|woff2|ico|gz|zip)$/i.test(f)) continue;
        scannedCount++;
        const content = fs.readFileSync(full, 'utf8');
        for (const secret of forbiddenStrings) {
          if (content.includes(secret)) {
            leaks.push({ file: full.replace(extractDir, ''), secretSnippet: secret.slice(0, 3) + '***' });
          }
        }
      }
    }
  }

  walk(extractDir);
  console.log(`   Audited ${scannedCount} files in ${zipName}.`);

  if (leaks.length > 0) {
    console.error(`   FATAL: Detected ${leaks.length} secret leaks in ${zipName}:`, leaks);
    throw new Error(`Secret leak in ${zipName}`);
  } else {
    console.log(`   ✓ ZERO secrets or legacy admin credentials found in ${zipName}.`);
  }
}

scanZip(docsZipDownloads, 'atlas-docs-pack-v2.zip');
scanZip(sourceZipDownloads, 'atlas-source-v2.zip');

// Clean up scan dir
fs.rmSync(tempScanDir, { recursive: true, force: true });

// Print statistics & unzip -l headings
console.log('\n================================================================================');
console.log('                          FINAL PACKAGING REPORT');
console.log('================================================================================');

const docsStats = fs.statSync(docsZipDownloads);
const sourceStats = fs.statSync(sourceZipDownloads);

console.log(`\n1. ARCHIVE: atlas-docs-pack-v2.zip`);
console.log(`   Location: ${docsZipDownloads}`);
console.log(`   Size:     ${(docsStats.size / (1024 * 1024)).toFixed(2)} MB (${docsStats.size.toLocaleString()} bytes)`);
console.log(`   Contents Head:\n`);
const docsUnzip = execSync(`unzip -l "${docsZipDownloads}" | head -n 25`, { encoding: 'utf8' });
console.log(docsUnzip);

console.log(`\n2. ARCHIVE: atlas-source-v2.zip`);
console.log(`   Location: ${sourceZipDownloads}`);
console.log(`   Size:     ${(sourceStats.size / (1024 * 1024)).toFixed(2)} MB (${sourceStats.size.toLocaleString()} bytes)`);
console.log(`   Contents Head:\n`);
const sourceUnzip = execSync(`unzip -l "${sourceZipDownloads}" | head -n 25`, { encoding: 'utf8' });
console.log(sourceUnzip);

console.log('================================================================================');
console.log('✓ Packaging and Secret Verification Completed Successfully.');
