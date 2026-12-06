// Create Handover Zip Packages for Degree Submission
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'os';

const ATLAS_DIR = path.resolve('.');
const HANDOVER_DIR = path.resolve('handover');
const DOWNLOADS_DIR = path.join(os.homedir(), 'Downloads');

fs.mkdirSync(HANDOVER_DIR, { recursive: true });
fs.mkdirSync(DOWNLOADS_DIR, { recursive: true });

console.log('[Packaging] Creating atlas-docs-pack.zip...');
const docsZipHandover = path.join(HANDOVER_DIR, 'atlas-docs-pack.zip');
const docsZipDownloads = path.join(DOWNLOADS_DIR, 'atlas-docs-pack.zip');

// Remove existing
if (fs.existsSync(docsZipHandover)) fs.unlinkSync(docsZipHandover);
if (fs.existsSync(docsZipDownloads)) fs.unlinkSync(docsZipDownloads);

// Create docs pack (exclude private secret files)
execSync(`zip -r "${docsZipHandover}" docs postman README.md demo -x "docs/HANDOVER_PRIVATE.md"`, {
  cwd: ATLAS_DIR,
  stdio: 'inherit',
});
fs.copyFileSync(docsZipHandover, docsZipDownloads);

console.log('[Packaging] Creating atlas-source.zip...');
const sourceZipHandover = path.join(HANDOVER_DIR, 'atlas-source.zip');
const sourceZipDownloads = path.join(DOWNLOADS_DIR, 'atlas-source.zip');

if (fs.existsSync(sourceZipHandover)) fs.unlinkSync(sourceZipHandover);
if (fs.existsSync(sourceZipDownloads)) fs.unlinkSync(sourceZipDownloads);

// Create clean source archive
execSync(
  `zip -r "${sourceZipHandover}" . -x "node_modules/*" "dist/*" "dist-deploy/*" ".git/*" "demo/temp/*" "handover/*" "*.zip" "docs/HANDOVER_PRIVATE.md" ".env*" "*.key" "*.pem"`,
  {
    cwd: ATLAS_DIR,
    stdio: 'inherit',
  }
);
fs.copyFileSync(sourceZipHandover, sourceZipDownloads);

const docsStats = fs.statSync(docsZipHandover);
const sourceStats = fs.statSync(sourceZipHandover);

console.log(`✓ atlas-docs-pack.zip created: ${(docsStats.size / 1024 / 1024).toFixed(2)} MB`);
console.log(`✓ atlas-source.zip created: ${(sourceStats.size / 1024 / 1024).toFixed(2)} MB`);
console.log(`✓ Copied to ${DOWNLOADS_DIR}`);
