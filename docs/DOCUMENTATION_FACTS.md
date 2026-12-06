# ATLAS Platform — Verified Documentation Facts & Empirical Metrics

**Last Updated:** 2026-11-15  
**Git Commit Hash:** `4f28bb203d375a7f89c353f40699987e08a38823`  
**Automated Generator:** `scripts/buildFacts.mjs`  

---

## 1. Verified Data Catalog Metrics
All counts below are verified from static AST parsing and data schema validation in `src/data/`:
- **Supported Sovereign Countries**: **42** (defined in `src/data/countries.js`)
- **Catalogued Public Tenders**: **300** (270 generated + 30 curated hero tenders)
- **Mandatory & Scored Contract Clauses**: **60** clauses (in `src/data/clauses.json`)
- **Historical Public Awards**: **800** awards (in `src/data/generated/awards.json`)
- **Statutory Policy Events**: **40** active gazette/regulatory events (in `src/data/policyEvents.json`)
- **Procurement Glossary Terms**: **77** terms (in `src/data/glossary.json`)
- **Industry Sectors**: **13** procurement sectors (in `src/data/sectors.js`)
- **Recognized Certifications**: **18** international standards (ISO, CMMI, etc.)

---

## 2. Infrastructure & Hosting Specifications
- **Frontend URL**: `https://atlas-tenders.pages.dev`
- **Frontend Hosting**: Cloudflare Pages Global Anycast CDN (Edge network, 300+ PoPs)
- **API URL**: `https://atlas-tenders-api-k79b.azurewebsites.net`
- **API Compute**: Azure App Service Linux Basic B1 (1 vCPU, 1.75 GB RAM, Python/Node runtime). *Funded via educational/student sponsorship credits ($0 out-of-pocket for student evaluation; retail list price $13.14/month).*
- **Cloud Database**: MongoDB Atlas M0 Replica Set (Region: Azure `INDIA_CENTRAL`, Cluster: `atlas-cluster`)
- **Database Name**: `atlas_production`
- **Database Collections**: `users`, `companies`, `notes`, `savedTenders`, `feedback`
- **Production Feedback Count**: **0 verified responses** (`n: 0` confirmed; automated test probes isolated to memory mocks)

---

## 3. Test Suites & Verification Coverage
- **Vitest Unit & Integration Suites**: **24 test files**
- **Total Vitest Tests**: **253 tests** (**100% passing**, 0 failing, 0 skipped)
- **Newman API Regression Suite**: **29 requests**, **35 assertions** (**100% passing** against live Azure production)
- **Average Live API Latency**: **75 ms** (measured across 5 core production endpoints)
- **WCAG 2.1 AA Violations**: **0** automated violations detected by `@axe-core/playwright`
- **Reference Screenshots**: **28 high-resolution PNGs** under `screenshots/` with verified SHA-256 uniqueness
- **Demonstration Video**: **1 HD MP4 walkthrough** (`demo/atlas-demo.mp4`, duration: 66.7s, authenticated as Damik Reddy)
- **Persona Test Walkthroughs**: **10 automated personas** under `docs/persona-tests/` with Playwright DOM evidence

---

## 4. Frontend Performance & Core Web Vitals (Real Measured Scores)
Audited via Google Lighthouse 12 on production Cloudflare Pages:
- **Mobile Lighthouse Performance**: **88 - 91 / 100** (Home 91, Tender 88, Explore 91, Plan 90)
- **Desktop Lighthouse Performance**: **98 - 100 / 100**
- **Accessibility Score**: **100 / 100** (Desktop & Mobile)
- **Best Practices Score**: **100 / 100** (Desktop & Mobile)
- **SEO Score**: **100 / 100** (Desktop & Mobile)
- **Cumulative Layout Shift (CLS)**: **0.000**
- **Total Blocking Time (TBT)**: **40 - 70 ms** (Mobile simulated slow 4G), **0 ms** (Desktop)
- **First Contentful Paint (FCP)**: **1.1 s** (Mobile), **0.4 s** (Desktop)
- **Production Bundle**: TopoJSON Cartography **106 kB**, Main App Bundle **368 kB** (120 kB gzip), React Vendor **164 kB** (53 kB gzip)
