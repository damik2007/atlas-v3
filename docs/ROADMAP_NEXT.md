# ATLAS Engineering Roadmap: Future Horizons

While ATLAS v1.0 delivers a fully autonomous, offline-first procurement intelligence platform with zero runtime AI, the following architectural milestones represent pragmatic extensions for subsequent releases.

---

## Phase 1: Real-Time Data Ingestion & Gazette Monitoring
- **Serverless Cloudflare Worker Ingestors**:
  - Deploy lightweight, scheduled Cloudflare Workers (within the 100,000 requests/day free tier) polling public API endpoints from official national portals (e.g., GeM Open Data API, US SAM.gov v2 REST API, EU Tenders Electronic Daily API).
  - Normalize heterogeneous XML/JSON payloads into canonical `Tender` and `Award` schemas.
- **Automated Gazette Parsing**:
  - Ingest public PDF gazettes and legislative bulletins via serverless OCR pipelines.
  - Apply deterministic regex-based parsers to extract procurement preference amendments, threshold updates, and local content mandate revisions.

---

## Phase 2: Production Multi-User Backend & Encrypted Team Collaboration
- **Zero-Knowledge Encrypted State Sync**:
  - Transition from local `localStorage` persistence to an encrypted database backend (e.g. Cloudflare D1 or Supabase PostgreSQL with Row Level Security).
  - Implement client-side envelope encryption for corporate financial data (turnover, bonding limits, proprietary margin calculations).
- **Joint Venture Assembly Workspaces**:
  - Shared bidding rooms allowing multiple partner companies to pool certifications, combine past project credentials, and co-author technical envelopes.

---

## Phase 3: Global Expansion & Currency Normalization
- **Expansion to 120+ Sovereign Jurisdictions**:
  - Extend the country catalog from 42 to 120+ nations, incorporating Africa (AfDB framework), Latin America (IDB procurement guidelines), and Southeast Asia (ASEAN e-procurement networks).
- **Live Foreign Exchange (FX) Feeds**:
  - Integrate free daily ECB/IMF currency conversion tables to normalize tender estimates, EMD deposits, and historical awards into real-time purchasing power parity (PPP) and local billing currencies.

---

## Phase 4: Offline PWA & Enterprise Document Generation
- **Progressive Web App (PWA) Service Worker**:
  - Full offline asset precaching via Workbox, allowing bidding teams to review dossiers and roadmap schedules in field environments without internet access.
- **Deterministic Tender Response Assembler**:
  - Auto-generate standardized compliance matrix documents (e.g. ESPD XML in the European Union, standard Form GFR-144 in India) pre-filled with validated corporate credentials and signed attestations.
