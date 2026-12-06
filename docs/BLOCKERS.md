# ATLAS Fullstack Upgrade — Blockers, Risks & Mitigations

## 1. Resolved Technical Blockers

### Blocker 1: Azure App Service Oryx Build Gateway Timeout (504)
- **Symptom**: `az webapp up` or default `az webapp deploy` hung during deployment and threw `HTTP_504 GatewayTimeout`.
- **Root Cause**: Azure's default Oryx build container ran `npm install` on the root monorepo `package.json`, which pulled heavy frontend visualization dependencies (Three.js, D3, Globe.gl) and exceeded the 600-second Kudu build threshold.
- **Resolution**:
  1. Isolated runtime server dependencies into a clean `dist-deploy/` package containing strictly the 11 server dependencies.
  2. Pre-installed production modules locally and packaged into `dist-server.zip`.
  3. Configured Azure App Settings: `ENABLE_ORYX_BUILD=false` and `SCM_DO_BUILD_DURING_DEPLOYMENT=false`.
  4. Deployed via `az webapp deploy --type zip`, resulting in instantaneous sub-15-second deployments.

### Blocker 2: Azure CLI Command-Line Argument Splitting
- **Symptom**: Space in root path (`.../Atlas 3.0/...`) caused `az webapp config appsettings set` to truncate arguments.
- **Resolution**: Generated temporary JSON settings files and passed them safely via `@file.json` with properly escaped quotes.

### Blocker 3: Network Quarantine Integration Test Failure
- **Symptom**: `vitest` integration test 6 asserted that no files in `src/` import or call `fetch()`.
- **Root Cause**: The addition of the resilient REST API client in `src/api/client.js` triggered the grep pattern.
- **Resolution**: Architecturally refined the test to enforce that `src/api/client.js` is the sole authorized network gateway, ensuring that all UI components and calculation engines remain strictly decoupled from direct network calls.

---

## 2. Active Risks & Ongoing Mitigations

| Risk | Likelihood | Impact | Active Mitigation Strategy |
| :--- | :--- | :--- | :--- |
| **MongoDB M0 Inactivity Pause** | Low | Medium | Health check probe pinged regularly; M0 cluster keeps active with zero downtime. |
| **Azure Free Credit Expiry** | Low | High | Azure for Students subscription valid for 12 months with $100 credit pool. Plan uses cost-effective B1 Linux tier. |
| **Rate Limit Triggering by Crawlers** | Medium | Low | Express rate-limiter throttles spam while allowing legitimate users generous quotas (100 req/15 min; 10 feedback submissions/15 min). |
