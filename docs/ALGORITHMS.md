# ATLAS Algorithms: Mathematical Formulations & Worked Examples

This document explains the mathematical foundations of the ATLAS algorithmic core (`src/engine/`). Every algorithm is deterministic, explainable, and designed without generative AI or stochastic components.

---

## E1. Multi-Factor Match Score (`matchTenders`)

### 1. The Core Idea
When an enterprise searches for tenders, simple keyword matching is insufficient. A tender might match keywords but be located in an inaccessible jurisdiction, require unrealistic financial capacity, or have a deadline that has already passed. The match algorithm produces a composite 0–100 score balancing six essential dimensions.

### 2. The Formula
$$\text{Score} = 100 \times \sum_{i=1}^{6} (w_i \cdot f_i)$$
Where weights $\sum w_i = 1.0$:
- **Sector ($w = 0.28$)**: 1.0 if the tender matches the company's primary sectors; 0.25 if it matches an adjacent cousin sector; 0.0 otherwise.
- **Text Relevance ($w = 0.22$)**: BM25+ score from MiniSearch normalized against the top result in the candidate pool.
- **Contract Scale ($w = 0.15$)**: Log-normal Gaussian penalty comparing tender value ($V$) to company bid capacity ($C$):
  $$x = \log_{10}(V / C), \quad f_{\text{size}} = \max\left(0.05, \exp\left(-\frac{x^2}{2 \times 0.35^2}\right)\right)$$
  *(Tenders exceeding $3 \times C$ are hard-clamped to $\le 0.10$)*.
- **Geography ($w = 0.12$)**: 1.0 for target countries; 0.6 for same region; 0.3 other; 0.0 if foreign bidders are disallowed and no local entity exists.
- **Deadline Feasibility ($w = 0.10$)**: Working days remaining ($W$) vs. estimated preparation days ($P$). $1.0$ if $W \ge P$; linearly scaled from $0.3$ to $1.0$ if $P/2 \le W < P$; $0.05$ if $W < P/2$; $0.0$ if closed.
- **Eligibility ($w = 0.13$)**: Raw eligibility score (0–100) from `checkEligibility` $\div 100$.

### 3. Worked Example
Company **Nirmaan Digital** evaluates **TND-IN-0001** ($2.4M IT works, 21 days remaining, bid capacity $3.0M):
- Sector match: IT software $\rightarrow 1.0 \times 0.28 = 0.280$
- Text match: BM25+ normalized $\rightarrow 0.82 \times 0.22 = 0.180$
- Size match: $x = \log_{10}(2.4 / 3.0) = -0.0969 \rightarrow \exp(-0.0384) = 0.962 \times 0.15 = 0.144$
- Geography match: Target country (India) $\rightarrow 1.0 \times 0.12 = 0.120$
- Deadline: 15 business days vs 12 prep days $\rightarrow 1.0 \times 0.10 = 0.100$
- Eligibility: Score 85 $\rightarrow 0.85 \times 0.13 = 0.111$
$$\text{Total Score} = 100 \times (0.280 + 0.180 + 0.144 + 0.120 + 0.100 + 0.111) = 93.5 \rightarrow \mathbf{94}$$

### 4. Why It Is Fair & Explainable
Weights are strictly constant and publicly documented. If a score drops, the `<ExplainPanel>` displays the exact points deducted per factor.

---

## E2. Deterministic Eligibility Checker (`checkEligibility`)

### 1. The Core Idea
Public procurement rules establish objective non-negotiable hurdles. Rather than a vague percentage, the eligibility engine evaluates 8 atomic criteria, distinguishing between **fixable gaps** (can be resolved with certification, joint ventures, or paperwork) and **hard failures** (e.g. nationality bans).

### 2. The Verification Matrix
1. **Annual Turnover**: 3-year average turnover $\ge$ buyer requirement.
2. **Business Age**: Years active $\ge$ required minimum.
3. **Similar Project Experience**: Number of completed past projects meeting value thresholds within lookback window.
4. **Mandatory Certifications**: Set intersection of held certs vs required certs (e.g., ISO 9001, ISO 27001).
5. **Nationality / Permitted Countries**: Tender allowed countries list vs company incorporation.
6. **Local Entity Presence**: Whether a registered subsidiary exists locally if mandated.
7. **Net Worth**: Balance sheet net worth $\ge$ buyer requirement.
8. **Bid Capacity**: Estimated contract value $\le$ available bonding capacity.

### 3. Scoring & Verdict Rule
- Any hard block (e.g. disallowed nationality without local entity) $\rightarrow$ **`NOT ELIGIBLE`** (Score 0–39).
- Any fixable shortfall (missing ISO cert, turnover below threshold where JV is permitted) $\rightarrow$ **`GAP`** (Score 40–79).
- All 8 checks passed $\rightarrow$ **`ELIGIBLE`** (Score 80–100).

---

## E3. Legal Clause Applicability (`explainLaws`)

### 1. The Core Idea
Tenders do not exist in a vacuum; they inherit rules from national procurement acts (e.g., General Financial Rules in India, EU Directive 2014/24/EU, US FAR). The engine parses each clause's predicate conditions (`appliesWhen`) against flattened tender facts.

### 2. Condition Syntax
Evaluates boolean trees with synchronous AST traversal:
```json
{
  "all": [
    { "fact": "country", "operator": "equal", "value": "IN" },
    { "fact": "valueUSD", "operator": "lessThanInclusive", "value": 24000000 }
  ]
}
```

### 3. Worked Example
Clause **CL-IN-MSME-01** (Exemption from Bid Security/EMD):
- Condition 1: `country === "IN"` (Matched: "IN")
- Condition 2: `msmePreference === true` (Matched: true)
Result: Clause triggered. The engine generates the action item: *"Attach Udyam Registration Certificate in Technical Envelope to claim zero EMD."*

---

## E4. Submission Roadmap & Critical Path (`buildRoadmap`)

### 1. The Core Idea
Submitting a complex tender requires cross-functional coordination. The engine treats submission tasks as a Directed Acyclic Graph (DAG) and calculates start and end dates working backwards from the deadline using the **Critical Path Method (CPM)**.

### 2. The Algorithm
1. **Template Selection**: Standard steps selected based on tender category (`works`, `goods`, `services`).
2. **Dynamic Step Injection**:
   - Clauses inject legal obligations (e.g. Integrity Pact review).
   - Missing certifications inject acquisition timelines.
   - Joint venture requirements inject MOU drafting steps.
3. **Backward Pass Scheduling**:
   $$T_{\text{submit}} = \text{Deadline} - 2 \text{ buffer days}$$
   For each task $u$ with successors $v \in \text{Succ}(u)$:
   $$\text{LatestFinish}(u) = \min_{v} (\text{LatestStart}(v))$$
   $$\text{LatestStart}(u) = \text{SubBusinessDays}(\text{LatestFinish}(u), \text{Duration}(u))$$
4. **Slack & Critical Path**:
   $$\text{Slack}(u) = \text{LatestStart}(u) - \text{EarliestStart}(u)$$
   Any task where $\text{Slack}(u) = 0$ lies on the **Critical Path**.

---

## E5. Win Probability Estimator (`estimateWinProbability`)

### 1. The Core Idea
Estimating bid win chances from small sample sizes requires robust shrinkage. A pure frequency approach ($k/n$) produces wild swings (e.g. 1 win out of 1 bid = 100%). ATLAS utilizes hierarchical pooling and **Wilson score interval shrinkage**.

### 2. Hierarchical Pooling
The engine seeks historical awards matching the tender at four progressive levels until a sample size $n \ge 12$ is reached:
1. **Segment Level**: Exact match on Country + Category + Value Tier.
2. **Country & Category Level**: All tenders in country within category.
3. **Category Level**: Global awards within category.
4. **Global Baseline**: Entire awards dataset.

### 3. Shrinkage Formulation
Given observed wins $w$ in sample $n$:
$$\hat{p} = \frac{w + 1}{n + 4} \quad (\text{Bayesian Laplace-Beltrami prior})$$
Wilson 90% confidence lower and upper bounds:
$$\text{Bounds} = \frac{\hat{p} + \frac{z^2}{2n} \pm z\sqrt{\frac{\hat{p}(1-\hat{p})}{n} + \frac{z^2}{4n^2}}}{1 + \frac{z^2}{n}} \quad (z = 1.645)$$

---

## E6. Price Guide & Discount Corridor (`priceGuide`)

### 1. The Core Idea
Public buyers publish estimated contract values, but winners typically discount below that figure. The price guide calculates quartile discount percentages from peer awards.

### 2. Mathematical Definition
Given sorted winning discount percentages $\{d_1, d_2, \dots, d_n\}$:
- $p_{25}$ = 25th percentile discount (conservative bidding)
- $p_{50}$ = Median discount (competitive bidding)
- $p_{75}$ = 75th percentile discount (aggressive bidding)
Suggested bid prices:
$$\text{Bid}_{\text{mid}} = \text{Estimate} \times (1 - p_{50}/100)$$
$$\text{Bid}_{\text{low}} = \text{Estimate} \times (1 - p_{75}/100)$$
$$\text{Bid}_{\text{high}} = \text{Estimate} \times (1 - p_{25}/100)$$

---

## E7. Policy Impact Engine (`applyPolicy`, `analyzePolicyImpact`)

### 1. The Core Idea
When governments alter procurement thresholds or MSME preferences, tender requirements change instantly. The engine computes portfolio deltas without mutating original data structures.

### 2. Path Mutation Operator
Given policy event effect:
$$\text{Effect} = \{ \text{scope}, \text{path}, \text{op}: \text{'set'} \mid \text{'multiply'} \mid \text{'add'}, \text{value} \}$$
Tender facts are updated immutably along dotted paths (e.g., `eligibility.minAvgTurnoverUSD`), followed by immediate re-evaluation of eligibility.
$$\Delta = \text{Verdict}_{\text{after}} - \text{Verdict}_{\text{before}}$$
If $\text{Verdict}$ moves from `GAP` $\rightarrow$ `ELIGIBLE`, change is classified as **Better**. If `ELIGIBLE` $\rightarrow$ `GAP`, change is classified as **Worse**.
