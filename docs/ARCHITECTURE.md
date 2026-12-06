# ATLAS Architecture & System Design

## 1. System Overview
ATLAS is structured around a strict unidirectional data flow: **Data Layer (`@data`)** -> **Algorithmic Engine (`@engine`)** -> **Reactive State Layer (`@app`)** -> **Presentation Layer (`@pages` + `@design`)**.

```mermaid
flowchart TD
    subgraph DataLayer["Data Layer (@data)"]
        D1["Catalogs: Countries (42), Sectors (13), Certs (18)"]
        D2["300 Tenders (270 gen + 30 heroes)"]
        D3["800 Historical Awards"]
        D4["60 Clauses & 40 Policy Events"]
        D5["Glossary (77 terms)"]
        D1 --> Loader["loader.js (Resolves Dates, Freezes)"]
        D2 --> Loader
        D3 --> Loader
        D4 --> Loader
        D5 --> Loader
    end

    subgraph EngineLayer["Deterministic Engine (@engine)"]
        E1["toFacts(tender, today)"]
        E2["matchTenders(company, tenders, opts)"]
        E3["checkEligibility(company, tender, opts)"]
        E4["explainLaws(tender, opts)"]
        E5["buildRoadmap(tender, company, opts)"]
        E6["estimateWinProbability(tender, awards, co)"]
        E7["priceGuide(tender, awards)"]
        E8["applyPolicy(tender, events, opts)"]
        E9["analyzePolicyImpact(context)"]
        E10["whatIf(co, tender, patch, opts)"]
        E11["closeGaps(co, tender, opts)"]
        E12["redFlags(tender, awards, opts)"]
    end

    subgraph StateLayer["Reactive State (@app)"]
        Store["Zustand Store (atlas:v1)"]
        Store --> Hooks["Hooks: useCompany, useImpact, useSaved, useCompare, useTheme, useEasyWords"]
    end

    subgraph PresentationLayer["Presentation Layer (@pages & @design)"]
        P1["Home (/)"]
        P2["Explore Map (/explore, /country/:code)"]
        P3["Tender Dossier (/tender/:id)"]
        P4["Compare (/compare) & Saved (/saved)"]
        P5["My Company (/company)"]
        P6["Eligibility (/eligibility/:id)"]
        P7["My Plan (/plan/:id)"]
        P8["Past Results (/history)"]
        P9["Policy News (/news)"]
    end

    Loader --> EngineLayer
    EngineLayer --> Hooks
    Hooks --> PresentationLayer
```

---

## 2. Algorithmic Engines Specification

| Engine Function | Primary Inputs | Primary Outputs | Mathematical / Algorithmic Core |
|---|---|---|---|
| `toFacts` | `Tender`, `today` | `TenderFacts` | Flattens nested tender properties for fast rule evaluation |
| `matchTenders` | `Company`, `Tender[]`, `filters`, `today` | `{ tenderId, score: 0..100, breakdown }[]` | Multi-factor weighted sum (Sector 28%, Text 22% via BM25+, Size 15% log-Gaussian, Geography 12%, Deadline 10%, Eligibility 13%) |
| `checkEligibility` | `Company`, `Tender`, `today` | `{ verdict, score, checks[] }` | Deterministic verification across 8 mandatory checks: turnover, business age, similar projects, certs, nationality, local entity, net worth, capacity |
| `explainLaws` | `Tender`, `today`, `policyEvents?` | `{ clause, matched[], actionItems[], touchedByPolicy[] }[]` | Synchronous AST rule engine over `appliesWhen` conditions (`json-rules-engine` logic) |
| `buildRoadmap` | `Tender`, `Company`, `today` | `{ steps[], criticalPath[], submitBy, feasible, daysShort }` | Critical Path Method (CPM): DAG topological sorting, business days calendar backward pass from deadline, slack calculation |
| `estimateWinProbability` | `Tender`, `Award[]`, `Company` | `{ probability, low, high, n, level, factors }` | Hierarchical Empirical Bayes pooling + Wilson score binomial shrinkage interval |
| `priceGuide` | `Tender`, `Award[]` | `{ p25, p50, p75, suggested: {low, mid, high}, note }` | Quartile discount distributions over historical awards filtered by segment |
| `applyPolicy` | `Tender`, `PolicyEvent[]`, `today` | `{ tender: modified, applied[] }` | Immutable path patching (`set`, `multiply`, `add`) applied to tender facts |
| `analyzePolicyImpact` | `{ tenders, company, policyEvents, clauses, today }` | `{ byTender, byCountry, staleClauses, summary }` | Memoized portfolio-level delta evaluation comparing pre- and post-policy verdicts |
| `whatIf` | `Company`, `Tender`, `changes`, `today` | `{ before, after, delta }` | Counterfactual simulation re-evaluating eligibility and win metrics against hypothetical profile modifications |
| `closeGaps` | `Company`, `Tender`, `today` | `{ checkId, options[], recommended }[]` | Remediation planner calculating fastest & cheapest pathways to bridge eligibility gaps |
| `redFlags` | `Tender`, `Award[]`, `today` | `{ id, severity, title, why }[]` | 9 rule-based risk heuristics (e.g. deadline < 3 days, value > 5x capacity, high single-bidder share, extreme EMD) |
| `similarTenders` | `Tender`, `pool`, `k` | `{ item, similarity: 0..1 }[]` | Cosine similarity over TF-IDF term vectors across title, summary, keywords, and sector |

---

## 3. End-to-End Policy Impact Architecture

The policy impact workflow propagates gazette amendments and procurement law modifications from legislative sources directly into company strategy:

```mermaid
sequenceDiagram
    autonumber
    participant News as Policy News (/news)
    participant Engine as Policy Engine (analyzePolicyImpact)
    participant Store as Global Store (useImpact)
    participant Dossier as Tender Dossier (/tender/:id)
    participant Eligibility as Eligibility Page (/eligibility/:id)
    participant Plan as Roadmap Page (/plan/:id)
    participant Home as Dashboard (Home /)

    News->>Engine: Policy event ingested (e.g. MSME turnover relaxed)
    Engine->>Store: Computes impact matrix: byTender, byCountry, summary
    Store-->>Home: Alerts user: "What changed for you" (1 newly eligible)
    Store-->>News: Badges event: "Affects 3 of your matched tenders"
    User->>Dossier: Opens tender affected by policy
    Dossier->>Dossier: Policy Tab renders Before vs After parameter diff
    User->>Eligibility: Clicks "Check Eligibility"
    Eligibility->>Eligibility: PolicyRecheck banner displays status flip: GAP -> ELIGIBLE
    User->>Plan: Opens submission roadmap
    Plan->>Plan: Tasks required by new policy marked with "Policy Update" badge
```

---

## 4. Architectural Guarantees & Non-Functional Requirements

1. **Zero AI at Runtime**: All recommendations and scores stem from verifiable deterministic formulas. Zero external LLM endpoints or generative networks.
2. **Client-Side Latency**: Complete `analyzePolicyImpact` portfolio scan across 300 tenders executes in under 20ms on client devices.
3. **Offline Resilience**: After initial load, ATLAS runs 100% offline with zero network requests.
4. **Isolated Modularity**: Inter-package imports occur strictly through top-level barrel files (`@data`, `@engine`, `@design`, `@app`), prohibiting brittle deep-linking.
