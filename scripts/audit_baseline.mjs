import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs';

const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const BASE_URL = process.env.AUDIT_URL || 'http://localhost:4173';

const ROUTES = [
  '/login',
  '/',
  '/explore',
  '/country/IN',
  '/tender/TND-IN-0001',
  '/compare',
  '/saved',
  '/company',
  '/eligibility/TND-IN-0001',
  '/plan',
  '/plan/TND-IN-0001',
  '/history',
  '/news',
  '/help',
  '/about',
  '/non-existent-bad-route-404',
];

const VIEWPORTS = [
  { name: 'desktop', width: 1280, height: 800 },
  { name: 'mobile', width: 390, height: 844, isMobile: true, hasTouch: true },
];

const THEMES = ['light', 'dark'];

async function runAudit() {
  console.log(`Starting baseline audit against ${BASE_URL}...`);
  const browser = await chromium.launch({
    executablePath: CHROME_PATH,
    headless: true,
  });

  const findings = {
    url: BASE_URL,
    timestamp: new Date().toISOString(),
    routesAudited: ROUTES.length,
    viewports: VIEWPORTS.map(v => v.name),
    themes: THEMES,
    summary: { p0: 0, p1: 0, p2: 0 },
    issues: [],
    axeViolations: [],
    overflows: [],
    consoleErrors: [],
    failedRequests: [],
  };

  for (const vp of VIEWPORTS) {
    for (const theme of THEMES) {
      console.log(`\n=== Auditing Viewport: ${vp.name} (${vp.width}x${vp.height}) | Theme: ${theme} ===`);
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        isMobile: vp.isMobile || false,
        hasTouch: vp.hasTouch || false,
      });

      // Pre-seed localStorage with authenticated demo user
      await context.addInitScript(({ theme }) => {
        const store = {
          state: {
            theme,
            user: { name: 'Damik Reddy', email: 'damik@karmaindustries.com', role: 'Executive Lead & MD', demo: true },
            company: {
              id: 'co-demo',
              name: 'Nirmaan Digital Systems Pvt Ltd',
              country: 'IN',
              turnoverUSD: 4200000,
              yearsInBusiness: 7,
              netWorthUSD: 1800000,
              certifications: ['ISO 9001', 'ISO 27001'],
              similarProjects: [{ valueUSD: 1200000, year: 2024, clientCountry: 'IN' }],
            },
            saved: ['TND-IN-0001', 'TND-AE-0001'],
            compare: ['TND-IN-0001', 'TND-IN-0002'],
            checklists: {},
            easyWords: false,
            policyPreviewProposed: false,
          },
          version: 0,
        };
        localStorage.setItem('atlas:v1', JSON.stringify(store));
      }, { theme });

      const page = await context.newPage();

      const pageConsoleErrors = [];
      const pageFailedReqs = [];

      page.on('console', (msg) => {
        if (msg.type() === 'error') {
          pageConsoleErrors.push(msg.text());
        }
      });

      page.on('requestfailed', (req) => {
        pageFailedReqs.push(`${req.method()} ${req.url()} - ${req.failure()?.errorText}`);
      });

      for (const route of ROUTES) {
        const targetUrl = `${BASE_URL}/#${route}`;
        pageConsoleErrors.length = 0;
        pageFailedReqs.length = 0;

        try {
          await page.goto(targetUrl, { waitUntil: 'domcontentloaded', timeout: 15000 });
          await page.waitForTimeout(1000); // Allow lazy-loaded chunks and three.js to init

          // 1. Check Console Errors
          if (pageConsoleErrors.length > 0) {
            for (const err of pageConsoleErrors) {
              findings.consoleErrors.push({ route, vp: vp.name, theme, error: err });
            }
          }

          // 2. Check Failed Requests
          if (pageFailedReqs.length > 0) {
            for (const req of pageFailedReqs) {
              findings.failedRequests.push({ route, vp: vp.name, theme, req });
            }
          }

          // 3. Check Horizontal Layout Overflow
          const overflow = await page.evaluate(() => {
            const docWidth = document.documentElement.scrollWidth;
            const winWidth = window.innerWidth;
            const bodyWidth = document.body.scrollWidth;
            const maxW = Math.max(docWidth, bodyWidth);
            return {
              hasOverflow: maxW > winWidth + 1,
              scrollWidth: maxW,
              innerWidth: winWidth,
              diff: maxW - winWidth,
            };
          });

          if (overflow.hasOverflow) {
            findings.overflows.push({
              route,
              vp: vp.name,
              theme,
              diff: overflow.diff,
              scrollWidth: overflow.scrollWidth,
              innerWidth: overflow.innerWidth,
            });
            console.log(`  [OVERFLOW] ${route} (${vp.name}, ${theme}): ${overflow.diff}px excess width`);
          }

          // 4. Run Axe Core for Serious & Critical violations (sampled on key pages)
          if (['/', '/explore', '/tender/TND-IN-0001', '/company', '/plan/TND-IN-0001'].includes(route) && theme === 'light') {
            try {
              const axeResults = await new AxeBuilder({ page })
                .withTags(['wcag2a', 'wcag2aa'])
                .disableRules(['color-contrast']) // We test contrast separately for dark/light themes
                .analyze();

              const criticalOrSerious = axeResults.violations.filter(v => ['critical', 'serious'].includes(v.impact));
              if (criticalOrSerious.length > 0) {
                for (const v of criticalOrSerious) {
                  findings.axeViolations.push({
                    route,
                    vp: vp.name,
                    id: v.id,
                    impact: v.impact,
                    help: v.help,
                    nodes: v.nodes.length,
                  });
                  console.log(`  [AXE] ${route} (${vp.name}): ${v.impact} - ${v.help} (${v.id})`);
                }
              }
            } catch (axeErr) {
              console.warn(`  [AXE WARN] Error running axe on ${route}:`, axeErr.message);
            }
          }

          console.log(`  ✓ ${route} checked (${vp.name}, ${theme})`);
        } catch (navErr) {
          console.error(`  ✗ Error navigating to ${targetUrl}:`, navErr.message);
          findings.issues.push({
            severity: 'P0',
            route,
            vp: vp.name,
            theme,
            message: `Navigation failed: ${navErr.message}`,
          });
        }
      }

      await context.close();
    }
  }

  await browser.close();

  // Categorize issues
  // P0: Crash, blank screen, navigation failure, critical console errors
  // P1: Layout overflow, serious a11y, broken core flow
  // P2: Polish, minor console logs, minor axe suggestions
  for (const ov of findings.overflows) {
    findings.summary.p1++;
    findings.issues.push({
      severity: 'P1',
      type: 'Layout Overflow',
      route: ov.route,
      viewport: ov.vp,
      theme: ov.theme,
      details: `${ov.diff}px horizontal overflow (scrollWidth: ${ov.scrollWidth}px, innerWidth: ${ov.innerWidth}px)`,
    });
  }

  for (const ax of findings.axeViolations) {
    const sev = ax.impact === 'critical' ? 'P0' : 'P1';
    findings.summary[sev.toLowerCase()]++;
    findings.issues.push({
      severity: sev,
      type: 'A11y Violation',
      route: ax.route,
      viewport: ax.vp,
      details: `${ax.impact}: ${ax.help} (${ax.id}) across ${ax.nodes} nodes`,
    });
  }

  for (const err of findings.consoleErrors) {
    findings.summary.p1++;
    findings.issues.push({
      severity: 'P1',
      type: 'Console Error',
      route: err.route,
      viewport: err.vp,
      theme: err.theme,
      details: err.error,
    });
  }

  fs.writeFileSync('docs/audit_baseline_results.json', JSON.stringify(findings, null, 2));
  console.log('\n=== AUDIT COMPLETE ===');
  console.log(`P0 Issues: ${findings.summary.p0}`);
  console.log(`P1 Issues: ${findings.summary.p1}`);
  console.log(`P2 Issues: ${findings.summary.p2}`);
  console.log('Results written to docs/audit_baseline_results.json');
}

runAudit().catch(err => {
  console.error('Audit fatal error:', err);
  process.exit(1);
});
