import { execSync } from 'node:child_process';
import fs from 'node:fs';

const BASE_URL = 'http://localhost:4173';
const ROUTES = [
  { path: '/', name: 'Home (/)' },
  { path: '/explore', name: 'Explore (/explore)' },
  { path: '/tender/TND-IN-0001', name: 'Tender (/tender/TND-IN-0001)' },
  { path: '/plan/TND-IN-0001', name: 'Plan (/plan/TND-IN-0001)' },
];

const PRESETS = [
  { name: 'Mobile', flag: '' },
  { name: 'Desktop', flag: '--preset=desktop' },
];

fs.mkdirSync('docs/lighthouse_baseline', { recursive: true });

const results = [];

for (const r of ROUTES) {
  for (const p of PRESETS) {
    const slug = `${r.name.replace(/[^a-zA-Z0-9]/g, '_')}_${p.name.toLowerCase()}`;
    const outPath = `docs/lighthouse_baseline/${slug}.json`;
    const targetUrl = `${BASE_URL}/#${r.path}`;
    console.log(`Running Lighthouse for ${r.name} [${p.name}]...`);

    const cmd = `lighthouse "${targetUrl}" ${p.flag} --chrome-flags="--headless=new --no-sandbox --user-data-dir=/tmp/atlas-lh-profile" --no-enable-error-reporting --output=json --output-path="${outPath}" --only-categories=performance,accessibility,best-practices,seo`;
    try {
      execSync(cmd, { stdio: 'ignore' });
      const data = JSON.parse(fs.readFileSync(outPath, 'utf8'));
      const perf = Math.round((data.categories.performance?.score || 0) * 100);
      const a11y = Math.round((data.categories.accessibility?.score || 0) * 100);
      const bp = Math.round((data.categories['best-practices']?.score || 0) * 100);
      const seo = Math.round((data.categories.seo?.score || 0) * 100);
      const fcp = data.audits['first-contentful-paint']?.displayValue || '-';
      const lcp = data.audits['largest-contentful-paint']?.displayValue || '-';
      const tbt = data.audits['total-blocking-time']?.displayValue || '-';
      const cls = data.audits['cumulative-layout-shift']?.displayValue || '-';

      results.push({
        route: r.name,
        device: p.name,
        perf,
        a11y,
        bp,
        seo,
        fcp,
        lcp,
        tbt,
        cls,
      });
      console.log(`  ✓ ${r.name} [${p.name}]: Perf=${perf}, A11y=${a11y}, LCP=${lcp}, TBT=${tbt}, CLS=${cls}`);
    } catch (err) {
      console.error(`  ✗ Error running lighthouse for ${r.name}:`, err.message);
    }
  }
}

// Generate Markdown Table
let md = `# ATLAS Performance & Optimization Report\n\n`;
md += `Generated: ${new Date().toISOString()}\n\n`;
md += `## Phase 1: Baseline Audit (Local Production Preview)\n\n`;
md += `| Page / Route | Device | Performance | Accessibility | Best Practices | SEO | FCP | LCP | TBT | CLS |\n`;
md += `|---|---|---|---|---|---|---|---|---|---|\n`;

for (const res of results) {
  md += `| ${res.route} | ${res.device} | **${res.perf}** | ${res.a11y} | ${res.bp} | ${res.seo} | ${res.fcp} | ${res.lcp} | ${res.tbt} | ${res.cls} |\n`;
}

md += `\n### Baseline Observations & Key Bottlenecks\n`;
md += `- **Three.js / Globe loading**: Interactive 3D globe assets (~1.9MB vendor-globe chunk) and TopoJSON (~754KB) impact mobile TBT and LCP on \`/explore\` and initial home load.\n`;
md += `- **Engine execution on main thread**: Matching, eligibility, roadmap, and policy evaluation currently run on the main UI thread during render cycles.\n`;
md += `- **Action items for Phase 2 Speed Sprint**:\n`;
md += `  1. Web Worker delegation for engine calculations with main-thread parity tests.\n`;
md += `  2. Build-time precomputation for country stats and MiniSearch serialized indices.\n`;
md += `  3. Data diet: Lazy country-specific tender chunking and award data deferral.\n`;
md += `  4. Static SVG map placeholder prior to 3D canvas initialization.\n`;

fs.writeFileSync('docs/PERFORMANCE_REPORT.md', md);
console.log('\nReport written to docs/PERFORMANCE_REPORT.md');
