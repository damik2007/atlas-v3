// Stub fixtures: 8 sample tenders. Dates are offsets from today (C4); index.js resolves them.

const doc = (id, label, mandatory = true) => ({ id, label, mandatory });
const baseDocs = [doc('d-reg', 'Company registration certificate'), doc('d-fin', 'Audited financial statements'), doc('d-pan', 'Tax registration proof')];
const elig = (over) => ({
  minAvgTurnoverUSD: 0, minYearsInBusiness: 0, similarProjects: { count: 0, minValueUSD: 0, withinYears: 5 },
  requiredCertifications: [], allowedCountries: null, requiresLocalEntity: false, jvAllowed: true,
  msmePreference: false, localContentPct: null, minNetWorthUSD: 0, ...over,
});
const src = (name, url) => ({ name, url });

export const rawTenders = [
  {
    id: 'TND-IN-0001', title: 'City command and control centre software', summary: 'Build a software platform that brings city cameras, traffic and complaints into one control room. Work includes training and two years of support.',
    buyer: { name: 'City Municipal Corporation (sample)', type: 'government', country: 'IN' }, country: 'IN', sector: 'it_software', category: 'services', method: 'qcbs', fundingSource: 'national',
    valueUSD: 2.4e6, publishedDaysAgo: 9, deadlineInDays: 21, contractMonths: 24,
    eligibility: elig({ minAvgTurnoverUSD: 1.8e6, minYearsInBusiness: 5, similarProjects: { count: 2, minValueUSD: 8e5, withinYears: 5 }, requiredCertifications: ['iso9001', 'iso27001'], msmePreference: true, minNetWorthUSD: 5e5 }),
    emdUSD: 48000, performanceSecurityPct: 5, penaltyPctPerWeek: 0.5, paymentDays: 45,
    clauseIds: ['CL-IN-PBM-01', 'CL-IN-QCBS-01'], documents: baseDocs, source: src('GeM', 'https://gem.gov.in'), keywords: ['smart city', 'software', 'command centre', 'traffic', 'dashboard'],
  },
  {
    id: 'TND-IN-0002', title: 'State highway bridge construction', summary: 'Construct a four-lane bridge over a river on a state highway. Includes approach roads and three years of upkeep.',
    buyer: { name: 'Highways Authority (sample)', type: 'government', country: 'IN' }, country: 'IN', sector: 'civil_works', category: 'works', method: 'open_tender', fundingSource: 'national',
    valueUSD: 18e6, publishedDaysAgo: 5, deadlineInDays: 40, contractMonths: 30,
    eligibility: elig({ minAvgTurnoverUSD: 9e6, minYearsInBusiness: 10, similarProjects: { count: 3, minValueUSD: 6e6, withinYears: 7 }, requiredCertifications: ['iso9001', 'iso14001', 'iso45001'], minNetWorthUSD: 4e6 }),
    emdUSD: 360000, performanceSecurityPct: 7, penaltyPctPerWeek: 1, paymentDays: 60,
    clauseIds: ['CL-IN-GFR-01', 'CL-IN-EMD-01'], documents: baseDocs, source: src('GeM', 'https://gem.gov.in'), keywords: ['bridge', 'highway', 'construction', 'roads'],
  },
  {
    id: 'TND-IN-0003', title: 'State e-governance citizen portal', summary: 'Design and host a web portal where citizens apply for certificates and pay fees. The vendor runs it for three years.',
    buyer: { name: 'State Technology Services Dept (sample)', type: 'government', country: 'IN' }, country: 'IN', sector: 'it_software', category: 'services', method: 'open_tender', fundingSource: 'national',
    valueUSD: 6e5, publishedDaysAgo: 12, deadlineInDays: 6, contractMonths: 36,
    eligibility: elig({ minAvgTurnoverUSD: 4e5, minYearsInBusiness: 3, similarProjects: { count: 1, minValueUSD: 2e5, withinYears: 5 }, requiredCertifications: ['iso27001'], msmePreference: true, minNetWorthUSD: 1e5 }),
    emdUSD: 12000, performanceSecurityPct: 10, penaltyPctPerWeek: 1.5, paymentDays: 100,
    clauseIds: ['CL-IN-MSME-01'], documents: baseDocs, source: src('GeM', 'https://gem.gov.in'), keywords: ['portal', 'e-governance', 'hosting', 'web'],
  },
  {
    id: 'TND-SG-0004', title: 'Government cloud migration support', summary: 'Move a set of agency applications to a managed cloud and train agency staff. A local company or partner is needed.',
    buyer: { name: 'Digital Agency (sample)', type: 'government', country: 'SG' }, country: 'SG', sector: 'it_software', category: 'services', method: 'rfp', fundingSource: 'national',
    valueUSD: 3.2e6, publishedDaysAgo: 3, deadlineInDays: 30, contractMonths: 18,
    eligibility: elig({ minAvgTurnoverUSD: 2e6, minYearsInBusiness: 5, similarProjects: { count: 2, minValueUSD: 1e6, withinYears: 5 }, requiredCertifications: ['iso27001'], allowedCountries: ['SG', 'IN', 'MY'], requiresLocalEntity: true, minNetWorthUSD: 8e5 }),
    emdUSD: 0, performanceSecurityPct: 5, penaltyPctPerWeek: 0.5, paymentDays: 30,
    clauseIds: ['CL-SG-GEBIZ-01'], documents: baseDocs, source: src('GeBIZ', 'https://www.gebiz.gov.sg'), keywords: ['cloud', 'migration', 'software', 'training'],
  },
  {
    id: 'TND-KE-0005', title: 'Rural water supply works, phase 2', summary: 'Lay pipes and build small tanks for villages. Funded by a development bank, so its procurement rules apply.',
    buyer: { name: 'County Water Board (sample)', type: 'multilateral', country: 'KE' }, country: 'KE', sector: 'water_sanitation', category: 'works', method: 'open_tender', fundingSource: 'world_bank',
    valueUSD: 5.5e6, publishedDaysAgo: 14, deadlineInDays: 25, contractMonths: 20,
    eligibility: elig({ minAvgTurnoverUSD: 3e6, minYearsInBusiness: 7, similarProjects: { count: 2, minValueUSD: 2e6, withinYears: 6 }, requiredCertifications: ['iso9001'], minNetWorthUSD: 1e6 }),
    emdUSD: 110000, performanceSecurityPct: 10, penaltyPctPerWeek: 0.5, paymentDays: 60,
    clauseIds: ['CL-WB-PROC-01'], documents: baseDocs, source: src('Kenya tenders portal', 'https://tenders.go.ke'), keywords: ['water', 'pipes', 'rural', 'works'],
  },
  {
    id: 'TND-AE-0006', title: 'Fleet tracking devices supply', summary: 'Supply and install tracking devices for a logistics fleet. Only companies from the country may bid.',
    buyer: { name: 'Gulf Logistics Group (sample)', type: 'corporate', country: 'AE' }, country: 'AE', sector: 'transport_logistics', category: 'goods', method: 'limited_tender', fundingSource: 'private',
    valueUSD: 1.1e6, publishedDaysAgo: 4, deadlineInDays: 14, contractMonths: 12,
    eligibility: elig({ minAvgTurnoverUSD: 1e6, minYearsInBusiness: 4, allowedCountries: ['AE'], requiresLocalEntity: true, jvAllowed: false, minNetWorthUSD: 2e5 }),
    emdUSD: 11000, performanceSecurityPct: 5, penaltyPctPerWeek: 1, paymentDays: 60,
    clauseIds: ['CL-GLOBAL-INT-01'], documents: baseDocs, source: src('Buyer website', 'https://example.org'), keywords: ['tracking', 'devices', 'fleet', 'supply'],
  },
  {
    id: 'TND-DE-0007', title: 'Hospital records software, EU funded', summary: 'Supply patient records software to public hospitals. Paid partly from EU funds.',
    buyer: { name: 'State Health Authority (sample)', type: 'government', country: 'DE' }, country: 'DE', sector: 'healthcare', category: 'services', method: 'open_tender', fundingSource: 'eu_funds',
    valueUSD: 1.5e6, publishedDaysAgo: 6, deadlineInDays: 15, contractMonths: 24,
    eligibility: elig({ minAvgTurnoverUSD: 1.2e6, minYearsInBusiness: 5, similarProjects: { count: 2, minValueUSD: 5e5, withinYears: 5 }, requiredCertifications: ['iso27001'], minNetWorthUSD: 3e5 }),
    emdUSD: 15000, performanceSecurityPct: 5, penaltyPctPerWeek: 0.3, paymentDays: 30,
    clauseIds: ['CL-EU-DIR-01'], documents: baseDocs, source: src('TED', 'https://ted.europa.eu'), keywords: ['hospital', 'records', 'software', 'health'],
  },
  {
    id: 'TND-IN-0008', title: 'Telecom tower maintenance contract', summary: 'Maintain a cluster of mobile towers for one year. This tender has already closed.',
    buyer: { name: 'Telecom Circle Office (sample)', type: 'government', country: 'IN' }, country: 'IN', sector: 'telecom', category: 'services', method: 'open_tender', fundingSource: 'national',
    valueUSD: 9e5, publishedDaysAgo: 35, deadlineInDays: -5, contractMonths: 12,
    eligibility: elig({ minAvgTurnoverUSD: 6e5, minYearsInBusiness: 3 }),
    emdUSD: 18000, performanceSecurityPct: 5, penaltyPctPerWeek: 0.5, paymentDays: 45,
    clauseIds: [], documents: baseDocs, source: src('GeM', 'https://gem.gov.in'), keywords: ['telecom', 'towers', 'maintenance'],
  },
];
