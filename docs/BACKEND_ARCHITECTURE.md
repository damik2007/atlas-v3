# ATLAS Backend Architecture & Server Engineering

## 1. System Topology & Architectural Overview

The ATLAS platform employs a decoupled, modular full-stack architecture designed for high availability, zero cold-start latency, and clean separation of concerns:

```
+-------------------------------------------------------------------+
|                        Client Tier (Edge)                         |
|   Cloudflare Pages (https://atlas-tenders.pages.dev)              |
|   - React 18 SPA + Web Worker (engineWorker.js)                   |
|   - MiniSearch Index + Client-side ETag Cache                     |
+---------------------------------+---------------------------------+
                                  | HTTPS / REST (JSON)
                                  v
+-------------------------------------------------------------------+
|                    Application Tier (PaaS)                        |
|   Azure App Service Basic B1 Linux (centralindia)                 |
|   https://atlas-tenders-api-k79b.azurewebsites.net                |
|                                                                   |
|   +-----------------------------------------------------------+   |
|   | Express 5 Server Middleware                               |   |
|   | - Helmet Security Headers                                 |   |
|   | - Compression (gzip)                                      |   |
|   | - CORS (origin whitelisting)                              |   |
|   | - Rate Limiter (express-rate-limit)                       |   |
|   | - Morgan HTTP logger                                      |   |
|   +-----------------------------+-----------------------------+   |
|                                 |                                 |
|   +-----------------------------v-----------------------------+   |
|   | Route Controllers (/api/*)                                |   |
|   | - Auth (scrypt + JWT)                                     |   |
|   | - Companies CRUD                                          |   |
|   | - Notes CRUD                                              |   |
|   | - Saved Tenders                                           |   |
|   | - Catalog & XML                                           |   |
|   | - Scoring Engines (Match & Eligibility)                   |   |
|   | - In-App Feedback + Honeypot Spam Defense                 |   |
|   | - System Health & Metadata                                |   |
|   +-----------------------------+-----------------------------+   |
|                                 |                                 |
|   +-----------------------------v-----------------------------+   |
|   | Repository Interface (Abstract DAO)                       |   |
|   |             /                             \               |   |
|   |            v                               v              |   |
|   |  +--------------------+          +--------------------+   |   |
|   |  | memoryRepo.js      |          | mongoRepo.js       |   |   |
|   |  | In-Memory Mock     |          | MongoDB Driver     |   |   |
|   |  | (Fast Unit Tests)  |          | (Production Pool)  |   |   |
|   |  +--------------------+          +---------+----------+   |   |
|   +--------------------------------------------|--------------+   |
+------------------------------------------------|------------------+
                                                 | TLS 1.3 / SRV
                                                 v
+-------------------------------------------------------------------+
|                     Data Tier (Replica Set)                       |
|   MongoDB Atlas M0 Free Tier (Azure INDIA_CENTRAL)                |
|   - atlas-cluster.2hjs0r5.mongodb.net                             |
|   - Database: atlas_production                                    |
|   - Collections: users, companies, notes, savedTenders, feedback  |
+-------------------------------------------------------------------+
```

---

## 2. Dual Repository Pattern (`memoryRepo` vs `mongoRepo`)

To guarantee high engineering testability without requiring live database access for local unit tests, ATLAS introduces a unified repository contract:

```javascript
// server/repo/index.js
let activeRepo = null;

export function getRepo() {
  if (!activeRepo) {
    if (process.env.MONGODB_URI) {
      activeRepo = createMongoRepo(process.env.MONGODB_URI);
    } else {
      activeRepo = createMemoryRepo();
    }
  }
  return activeRepo;
}
```

### Methods Provided by Both Repositories:
- `createUser(user)` / `findUserByEmail(email)` / `findUserById(id)`
- `listCompanies(userId)` / `createCompany(userId, data)` / `updateCompany(id, userId, data)` / `deleteCompany(id, userId)`
- `listNotes(userId, tenderId)` / `createNote(userId, data)` / `deleteNote(id, userId)`
- `listSavedTenders(userId)` / `saveTender(userId, tenderId)` / `unsaveTender(userId, tenderId)`
- `submitFeedback(data)` / `getFeedbackSummary()` / `exportAllFeedback()`

---

## 3. Resilience, Connection Pooling & Health Monitoring

### 3.1 MongoDB Connection Pool
- Managed via `MongoClient` with maximum pool size of 10 connections (optimized for M0 free-tier resource allocation).
- Automatic reconnection with exponential backoff on transient network disruptions.

### 3.2 Always-On & Health Check Probing
- Configured Azure App Service setting: `--always-on true` to prevent cold-start idling.
- Azure internal health check monitor continuously probes `/api/health` every 60 seconds.
- ARR Affinity (client session affinity cookies) is disabled to ensure stateless request routing.
