// Stub fixtures: certifications, the demo company and a tiny country list.
// Follows the C4 schemas exactly. Deleted by the Assembler once real @data exists.

/** @type {{id:string,label:string,plain:string,typicalCostUSD:number,typicalDays:number}[]} */
export const certifications = [
  { id: 'iso9001', label: 'ISO 9001 (quality management)', plain: 'A certificate that shows your company follows a written quality process.', typicalCostUSD: 3500, typicalDays: 45 },
  { id: 'iso27001', label: 'ISO 27001 (information security)', plain: 'A certificate that shows your company protects customer data properly.', typicalCostUSD: 6000, typicalDays: 90 },
  { id: 'cmmi3', label: 'CMMI Level 3', plain: 'A rating that shows your software team works in a repeatable, managed way.', typicalCostUSD: 30000, typicalDays: 180 },
  { id: 'iso14001', label: 'ISO 14001 (environment)', plain: 'A certificate that shows you manage your environmental impact.', typicalCostUSD: 3000, typicalDays: 45 },
  { id: 'iso45001', label: 'ISO 45001 (workplace safety)', plain: 'A certificate that shows you keep workers safe on site.', typicalCostUSD: 3200, typicalDays: 45 },
];

export const countries = [
  { code: 'IN', iso3: 'IND', numeric: '356', name: 'India', region: 'South Asia', lat: 20.6, lng: 78.9, currency: 'INR', procurementPortal: { name: 'GeM', url: 'https://gem.gov.in' }, blurb: 'Large public buyer.' },
  { code: 'SG', iso3: 'SGP', numeric: '702', name: 'Singapore', region: 'South-East Asia', lat: 1.35, lng: 103.8, currency: 'SGD', procurementPortal: { name: 'GeBIZ', url: 'https://www.gebiz.gov.sg' }, blurb: 'Digital-first buyer.' },
  { code: 'KE', iso3: 'KEN', numeric: '404', name: 'Kenya', region: 'East Africa', lat: 0.02, lng: 37.9, currency: 'KES', procurementPortal: { name: 'PPIP', url: 'https://tenders.go.ke' }, blurb: 'Donor-funded works.' },
  { code: 'AE', iso3: 'ARE', numeric: '784', name: 'United Arab Emirates', region: 'Middle East', lat: 23.4, lng: 53.8, currency: 'AED', procurementPortal: { name: 'Etimad (sample)', url: 'https://example.org' }, blurb: 'Gulf buyer.' },
  { code: 'DE', iso3: 'DEU', numeric: '276', name: 'Germany', region: 'Europe', lat: 51.2, lng: 10.4, currency: 'EUR', procurementPortal: { name: 'TED', url: 'https://ted.europa.eu' }, blurb: 'EU buyer.' },
];

const M = 1e6;
export const demoCompanies = [
  {
    id: 'co-demo', name: 'Nirmaan Digital Pvt Ltd', country: 'IN', yearsInBusiness: 9,
    turnoverUSD: { y1: 2.6 * M, y2: 2.2 * M, y3: 1.9 * M }, netWorthUSD: 0.9 * M, bidCapacityUSD: 3.0 * M, employees: 120,
    sectors: ['it_software', 'urban_smart_city', 'telecom'], categories: ['services', 'goods'],
    certifications: ['iso9001'], isMSME: false, localEntityIn: ['IN'],
    pastProjects: [
      { title: 'Municipal ERP rollout', valueUSD: 1.1 * M, sector: 'it_software', country: 'IN', year: 2024, buyerType: 'government' },
      { title: 'Hospital information system', valueUSD: 0.9 * M, sector: 'it_software', country: 'IN', year: 2023, buyerType: 'government' },
      { title: 'Smart traffic signals', valueUSD: 0.7 * M, sector: 'urban_smart_city', country: 'IN', year: 2025, buyerType: 'government' },
    ],
    targetCountries: ['IN', 'SG', 'AE'],
  },
];
