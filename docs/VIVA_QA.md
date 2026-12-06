# ATLAS Viva Examination Q&A (25 Core Questions)

### Q1: Why is there zero AI/LLM at runtime?
**A**: Public procurement and legal compliance require deterministic accountability. LLMs hallucinate non-existent statutes, produce stochastic results, introduce unpredictable latency, and create security/exfiltration risks. ATLAS relies entirely on deterministic algorithms, AST rule engines, and graph theory so every recommendation can be defended before a legal audit or procurement tribunal.

### Q2: What is the Critical Path and how does the roadmap engine calculate it?
**A**: The Critical Path is the sequence of dependent tasks that directly determines the minimum duration required to submit a tender. ATLAS implements the Critical Path Method (CPM): it performs a backward pass from the tender deadline (minus 2 buffer days) across business days. Tasks with zero slack ($\text{LatestStart} - \text{EarliestStart} = 0$) form the critical path, highlighted in saffron.

### Q3: How is win probability calculated, and why do you use shrinkage?
**A**: Raw historical win rates ($k/n$) suffer from severe variance with small sample sizes (e.g. 1 win out of 1 bid suggests a false 100% certainty). ATLAS applies Bayesian Laplace smoothing and Wilson score confidence intervals with hierarchical pooling across 4 tiers (Segment $\rightarrow$ Country/Category $\rightarrow$ Category $\rightarrow$ Global). This pulls extreme estimates safely toward the empirical prior.

### Q4: How does policy impact propagate across the platform?
**A**: In `src/engine/policy.js`, policy events contain declarative mutations (`set`, `multiply`, `add`) targeted at tender schema paths. When an amendment activates, `analyzePolicyImpact` re-evaluates all tenders against the user's profile immutably, computing a before-and-after verdict delta that surfaces in the Home alert banner, tender dossiers, and eligibility recheck views.

### Q5: Why did you choose React Router HashRouter over BrowserRouter?
**A**: Static hosting environments (like GitHub Pages or Amazon S3 without server rewrites) return 404 HTTP errors when deep-linking to path-based routes like `/tender/TND-01`. `HashRouter` keeps all routing client-side via the URL fragment identifier (`/#/tender/TND-01`), guaranteeing flawless multi-page navigation across any zero-configuration CDN or static hosting platform.

### Q6: How does security work on a static site without a backend?
**A**: 
1. **Edge Identity**: The authoritative security gate is Cloudflare Access (Zero Trust), verifying user email OTPs before assets are served.
2. **Hardened Headers**: Edge response headers include Strict Transport Security, `X-Frame-Options: DENY`, and nosniff.
3. **Strict CSP**: Content Security Policy disallows `unsafe-eval` and restricts script execution to bundled origin hashes.
4. **Data Privacy**: No client data is sent over the wire; state resides entirely in the user's browser `localStorage`.

### Q7: How was the dataset created, and why is it labelled as sample data?
**A**: Real public tenders contain proprietary commercial data and constantly expiring deadlines. Part 1 synthesizes a clean-room, mathematically realistic demonstration set of 42 countries, 300 tenders, 800 awards, and 60 legal clauses using day-offsets from `getToday()`. Labelling it clearly as sample data protects against legal liability while maintaining high educational fidelity.

### Q8: What would you build next?
**A**: Live automated ingestion workers on Cloudflare Workers parsing official e-procurement APIs (such as India's GeM, US SAM.gov, and EU TED), full multi-currency conversion with daily forex feeds, and end-to-end encrypted team collaboration for joint venture bid assemblies.

### Q9: How do you handle non-working days in the scheduling engine?
**A**: The roadmap engine includes a business day calendar module (`src/engine/schedule.js`) that automatically skips Saturdays and Sundays during both forward and backward CPM passes, preventing unrealistic weekend milestone obligations.

### Q10: How does the What-If simulator work?
**A**: `whatIf` creates an in-memory shallow clone of the user's company profile, overlays user-adjusted slider values (turnover, years in business, net worth), re-executes `checkEligibility` and `estimateWinProbability`, and returns the delta showing which checks newly passed or failed.

### Q11: What is the difference between a `GAP` and `NOT ELIGIBLE`?
**A**: `NOT ELIGIBLE` represents an insurmountable structural bar (e.g. nationality prohibition where joint ventures are disallowed). A `GAP` represents a remediable shortfall (e.g. missing ISO 27001 certification or insufficient standalone turnover where a JV partner can bridge the requirement).

### Q12: Why did you avoid heavy component libraries like Material UI or Ant Design?
**A**: Standard component libraries impose large bundle footprints, generic aesthetic templates, and heavy runtime CSS-in-JS overhead. ATLAS wraps lightweight, unstyled Radix UI primitives and themes them with custom CSS variables, fulfilling the "Explorer's Atlas" warm editorial aesthetic at a fraction of the bundle weight.

### Q13: How does the 3D globe fall back on low-power mobile hardware?
**A**: `GlobeHero` and `GlobeView` detect WebGL context availability via canvas probing (`window.WebGLRenderingContext`). If hardware acceleration is absent or fails to initialize, the view gracefully degrades to a responsive SVG Equal Earth projection powered by `d3-geo`.

### Q14: How does the search engine function without a server database?
**A**: We use `minisearch`, a client-side inverted index library. Tenders are indexed across title, summary, keywords, buyer name, and sector. Query tokens are scored using BM25+ with prefix matching and fuzzy term matching.

### Q15: Why is the bundle split into distinct chunks?
**A**: The complete Three.js and globe geometry runtime is over 1.8 MB. By utilizing dynamic imports (`React.lazy`), the initial application shell loads at only 207 KB gzipped. The heavy WebGL globe chunk is downloaded asynchronously only when the user navigates to the Explore Map.

### Q16: How does the application prevent secret leaks?
**A**: Zero backend keys exist. Pre-commit scans using regex patterns inspect staged code for AWS, GitHub, or API key strings. All credentials in documentation are referenced abstractly by environment variable names.

### Q17: What is the significance of the 14-day dependency supply-chain check?
**A**: Open-source package compromise (typosquatting or account takeovers) typically gets discovered and revoked within several days of publishing. Enforcing a strict 14-day minimum package age prevents the installation of unvetted, newly released malicious versions.

### Q18: How does the design system ensure accessibility?
**A**: Contrast ratios exceed 13:1 in both light and dark themes (surpassing WCAG AA 4.5:1), interactive elements have a minimum 44px tap target, focus indicators use a prominent 2px saffron outline, and animations respect `prefers-reduced-motion: reduce`.

### Q19: How do you handle calendar integration?
**A**: ATLAS generates standard RFC-5545 compliant `.ics` files client-side. The file encodes submission milestones, pre-bid conferences, and final deadlines with UTC timestamps and line folding, allowing one-click import into Outlook, Google Calendar, or Apple Calendar.

### Q20: How are red flags determined on a tender?
**A**: Nine deterministic rules inspect tender metrics: deadline under 3 days, contract value exceeding 5x bonding capacity, EMD exceeding 3% of contract value, requirement for local incorporation, and historical buyer single-bidder rates exceeding 40%.

### Q21: What role does Zustand play compared to Redux?
**A**: Zustand provides a boilerplate-free, hook-based reactive state store with a tiny 1 KB footprint. It supports atomic subscriptions, preventing unnecessary re-renders across sibling components while seamlessly syncing to `localStorage`.

### Q22: How does the price guide suggest sensible bid amounts?
**A**: Rather than guessing, the price guide analyzes winning discount percentages on past peer tenders within the same category and country. It identifies the 25th, 50th, and 75th percentiles to recommend conservative, competitive, and aggressive bid corridors.

### Q23: Why is there an "Easy Words" toggle?
**A**: Legal and procurement documentation is saturated with complex jargon (e.g. liquidated damages, QCBS, EMD, corrigendum). Toggling `Easy Words` replaces technical phrasing with 8th-grade reading level plain English and activates interactive hover definitions for all procurement terms.

### Q24: What is the benefit of the Natural Earth 50m TopoJSON dataset over 110m?
**A**: The 110m resolution map aggregates or omits small island nations and city-states such as Singapore, Bahrain, and Mauritius. The 50m dataset preserves recognizable national coastlines and sovereign entities critical for international procurement tracking.

### Q25: How do you guarantee zero flash of unstyled content (FOUC) when switching themes?
**A**: A synchronous pre-paint `<script>` tag is placed in `index.html` before the application bundle loads. It reads the user's preference from `localStorage` (or matches `prefers-color-scheme`) and immediately sets `data-theme` on the `<html>` root before the browser paints the first frame.

### Q26: How does the full-stack architecture extend the original client-only design?
**A**: The full-stack upgrade introduces a production Express 5 REST API on Azure App Service Basic B1 Linux connected to a cloud-managed MongoDB Atlas M0 replica set in Azure Central India. It adds persistent multi-tenant CRUD (companies, private tender notes, bookmarked tenders), user accounts with real cryptographic authentication, an in-app feedback survey, and an authorized XML catalog export endpoint, while maintaining seamless offline local-first fallback if network access is disconnected.

### Q27: Why did you choose Node.js native `crypto.scrypt` over bcrypt?
**A**: `scrypt` is a memory-hard key derivation function (KDF) standardized by RFC 7914. Unlike standard iterative hashes (like bcrypt or PBKDF2), scrypt requires significant RAM ($N=16384, r=8, p=1$), making hardware-accelerated attacks using GPUs or custom ASICs prohibitively expensive. In addition, using Node's native `crypto.scrypt` avoids third-party C++ binary binding vulnerabilities (such as node-gyp build failures or ABI mismatches across operating systems).

### Q28: How does the backend defend against timing attacks on authentication?
**A**: ATLAS implements two layers of timing defense:
1. **Constant-time hash comparison**: `crypto.timingSafeEqual` is used so that string comparison latency does not reveal prefix byte matches.
2. **User enumeration mitigation**: When a non-existent email is submitted, the server executes a dummy `crypto.scrypt` hash against a constant entropy string before returning `401 Unauthorized`. This ensures that valid and invalid email lookups take an identical ~60-70ms to respond, completely eliminating side-channel timing leaks.

### Q29: What is the Dual Repository pattern and why is it used?
**A**: The backend repository interface (`server/repo/`) defines abstract contracts for user, company, note, saved tender, and feedback persistence. Two implementations exist:
- `memoryRepo.js`: An in-memory JavaScript Map store used for lightning-fast, zero-network unit and integration testing.
- `mongoRepo.js`: The production MongoDB driver client managing connection pools, indices, and transactions.
This allows the entire test suite (253 tests) to run locally in under 5 seconds without requiring an active database or network connection.

### Q30: How is multi-tenant isolation enforced in the database?
**A**: Multi-tenancy is strictly isolated at the query layer. In `mongoRepo.js`, every find, update, and delete operation includes the authenticated user's `userId` as an immutable filter clause (`{ _id: new ObjectId(id), userId }`). Furthermore, unique compound indices (e.g. `{ userId: 1, tenderId: 1 }` on `savedTenders`) prevent race conditions and cross-tenant pollution at the database engine level.

### Q31: How does the in-app feedback survey prevent automated spam without annoying CAPTCHAs?
**A**: ATLAS uses a multi-layered defense:
1. **Honeypot Trap**: A hidden form field `website` styled with `display: none` and `tabIndex={-1}` is present in the DOM. Human users never interact with it, but automated bots typically populate every input field. Any submission containing data in the honeypot is immediately rejected with HTTP 400.
2. **IP Rate Limiting**: `express-rate-limit` throttles submission frequency to a maximum of 10 submissions per 15-minute window per IP.
3. **Zod Schema Validation**: Strict input boundary sanitation with length constraints on comments and required bounds (1-5) on ratings.

### Q32: Why did you offload calculation engines to a Web Worker?
**A**: Evaluating 300 tenders across 2,100+ clauses, multiple criteria (turnover, bonding, experience, geographic limits), and policy deltas involves heavy synchronous matrix calculations. Executing this on the main JavaScript thread causes noticeable dropped frames ("jank") during user typing or globe rotation. Offloading to `engineWorker.js` via the Web Worker API runs the computation on a background CPU thread, guaranteeing a constant 60fps UI refresh rate.

### Q33: How does the Fast Bootstrap endpoint optimize initial application loading?
**A**: Traditional SPAs suffer from network waterfalls: fetch user profile $\rightarrow$ fetch company $\rightarrow$ fetch saved tenders $\rightarrow$ fetch notes (4 sequential HTTP round-trips). ATLAS provides `GET /api/bootstrap`, which executes parallel database queries on the server and returns the authenticated user, active company, and saved tender IDs in a single compressed JSON response, cutting initial dashboard hydration time by over 70%.

### Q34: How did you overcome Azure App Service Oryx build deployment timeouts?
**A**: Azure's default Oryx build container ran a full `npm install` on the root monorepo, which took over 600 seconds and timed out due to heavy 3D visualization packages (Three.js, Globe.gl, D3). We solved this by creating a lightweight `dist-deploy/` directory containing strictly the 11 server production dependencies, pre-installing dependencies, setting `ENABLE_ORYX_BUILD=false` and `SCM_DO_BUILD_DURING_DEPLOYMENT=false`, and deploying via `az webapp deploy --type zip`. This reduced deployment time from 10+ minutes to 15 seconds.

### Q35: What cloud services are used, and what are their operational costs?
**A**: The entire production platform operates at **$0.00 incremental cost**:
- **Cloudflare Pages**: Free tier for global edge CDN hosting and asset caching.
- **Microsoft Azure App Service**: Basic B1 Linux ($13/month) fully covered by Azure for Students $100 annual credit.
- **MongoDB Atlas**: M0 free tier replica set in Azure Central India (512 MB storage, shared RAM, zero cost forever).
All operational expenses remain 100% within free and student-allotted quotas.
