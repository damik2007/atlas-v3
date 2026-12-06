# ATLAS Production Architecture & Verification Overview

## 1. Production Architecture Overview

ATLAS has been upgraded from a client-only static demonstrator into a production-grade, highly resilient full-stack application with real multi-tenant user authentication, persistence, in-app feedback collection, and automated verification.

```mermaid
graph TD
    Client["Browser / Mobile Client (Cloudflare Pages)"] -->|HTTPS / JSON / ETag| API["Express REST API (Azure App Service B1)"]
    API -->|Mongoose / Wire Protocol| DB[("MongoDB Atlas M0 (Central India)")]
    Client -->|Web Worker| Worker["In-Browser Compute Engine (Offline Fallback)"]
    API -->|Parity Endpoints| Engines["Headless Engine (Match, Eligibility, Roadmap, Win, Policy)"]
```

---

## 2. Live Cloud Infrastructure & Resources

All cloud infrastructure is provisioned strictly on zero-cost free tiers or Azure for Students subscription credits:

| Resource | Service / Provider | Name / Identifier | Region | Tier / SKU | Live URL |
|---|---|---|---|---|---|
| **Frontend** | Cloudflare Pages | `atlas-tenders` | Global Edge | Free Tier | `https://atlas-tenders.pages.dev` |
| **REST API** | Azure App Service | `atlas-tenders-api-k79b` | Central India | Basic B1 Linux | `https://atlas-tenders-api-k79b.azurewebsites.net` |
| **App Plan** | Azure Service Plan | `atlas-plan` | Central India | Linux B1 | Always On |
| **Resource Group** | Azure Resource Group | `atlas-rg` | Central India | - | Provisioned |
| **Database** | MongoDB Atlas | `atlas-cluster` | Azure INDIA_CENTRAL | M0 Free ReplicaSet | `atlas-cluster.2hjs0r5.mongodb.net` |
| **Atlas Project** | MongoDB Atlas | `atlas-tenders` | - | Free | Managed Cluster |

> **Note on Secrets**: All sensitive credentials (`MONGODB_URI`, `JWT_SECRET`, `EXPORT_KEY`, demo user credentials) are stored exclusively in Azure App Service Configuration Settings and in the local git-ignored `docs/HANDOVER_PRIVATE.md`. Zero plaintext secrets are committed to version control.

---

## 3. Azure Web App Configuration

- **Runtime**: Node.js 22 LTS (`NODE|22-lts`)
- **Startup Command**: `node server/index.js`
- **Always On**: Enabled (prevents idle cold starts)
- **ARR Affinity**: Disabled (stateless REST scaling)
- **HTTPS Only**: Enabled (redirects HTTP to HTTPS)
- **Minimum TLS Version**: 1.2
- **Health Check Path**: `/api/health`
- **CORS Allowed Origins**: Supports local development (`http://localhost:*`) and Cloudflare Pages (`https://atlas-tenders.pages.dev`, `https://*.atlas-tenders.pages.dev`) via dynamic wildcard regex verification.

---

## 4. Multi-Tenant Database Schema & Indexes

All MongoDB collections are created with unique compound indexes to ensure fast querying and strict multi-tenant tenant isolation:

1. **`users`**: `{ email: 1 }` (unique), `{ createdAt: 1 }`
2. **`companies`**: `{ userId: 1 }`, `{ userId: 1, name: 1 }` (max 5 per user)
3. **`notes`**: `{ userId: 1, tenderId: 1 }` (max 200 per user)
4. **`saved`**: `{ userId: 1, tenderId: 1 }` (unique per user)
5. **`feedback`**: `{ clientIdHash: 1 }` (unique, anonymized SHA-256 hash)

---

## 5. In-App Feedback & Evaluation System

A public feedback route is available at `/#/feedback` and accessible via mobile QR code:
- **Direct Link**: `https://atlas-tenders.pages.dev/#/feedback`
- **QR Code Asset**: `public/qr/feedback.png`
- **Features**:
  - Five 1-to-5 rating criteria: (1) Concept clarity, (2) Country/Globe discovery, (3) Eligibility explanation, (4) Milestone roadmap, (5) UI responsiveness and speed.
  - Honeypot spam defense (`website` hidden field).
  - Rate limiting (max 5 requests per hour per IP).
  - Single-submission constraint per browser UUID (prevents duplicate ballot stuffing).
  - Live aggregate counters via `/api/feedback/summary`.
  - Secure data export for academic evaluation via `/api/feedback/export` with `x-export-key`.

---

## 6. Verification & Quality Gates Summary

- **Vitest Workspace**: 253 tests across 24 suites passing (100% pass rate).
- **Newman REST API Test Suite**: 29 requests across 9 folders executed with 35 assertions passed (0 failures, 6ms average response time).
- **Lighthouse Performance**:
  - Desktop: 100 / 100 on all tested routes (0.7s LCP, 10ms TBT).
  - Mobile: 88 (Home), 88 (Explore), 91 (Tender), 88 (Plan) with TBT dropped from 16,000ms to <190ms.
- **Accessibility & Compliance**: Zero WCAG 2.1 AA violations on axe-core.
