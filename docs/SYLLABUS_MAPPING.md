# ATLAS — Academic Syllabus Mapping & Curricular Alignment

This document articulates how the ATLAS platform demonstrates concrete mastery of core subjects across Computer Science, Information Technology, and Software Engineering curricula.

---

## 1. Subject Mapping Matrix

### Unit 1: Web Technologies & Full-Stack Development
- **Concepts**: Single-Page Applications (SPA), Client-Side Routing, Component Architecture, State Management, Asynchronous I/O.
- **ATLAS Implementation**:
  - React 18 with functional components, custom hooks (`useToday`, `useTheme`, `useAuth`, `useSaved`), and modular styling.
  - Zustand state container with resilient `persist` middleware and offline memory fallbacks.
  - Client-side HashRouter enabling deep linking without server rewrite dependency.

### Unit 2: Distributed Systems & RESTful Web Services
- **Concepts**: REST architectural constraints, idempotency, HTTP status codes, stateless authentication, CORS headers, Content-Security-Policy (CSP).
- **ATLAS Implementation**:
  - Express 5 REST API providing clean resource URIs (`/api/auth`, `/api/companies`, `/api/notes`, `/api/saved`, `/api/feedback`).
  - Strict HTTP semantics: `POST` 201 Created with `Location` header, `DELETE` 204 No Content, `PATCH` for partial resource updates.
  - Dual repository pattern decoupling protocol handlers from storage persistence.

### Unit 3: Database Management Systems (DBMS & NoSQL)
- **Concepts**: Schema modeling, primary keys, indexing strategies, document stores, multi-tenancy, connection pooling.
- **ATLAS Implementation**:
  - MongoDB Atlas M0 replica set with normalized document collections (`users`, `companies`, `notes`, `savedTenders`, `feedback`).
  - Unique compound indices: `{ email: 1 }` on users, `{ userId: 1, tenderId: 1 }` on saved tenders to enforce idempotency and prevent duplicate records.
  - Parameterized MongoDB queries preventing NoSQL operator injection attacks.

### Unit 4: Computer & Network Security (Information Security)
- **Concepts**: Password hashing, salt generation, timing attacks, JWT authentication, defense-in-depth, honeypot spam protection.
- **ATLAS Implementation**:
  - Node.js native `crypto.scrypt` with CPU/memory cost parameter (N=16384, r=8, p=1) and 16-byte random salt.
  - Constant-time verification using `crypto.timingSafeEqual` and dummy timing mitigation against user enumeration.
  - Signed HMAC-SHA256 JWT tokens with 8-hour expiry.
  - Honeypot hidden trap (`website` field) and IP rate limiting protecting public survey endpoints.

### Unit 5: Algorithm Design & Asymptotic Optimization
- **Concepts**: Multi-criteria matching, directed acyclic graphs (DAG), topological sorting, critical path analysis (CPA), Web Worker concurrency.
- **ATLAS Implementation**:
  - Critical Path Method (CPM) calculation in `buildRoadmap()` finding the longest path through bid document prerequisites.
  - Multi-variable weighted scoring engine combining turnover feasibility, geographic quotas, and certification gates.
  - Offloading heavy $O(N \cdot M)$ matrix evaluations to a separate Web Worker thread (`engineWorker.js`) preserving 60fps UI frame budget.

### Unit 6: Software Testing & Quality Assurance
- **Concepts**: Unit testing, integration testing, end-to-end (E2E) testing, accessibility auditing, test-driven development (TDD).
- **ATLAS Implementation**:
  - 253 Vitest unit and integration tests covering engine rules, data integrity, and API boundaries.
  - Automated Newman/Postman regression test suite passing 35/35 assertions on live production cloud endpoints.
  - Playwright E2E smoke tests and `@axe-core/playwright` WCAG 2.1 AA audits with 0 critical violations.

### Unit 7: Cloud Computing & DevOps
- **Concepts**: Platform-as-a-Service (PaaS), Edge computing, Containerization, Continuous Integration / Continuous Deployment (CI/CD), environment parity.
- **ATLAS Implementation**:
  - Cloudflare Pages for ultra-low latency global CDN distribution of static bundles.
  - Microsoft Azure App Service (Basic B1 Linux) running live Always-On Node.js server.
  - Cloud-managed MongoDB Atlas replica set with automated failover.
