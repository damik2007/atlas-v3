// Verify zero console errors across all routes in both light and dark themes (local & live)
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROUTES = [
  '/#/',
  '/#/explore',
  '/#/country/IN',
  '/#/tender/TND-IN-0001',
  '/#/compare',
  '/#/saved',
  '/#/company',
  '/#/eligibility/TND-IN-0001',
  '/#/plan/TND-IN-0001',
  '/#/history',
  '/#/news',
  '/#/help',
  '/#/about',
  '/#/feedback',
];

async function main() {
  console.log('[Console Error Audit] Starting local API server on port 3098...');
  const apiServer = spawn('node', ['server/index.js'], {
    env: { ...process.env, PORT: '3098', NODE_ENV: 'development' },
    stdio: 'pipe',
  });

  // Wait for API server health
  let apiReady = false;
  for (let i = 0; i < 30; i++) {
    try {
      const h = await fetch('http://localhost:3098/api/health');
      if (h.ok) {
        apiReady = true;
        break;
      }
    } catch {}
    await new Promise((r) => setTimeout(r, 300));
  }

  if (!apiReady) {
    apiServer.kill();
    throw new Error('API server failed to start on port 3098');
  }
  console.log('✓ API server is healthy.');

  console.log('[Console Error Audit] Starting frontend preview server on port 4173...');
  const previewServer = spawn('npx', ['vite', 'preview', '--port', '4173'], { stdio: 'pipe' });

  // Wait for preview server
  let previewReady = false;
  for (let i = 0; i < 30; i++) {
    try {
      const h = await fetch('http://localhost:4173/');
      if (h.ok) {
        previewReady = true;
        break;
      }
    } catch {}
    await new Promise((r) => setTimeout(r, 300));
  }

  if (!previewReady) {
    apiServer.kill();
    previewServer.kill();
    throw new Error('Preview server failed to start on port 4173');
  }
  console.log('✓ Preview server is healthy.');

  const browser = await chromium.launch();
  let totalErrors = 0;

  try {
    for (const theme of ['light', 'dark']) {
      console.log(`\n=== Auditing Local Stack (Theme: ${theme.toUpperCase()}) ===`);
      const context = await browser.newContext({
        viewport: { width: 1440, height: 900 },
        colorScheme: theme,
      });

      const page = await context.newPage();
      const errors = [];

      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          const text = msg.text();
          if (!text.includes('favicon.ico')) {
            errors.push(text);
          }
        }
      });

      page.on('pageerror', (err) => {
        errors.push(`Page Error: ${err.message}`);
      });

      // Seed local storage with Damik user auth
      await page.goto('http://localhost:4173/#/login');
      await page.evaluate((th) => {
        localStorage.setItem('atlas:auth', JSON.stringify({
          token: 'mock-verify-token',
          user: { name: 'Damik Reddy', email: 'damik@karmaindustries.com', role: 'Executive Lead & MD' }
        }));
        localStorage.setItem('atlas:theme', th);
        document.documentElement.setAttribute('data-theme', th);
      }, theme);

      for (const route of ROUTES) {
        const errCountBefore = errors.length;
        await page.goto(`http://localhost:4173${route}`, { waitUntil: 'networkidle' });
        await page.waitForTimeout(600);
        const newErrors = errors.slice(errCountBefore);
        if (newErrors.length > 0) {
          console.error(`❌ [${theme}] ${route} -> ${newErrors.length} errors:`, newErrors);
          totalErrors += newErrors.length;
        } else {
          console.log(`✓ [${theme}] ${route} -> 0 console errors`);
        }
      }

      await context.close();
    }
  } finally {
    await browser.close();
    apiServer.kill();
    previewServer.kill();
  }

  if (totalErrors === 0) {
    console.log('\n✅ ALL ROUTES AUDITED LOCALLY IN LIGHT & DARK THEMES WITH ZERO CONSOLE ERRORS!');
  } else {
    console.error(`\n❌ FAILED: Found ${totalErrors} console errors.`);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
