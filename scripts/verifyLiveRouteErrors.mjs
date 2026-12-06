import { chromium } from 'playwright';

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
  const browser = await chromium.launch();
  let totalErrors = 0;

  for (const theme of ['light', 'dark']) {
    console.log(`\n=== Auditing Live Site (https://atlas-tenders.pages.dev) Theme: ${theme.toUpperCase()} ===`);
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

    await page.goto('https://atlas-tenders.pages.dev/#/login');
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
      await page.goto(`https://atlas-tenders.pages.dev${route}`, { waitUntil: 'networkidle' });
      await page.waitForTimeout(700);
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

  await browser.close();

  if (totalErrors === 0) {
    console.log('\n✅ ALL ROUTES AUDITED ON LIVE SITE IN LIGHT & DARK THEMES WITH ZERO CONSOLE ERRORS!');
  } else {
    console.error(`\n❌ FAILED: Found ${totalErrors} console errors on live site.`);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
