# ATLAS Fullstack Upgrade — Changelog

All notable changes across the ATLAS fullstack autonomous transformation are documented herein.

## [1.2.0] — 2026-11-14 (Fullstack Release)

### Added
- **Live Express REST API**: Production-grade Express 5 backend deployed on Azure App Service Basic B1 Linux (`https://atlas-tenders-api-k79b.azurewebsites.net`).
- **Cloud Database Integration**: Integrated MongoDB Atlas M0 replica set in Azure `INDIA_CENTRAL` with automatic connection pooling, exponential backoff, and index provisioning (`users`, `companies`, `notes`, `savedTenders`, `feedback`).
- **Dual Repository Architecture**: Seamless runtime switching between in-memory mock repository (`memoryRepo`) for local isolated testing and MongoDB repository (`mongoRepo`) for persistent cloud operations.
- **Cryptographic Authentication**:
  - Node.js native `crypto.scrypt` password hashing (N=16384, r=8, p=1) with 16-byte cryptographically secure random salt.
  - Constant-time equality checks using `crypto.timingSafeEqual` and dummy timing attack mitigation against user enumeration.
  - HMAC-SHA256 JSON Web Tokens (JWT) with 8-hour expiry and token rotation on logout.
- **Multi-Tenant Isolation**: Secure user boundaries ensuring companies, private tender notes, and bookmarked tenders are strictly scoped to the authenticated `userId`.
- **In-App Feedback Survey Engine (`/#/feedback`)**:
  - Interactive 5-task verification checklist, 5 Likert rating dimensions (1-5), role selection, and optional comments.
  - Honeypot anti-spam defense (`website` hidden trap) and IP-based rate limiting (10 submissions per 15 minutes).
  - Public aggregate counter (`/api/feedback/summary`) and authenticated export endpoint (`/api/feedback/export`) protected by `x-export-key`.
  - Offline QR code generated at `public/qr/feedback.png`.
- **Automated Verification Suites**:
  - 29-request Postman Collection with Newman automated runner passing 35/35 assertions on live Azure API (`docs/newman-live.log`).
  - Playwright E2E smoke suite (`e2e/smoke.spec.js`) and automated screenshot runner (`scripts/captureScreenshotsAndVerify.mjs`).
  - 24 named reference screenshots in `docs/screenshots/` (12 desktop + 12 mobile across light and dark themes).
  - 64-second HD demo video recording in `demo/atlas-demo.mp4`.
  - 10 comprehensive persona testing logs in `docs/persona-tests/` and master summary `docs/PERSONA_TESTING.md`.

### Changed
- **Web Worker Architecture**: Upgraded offloading of 300-tender calculations to `engineWorker.js` with zero main-thread jank (60fps guaranteed).
- **Cartographic Optimization**: Swapped TopoJSON land data to 110m mesh, cutting initial map bundle size by 86% while maintaining crisp coastline fidelity.
- **Cloudflare Edge Deployment**: Deployed production frontend to Cloudflare Pages (`https://atlas-tenders.pages.dev`) with strict Content-Security-Policy headers permitting Azure API connections.
- **Store Hydration**: Enhanced `useAtlasStore` to automatically sync saved tenders and active company profiles with the cloud API on login, maintaining local-first offline fallback.

### Fixed
- Fixed array guard exceptions in `Steps.jsx` when company projects or certificates are undefined.
- Fixed null-safe mathematical bounds in radar score calculations in `strength.js`.
- Fixed nested interactive element WCAG 2.1 AA violations in `MetroMap.jsx`.
- Resolved mobile layout constraints on small screens (390x844).
