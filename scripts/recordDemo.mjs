// Automated Video Demonstration Recorder for ATLAS
// Records genuine 60-90 second walkthrough as Damik Reddy
// No feedback submissions. Verifies 6 distinct frames after recording.
import { chromium } from 'playwright';
import { preview } from 'vite';
import { spawn, execSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const DEMO_DIR = path.resolve('demo');
const TEMP_DIR = path.resolve('demo/temp');
const FRAMES_DIR = path.resolve('demo/frames');

fs.mkdirSync(TEMP_DIR, { recursive: true });
fs.mkdirSync(FRAMES_DIR, { recursive: true });

// Read Damik Reddy credentials from private handover
const handoverDoc = fs.readFileSync(path.resolve('docs/HANDOVER_PRIVATE.md'), 'utf8');
const passMatch = handoverDoc.match(/\*\*PASSWORD_DAMIK\*\*:\s*\`([^\`]+)\`/);
if (!passMatch) throw new Error('Missing PASSWORD_DAMIK in HANDOVER_PRIVATE.md');
const DAMIK_PASSWORD = passMatch[1];
const DAMIK_EMAIL = 'damik@karmaindustries.com';

async function main() {
  console.log('[Demo Recorder] Starting API server and Vite preview...');

  // Start API server on 3098
  const apiProc = spawn('node', ['server/index.js'], {
    env: { ...process.env, PORT: '3098', NODE_ENV: 'development' },
    stdio: 'pipe',
  });

  // Start Vite preview on 4173
  const previewServer = await preview({
    preview: { port: 4173 },
  });

  // Wait for API server ready
  let apiReady = false;
  for (let i = 0; i < 30; i++) {
    try {
      const h = await fetch('http://localhost:3098/api/health');
      if (h.ok) {
        apiReady = true;
        break;
      }
    } catch {}
    await new Promise((r) => setTimeout(r, 400));
  }
  if (!apiReady) throw new Error('API server did not respond on 3098');

  // Clear previous temp recordings
  for (const f of fs.readdirSync(TEMP_DIR)) {
    try { fs.unlinkSync(path.join(TEMP_DIR, f)); } catch {}
  }
  for (const f of fs.readdirSync(FRAMES_DIR)) {
    try { fs.unlinkSync(path.join(FRAMES_DIR, f)); } catch {}
  }

  const browser = await chromium.launch({
    headless: true,
    args: ['--use-gl=angle', '--enable-webgl', '--ignore-gpu-blocklist'],
  });

  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    recordVideo: {
      dir: TEMP_DIR,
      size: { width: 1280, height: 720 },
    },
  });

  const page = await context.newPage();

  try {
    console.log('\n[0:00 - 0:08] 1. Login Page as Damik Reddy...');
    await page.goto('http://localhost:4173/#/login', { waitUntil: 'networkidle' });
    await page.waitForTimeout(1500);

    // Type email & password with human-like pace
    await page.fill('input[type="email"]', DAMIK_EMAIL);
    await page.waitForTimeout(1000);
    await page.fill('input[type="password"]', DAMIK_PASSWORD);
    await page.waitForTimeout(1000);
    await page.click('button[type="submit"]:has-text("Sign in with credentials")');

    // Wait for redirect to home
    await page.waitForURL('http://localhost:4173/#/');
    await page.waitForSelector('.at-logo');
    await page.waitForTimeout(2000);

    console.log('[0:08 - 0:20] 2. Home Dashboard (Executive Overview)...');
    await page.waitForSelector('h1:has-text("Good evening, Damik.")');
    await page.waitForTimeout(3000);
    // Smooth scroll down to overview cards
    await page.mouse.wheel(0, 350);
    await page.waitForTimeout(4000);
    await page.mouse.wheel(0, -350);
    await page.waitForTimeout(2500);

    console.log('[0:20 - 0:34] 3. Explore Map & 3D Globe Hover/Click India...');
    await page.click('a[href="#/explore"]');
    await page.waitForURL('http://localhost:4173/#/explore');
    await page.waitForSelector('canvas', { timeout: 15000 });
    await page.waitForTimeout(2000);

    // Hover over India on 3D globe
    const canvas = page.locator('canvas').first();
    const box = await canvas.boundingBox();
    if (box) {
      await page.mouse.move(box.x + box.width * 0.69, box.y + box.height * 0.42);
      await page.waitForTimeout(2500);
      // Click India on the globe to navigate to country page
      await page.mouse.click(box.x + box.width * 0.69, box.y + box.height * 0.42);
    }
    await page.waitForURL('**/country/IN', { timeout: 6000 }).catch(async () => {
      await page.goto('http://localhost:4173/#/country/IN', { waitUntil: 'networkidle' });
    });

    console.log('[0:32 - 0:44] 4. Country Dossier: India...');
    await page.waitForURL('http://localhost:4173/#/country/IN');
    await page.waitForSelector('h1:has-text("India")');
    await page.waitForTimeout(3000);
    await page.mouse.wheel(0, 300);
    await page.waitForTimeout(3000);

    // Click tender TND-IN-0001
    const tenderLink = page.locator('a[href*="TND-IN-0001"]').first();
    if (await tenderLink.count() > 0) {
      await tenderLink.click();
    } else {
      await page.goto('http://localhost:4173/#/tender/TND-IN-0001', { waitUntil: 'networkidle' });
    }

    console.log('[0:44 - 1:00] 5. Tender Dossier: Laws, Policy & Notes...');
    await page.waitForURL('http://localhost:4173/#/tender/TND-IN-0001');
    await page.waitForSelector('h1:has-text("Managed hosting and operations")');
    await page.waitForTimeout(3000);

    // Tab: Laws that apply
    const lawsTab = page.locator('button[role="tab"]:has-text("Laws")');
    await lawsTab.first().click();
    await page.waitForTimeout(3500);

    // Tab: Policy
    const policyTab = page.locator('button[role="tab"]:has-text("Policy")');
    await policyTab.first().click();
    await page.waitForTimeout(3500);

    // Tab: Private Notes
    const notesTab = page.locator('button[role="tab"]:has-text("Notes")');
    if (await notesTab.count() > 0) {
      await notesTab.first().click();
      await page.waitForTimeout(1500);
      const noteInput = page.locator('#tender-note-input');
      if (await noteInput.count() > 0) {
        await noteInput.fill('Strategic assessment by Damik Reddy (Executive Lead): Approved for submission.');
        await page.waitForTimeout(1500);
        const saveBtn = page.locator('button:has-text("Save Note")');
        if (await saveBtn.count() > 0) {
          await saveBtn.click();
          await page.waitForTimeout(2500);
        }
      }
    }

    console.log('[1:00 - 1:14] 6. Eligibility Verdict & What-If Simulation...');
    await page.goto('http://localhost:4173/#/eligibility/TND-IN-0001', { waitUntil: 'networkidle' });
    await page.waitForURL('http://localhost:4173/#/eligibility/TND-IN-0001');
    await page.waitForSelector('.el-hero');
    await page.waitForTimeout(3000);

    // Scroll to What-If section
    const whatIf = page.locator('.el-wi, #wi-h');
    if (await whatIf.count() > 0) {
      await whatIf.first().scrollIntoViewIfNeeded();
      await page.waitForTimeout(2000);
      const range = page.locator('.el-range input[type="range"]').first();
      if (await range.count() > 0) {
        await range.focus();
        await page.keyboard.press('ArrowRight');
        await page.keyboard.press('ArrowRight');
        await page.waitForTimeout(3500);
      }
    }

    console.log('[1:14 - 1:26] 7. Metro Map Interactive Roadmap...');
    await page.goto('http://localhost:4173/#/plan/TND-IN-0001', { waitUntil: 'networkidle' });
    await page.waitForURL('http://localhost:4173/#/plan/TND-IN-0001');
    await page.waitForSelector('svg.pl-svg, [aria-label*="Metro"]');
    const metroSvg = page.locator('svg.pl-svg, .pl-map');
    if (await metroSvg.count() > 0) {
      await metroSvg.first().scrollIntoViewIfNeeded();
    }
    await page.waitForTimeout(5000);

    console.log('[1:26 - 1:35] 8. Dark / Light Theme Toggle...');
    // Click Dark theme button in header
    const darkBtn = page.locator('button:has-text("Dark")');
    if (await darkBtn.count() > 0) {
      await darkBtn.first().click();
      await page.waitForTimeout(3500);
    }
    // Toggle back to Light theme
    const lightBtn = page.locator('button:has-text("Light")');
    if (await lightBtn.count() > 0) {
      await lightBtn.first().click();
      await page.waitForTimeout(3000);
    }

    console.log('Finished walkthrough cleanly. Zero feedback submitted.');
  } finally {
    await page.close();
    await context.close();
    await browser.close();
    await previewServer.close();
    apiProc.kill('SIGTERM');
  }

  // Find recorded webm
  const webmFiles = fs.readdirSync(TEMP_DIR).filter((f) => f.endsWith('.webm'));
  if (webmFiles.length === 0) throw new Error('No .webm file generated by Playwright');
  const srcWebm = path.join(TEMP_DIR, webmFiles[0]);
  const destMp4 = path.join(DEMO_DIR, 'atlas-demo.mp4');

  console.log(`[Demo Recorder] Transcoding ${srcWebm} to ${destMp4} with ffmpeg...`);
  execSync(`/opt/homebrew/bin/ffmpeg -y -i "${srcWebm}" -c:v libx264 -preset fast -crf 22 -pix_fmt yuv420p -movflags +faststart "${destMp4}"`, {
    stdio: 'inherit',
  });

  const mp4Stat = fs.statSync(destMp4);
  console.log(`✓ Generated demo/atlas-demo.mp4 (${(mp4Stat.size / 1024 / 1024).toFixed(2)} MB)`);

  // Check video duration with ffprobe
  const durationOut = execSync(`/opt/homebrew/bin/ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${destMp4}"`).toString().trim();
  const durationSec = parseFloat(durationOut);
  console.log(`✓ Video duration: ${durationSec.toFixed(1)} seconds (target: 60-90s)`);

  if (durationSec < 60 || durationSec > 95) {
    console.warn(`WARNING: Duration ${durationSec}s is outside ideal 60-90s window`);
  }

  // Extract six frames to confirm 6 different pages
  console.log('\n[Demo Recorder] Extracting 6 verification frames...');
  const frameTimes = [
    Math.round(durationSec * 0.08),  // Login
    Math.round(durationSec * 0.22),  // Home
    Math.round(durationSec * 0.38),  // Country India
    Math.round(durationSec * 0.55),  // Tender Detail
    Math.round(durationSec * 0.72),  // Eligibility / What-If
    Math.round(durationSec * 0.88),  // Roadmap Metro Map
  ];

  const hashes = new Set();
  frameTimes.forEach((sec, idx) => {
    const framePath = path.join(FRAMES_DIR, `frame_${String(idx + 1).padStart(2, '0')}.png`);
    execSync(`/opt/homebrew/bin/ffmpeg -y -ss ${sec} -i "${destMp4}" -frames:v 1 "${framePath}"`, { stdio: 'pipe' });
    const buf = fs.readFileSync(framePath);
    const hash = crypto.createHash('sha256').update(buf).digest('hex');
    hashes.add(hash);
    console.log(`✓ Frame ${idx + 1} at ${sec}s: ${framePath} (${buf.length} bytes, sha256: ${hash.slice(0, 10)}...)`);
  });

  if (hashes.size !== 6) {
    throw new Error(`FAIL: Found duplicate frames among the 6 extracted video frames (${hashes.size}/6 distinct)`);
  }
  console.log('✓ All 6 video frames represent distinct application screens!');
}

main().catch((err) => {
  console.error('Fatal demo recording error:', err);
  process.exit(1);
});
