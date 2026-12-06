# ATLAS Fullstack Tooling & CLI Integration Log

## 1. CLI Utilities & Authentication Record

### 1.1 GitHub CLI (`gh`)
- **Account**: `damik2007` (HTTPS authenticated via GitHub CLI)
- **Repository**: `https://github.com/damik2007/atlas-v3`
- **Role**: Remote repository synchronization, release tagging, and GitHub Pages CI/CD.

### 1.2 Azure CLI (`az`)
- **Subscription**: `Azure for Students` (ID redacted in public documentation)
- **Account**: Authenticated via Azure CLI session
- **Provisioned Resources**:
  - Resource Group: `atlas-rg` (Location: `centralindia`)
  - App Service Plan: `atlas-plan` (SKU: Basic B1 Linux, `Always On: true`)
  - Web App: `atlas-tenders-api-k79b` (`https://atlas-tenders-api-k79b.azurewebsites.net`)
  - Settings: `NODE_ENV=production`, `SCM_DO_BUILD_DURING_DEPLOYMENT=false`, `ENABLE_ORYX_BUILD=false`.

### 1.3 Cloudflare Wrangler (`wrangler`)
- **Account**: Authenticated via Wrangler CLI (Account ID redacted in public documentation)
- **Project**: `atlas-tenders`
- **Role**: Edge hosting of single-page application and static assets on Cloudflare Pages (`https://atlas-tenders.pages.dev`).

### 1.4 MongoDB Atlas CLI (`atlas`)
- **Project**: `atlas-tenders` (Project ID redacted in public documentation)
- **Cluster**: `atlas-cluster` (Tier: M0 Free Replica Set, Region: Azure `INDIA_CENTRAL`)
- **Database**: `atlas_production`

### 1.5 Vercel CLI (`vercel`)
- **Role**: Configured as standby secondary edge fallback.

### 1.6 Newman & Postman (`newman`)
- **Version**: 6.2.1
- **Role**: Automated API integration and regression runner against both local mock and live Azure production endpoints.

### 1.7 Playwright (`@playwright/test`)
- **Version**: 1.65.1
- **Role**: Headless Chromium end-to-end user journeys, axe-core WCAG accessibility testing, automated screenshot captures, and video recording.

### 1.8 FFmpeg (`ffmpeg`)
- **Version**: 8.1.2
- **Role**: Transcoding raw WebM recordings into compressed, web-ready H.264 MP4 videos (`demo/atlas-demo.mp4`).
