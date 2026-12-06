/**
 * Three demo company presets. Project years are computed from today's year so "within 5 years" checks stay true.
 * co-demo = Nirmaan Digital Pvt Ltd (mid IT/infra vendor, Hyderabad); co-msme = young Udyam-registered firm; co-global = large EU firm with no India entity.
 */
import { getToday } from './today.js';
const yr = (ago) => getToday().getFullYear() - ago;
const P = (title, valueUSD, sector, country, ago, buyerType) => ({ title, valueUSD, sector, country, year: yr(ago), buyerType });

/** @type {import('./types.js').CompanyProfile[]} */
export const demoCompanies = [
  {
    id: 'co-demo', name: 'Nirmaan Digital Pvt Ltd', country: 'IN', yearsInBusiness: 9,
    turnoverUSD: { y1: 4100000, y2: 3600000, y3: 2900000 }, netWorthUSD: 1900000, bidCapacityUSD: 5000000, employees: 120,
    sectors: ['it_software', 'urban_smart_city', 'telecom', 'healthcare'], categories: ['services', 'works', 'goods'],
    certifications: ['ISO9001', 'ISO27001', 'CMMI3'], isMSME: false, localEntityIn: ['IN'],
    pastProjects: [
      P('Smart City Command Centre IT Integration', 1800000, 'urban_smart_city', 'IN', 3, 'government'),
      P('State Treasury ERP Modernisation', 1200000, 'it_software', 'IN', 4, 'government'),
      P('District e-Office Rollout', 950000, 'it_software', 'IN', 5, 'government'),
      P('Hospital Information System Upgrade', 700000, 'healthcare', 'IN', 2, 'government'),
      P('University Campus Network and Wi-Fi', 550000, 'telecom', 'IN', 5, 'corporate'),
      P('Mobile Money Reconciliation Platform', 380000, 'it_software', 'KE', 4, 'corporate'),
    ],
    targetCountries: ['IN', 'AE', 'KE'],
  },
  {
    id: 'co-msme', name: 'Kiran Software Works LLP', country: 'IN', yearsInBusiness: 2,
    turnoverUSD: { y1: 420000, y2: 280000, y3: 150000 }, netWorthUSD: 120000, bidCapacityUSD: 600000, employees: 14,
    sectors: ['it_software'], categories: ['services'], certifications: ['UDYAM_MSME', 'DPIIT_STARTUP'], isMSME: true, localEntityIn: ['IN'],
    pastProjects: [
      P('Municipal Grievance Tracking App', 160000, 'it_software', 'IN', 1, 'government'),
      P('School Attendance Dashboard', 90000, 'education', 'IN', 2, 'government'),
    ],
    targetCountries: ['IN'],
  },
  {
    id: 'co-global', name: 'Meridian Alpine Group GmbH', country: 'DE', yearsInBusiness: 22,
    turnoverUSD: { y1: 60000000, y2: 55000000, y3: 48000000 }, netWorthUSD: 31000000, bidCapacityUSD: 80000000, employees: 2100,
    sectors: ['it_software', 'civil_works', 'energy_power', 'transport_logistics', 'urban_smart_city', 'water_sanitation', 'healthcare', 'consulting_services'],
    categories: ['works', 'goods', 'services', 'consultancy'],
    certifications: ['ISO9001', 'ISO27001', 'ISO14001', 'ISO45001', 'ISO20000', 'CMMI5', 'CE_MARK', 'EU_ESPD_READY', 'WB_REGISTERED_SUPPLIER', 'SAM_REGISTRATION'],
    isMSME: false, localEntityIn: ['DE', 'NL', 'FR', 'US'],
    pastProjects: [
      P('National Rail Signalling Programme', 28000000, 'transport_logistics', 'DE', 2, 'government'),
      P('Regional Hospital Digital Platform', 14000000, 'healthcare', 'NL', 3, 'government'),
      P('Wind Farm Grid Connection', 21000000, 'energy_power', 'FR', 4, 'corporate'),
      P('Urban Water Network Renewal', 17000000, 'water_sanitation', 'DE', 1, 'government'),
      P('Smart Mobility Platform for a Metropolitan Region', 9000000, 'urban_smart_city', 'US', 3, 'government'),
      P('Development-Bank Funded Rural Roads Programme', 26000000, 'civil_works', 'KE', 5, 'multilateral'),
    ],
    targetCountries: ['DE', 'GB', 'KE', 'IN', 'SA'],
  },
];
