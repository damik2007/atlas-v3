/**
 * ATLAS data generator. Run: node scripts/generate-data.mjs
 * Writes src/data/generated/tenders.generated.json (270 tenders, merged with 30 hand-written heroes by the loader)
 * and src/data/generated/awards.json (800 awards). Output is byte-identical on every run (seeded, no clock, no network).
 * It also checks every country's ISO numeric code against world-atlas countries-50m and stops loudly if one is missing.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { countries } from '../src/data/countries.js';
import { sectors } from '../src/data/sectors.js';
import { heroTenders } from '../src/data/heroTenders.js';
import { sourceFor, localValueFor, docsFor } from '../src/data/helpers.js';
import { factsOf, clauseApplies } from '../src/data/applies.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const outDir = path.join(here, '..', 'src', 'data', 'generated');
const clauses = JSON.parse(fs.readFileSync(path.join(here, '..', 'src', 'data', 'clauses.json'), 'utf8'));

// ---------- 0. verify country geometry ids ----------
const require = createRequire(import.meta.url);
let topo;
try { topo = require('world-atlas/countries-50m.json'); }
catch { console.error('FATAL: world-atlas is not installed. Run: npm i world-atlas'); process.exit(1); }
const geoIds = new Set(topo.objects.countries.geometries.map(g => String(g.id)));
const missing = countries.filter(c => !geoIds.has(c.numeric));
if (missing.length) { console.error('FATAL: numeric ids missing from world-atlas 50m:', missing.map(c => `${c.code}:${c.numeric}`).join(', ')); process.exit(1); }

// ---------- 1. seeded random ----------
function mulberry32(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const rnd = mulberry32(20261107);
const chance = p => rnd() < p;
const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = arr => arr[Math.floor(rnd() * arr.length)];
const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
const weighted = pairs => { const tot = pairs.reduce((s, p) => s + p[1], 0); let r = rnd() * tot; for (const [v, w] of pairs) { r -= w; if (r <= 0) return v; } return pairs[pairs.length - 1][0]; };
const shuffle = arr => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const niceRound = v => { const m = 10 ** Math.max(0, Math.floor(Math.log10(v)) - 1); return Math.round(v / m) * m; };

// ---------- 2. pools ----------
const TARGET = { IN: 66, US: 30, DE: 12, FR: 12, GB: 11, IT: 9, ES: 8, NL: 7, SE: 5, PL: 5, IE: 3, TR: 3, AE: 14, SA: 10, QA: 6,
  SG: 4, JP: 3, KR: 3, AU: 4, NZ: 3, ID: 3, MY: 3, TH: 3, VN: 3, PH: 3, BD: 3, LK: 3, NP: 3, PK: 3, KZ: 3,
  NG: 6, KE: 5, GH: 4, TZ: 4, ET: 4, EG: 3, MA: 3, ZA: 4, CA: 5, BR: 6, MX: 5, CL: 3 };
const PLACES = {
  IN: ['Hyderabad', 'Pune', 'Jaipur', 'Lucknow', 'Bhubaneswar', 'Coimbatore'], US: ['Austin', 'Columbus', 'Sacramento', 'Raleigh'],
  GB: ['Leeds', 'Bristol', 'Glasgow'], DE: ['Leipzig', 'Stuttgart', 'Bremen'], FR: ['Lyon', 'Toulouse', 'Nantes'], IT: ['Turin', 'Bologna', 'Naples'],
  ES: ['Valencia', 'Seville', 'Bilbao'], NL: ['Utrecht', 'Eindhoven', 'Rotterdam'], SE: ['Gothenburg', 'Malmo', 'Uppsala'], PL: ['Krakow', 'Gdansk', 'Wroclaw'],
  IE: ['Cork', 'Galway', 'Limerick'], AE: ['Abu Dhabi', 'Sharjah', 'Al Ain'], SA: ['Jeddah', 'Dammam', 'Tabuk'], QA: ['Doha', 'Lusail', 'Al Wakrah'],
  SG: ['Jurong', 'Tampines', 'Punggol'], JP: ['Osaka', 'Fukuoka', 'Sendai'], KR: ['Busan', 'Daegu', 'Incheon'], AU: ['Brisbane', 'Perth', 'Adelaide'],
  NZ: ['Auckland', 'Christchurch', 'Wellington'], CA: ['Calgary', 'Halifax', 'Winnipeg'], BR: ['Curitiba', 'Recife', 'Salvador'], MX: ['Monterrey', 'Guadalajara', 'Puebla'],
  CL: ['Valparaiso', 'Concepcion', 'Antofagasta'], ZA: ['Durban', 'Cape Town', 'Gqeberha'], NG: ['Lagos', 'Kano', 'Port Harcourt'], KE: ['Mombasa', 'Kisumu', 'Nakuru'],
  GH: ['Kumasi', 'Tamale', 'Takoradi'], TZ: ['Dodoma', 'Mwanza', 'Arusha'], ET: ['Hawassa', 'Bahir Dar', 'Mekelle'], EG: ['Alexandria', 'Aswan', 'Port Said'],
  MA: ['Casablanca', 'Tangier', 'Marrakech'], ID: ['Surabaya', 'Medan', 'Makassar'], MY: ['Penang', 'Johor Bahru', 'Kuching'], TH: ['Chiang Mai', 'Khon Kaen', 'Phuket'],
  VN: ['Da Nang', 'Hai Phong', 'Can Tho'], PH: ['Cebu', 'Davao', 'Iloilo'], BD: ['Chattogram', 'Khulna', 'Sylhet'], LK: ['Kandy', 'Galle', 'Jaffna'],
  NP: ['Pokhara', 'Biratnagar', 'Butwal'], PK: ['Lahore', 'Karachi', 'Faisalabad'], TR: ['Izmir', 'Bursa', 'Konya'], KZ: ['Almaty', 'Shymkent', 'Karaganda'],
};
// [category, template]. {n}=5..60, {mw}=10..120, {mld}=10..90
const OBJECTS = {
  it_software: [['services', 'Development of a citizen services portal for {place}'], ['services', 'Managed IT support and helpdesk for {place} public offices'], ['services', 'Upgrade of the municipal billing and revenue software in {place}'], ['goods', 'Supply of servers, storage and networking equipment for the {place} data centre'], ['services', 'Cybersecurity monitoring service for {place} public agencies'], ['services', 'Mobile application for public service requests in {place}'], ['services', 'Migration of public records to a secure cloud platform in {place}'], ['services', 'Enterprise resource planning system for the {place} public utility']],
  civil_works: [['works', 'Construction of a district road bridge near {place}'], ['works', 'Rehabilitation of {n} km of urban roads in {place}'], ['works', 'Construction of a government office complex in {place}'], ['works', 'Drainage and flood-protection works in {place}'], ['works', 'Construction of a covered market in {place}'], ['works', 'Widening and resurfacing of the {place} ring road'], ['works', 'Construction of a public sports and community complex in {place}']],
  energy_power: [['works', 'Solar power plant of {mw} MW near {place}'], ['goods', 'Supply of distribution transformers for the {place} power network'], ['works', 'New substation and feeder lines serving {place}'], ['goods', 'Supply of smart electricity meters for {place}'], ['works', 'Rooftop solar installation on public buildings in {place}'], ['services', 'Operation and maintenance of the {place} power distribution network'], ['works', 'Battery storage system for the {place} grid']],
  healthcare: [['works', 'Construction of a 200-bed district hospital in {place}'], ['goods', 'Supply of diagnostic imaging equipment for {place} hospitals'], ['goods', 'Supply of essential medicines and consumables for {place} health services'], ['services', 'Hospital information system for {place} public hospitals'], ['goods', 'Supply of ambulances for {place} emergency services'], ['services', 'Biomedical equipment maintenance for {place} clinics'], ['works', 'Upgrade of primary health centres across {place}']],
  water_sanitation: [['works', 'Water treatment plant of {mld} million litres a day for {place}'], ['works', 'Sewer network extension in {place}'], ['works', 'Rural piped water supply for {n} villages near {place}'], ['goods', 'Supply of water pumps and pipes for {place}'], ['services', 'Operation of the {place} wastewater treatment plant'], ['works', 'Rainwater harvesting and storage works in {place}'], ['consultancy', 'Master plan study for water supply in {place}']],
  transport_logistics: [['works', 'Construction of a bus terminal and depot in {place}'], ['goods', 'Supply of {n} electric buses for {place} public transport'], ['services', 'Intelligent traffic signal system for {place}'], ['works', 'Rehabilitation of a railway line section near {place}'], ['works', 'Port berth extension at {place}'], ['goods', 'Supply of rolling stock maintenance equipment for {place}'], ['services', 'Freight and warehouse management for the {place} logistics hub']],
  education: [['goods', 'Supply of digital classroom equipment for {place} schools'], ['works', 'Construction of {n} new classrooms in {place}'], ['services', 'Learning management system for {place} colleges'], ['goods', 'Supply of laboratory equipment for {place} technical institutes'], ['services', 'Teacher training programme delivery for {place}'], ['goods', 'Supply of textbooks and learning materials for {place} schools']],
  defence_security: [['goods', 'Supply of protective equipment for {place} security personnel'], ['services', 'Perimeter security systems for public buildings in {place}'], ['goods', 'Supply of patrol vehicles for the {place} public safety agency'], ['services', 'Emergency communications network for {place} police'], ['goods', 'Supply of scanning equipment for {place} border posts'], ['services', 'Security guarding services for public facilities in {place}']],
  agriculture: [['works', 'Construction of cold storage warehouses for farmers near {place}'], ['goods', 'Supply of farm machinery for {place} farmer cooperatives'], ['works', 'Irrigation canal lining and repair in {place}'], ['goods', 'Supply of certified seed and fertiliser for the {place} farm programme'], ['services', 'Soil testing and farm advisory services in {place}'], ['works', 'Grain storage silos for {place}']],
  telecom: [['works', 'Optical fibre network rollout across {place}'], ['works', 'Mobile towers for rural coverage in {place}'], ['services', 'Public Wi-Fi service in {place}'], ['goods', 'Supply of network switches and routers for the {place} government network'], ['consultancy', 'Broadband strategy and network planning for {place}']],
  urban_smart_city: [['services', 'Smart street-lighting control system for {place}'], ['works', 'Redevelopment of the {place} city centre public spaces'], ['services', 'Integrated city operations centre for {place}'], ['goods', 'Supply and installation of environmental sensors in {place}'], ['services', 'Solid waste collection tracking system for {place}'], ['works', 'Smart parking and pedestrian zone in {place}']],
  consulting_services: [['consultancy', 'Feasibility study for a new metro corridor in {place}'], ['consultancy', 'Project management consultancy for public buildings in {place}'], ['consultancy', 'Financial audit of public programmes in {place}'], ['consultancy', 'Policy review and capacity building for {place} public agencies'], ['consultancy', 'Environmental and social impact assessment for projects in {place}'], ['consultancy', 'Independent verification of road works quality in {place}']],
  manufacturing_supplies: [['goods', 'Supply of office furniture and equipment for {place} government offices'], ['goods', 'Supply of steel, cement and construction materials for {place} public works'], ['goods', 'Supply of industrial spare parts for {place} utilities'], ['goods', 'Supply of uniforms and protective workwear for {place} public employees'], ['goods', 'Supply of printers, paper and stationery for {place} departments'], ['goods', 'Supply of fleet vehicles for {place} government departments']],
};
const BODIES = {
  it_software: ['Digital Services Directorate', 'Electronics and IT Department', 'e-Government Agency'], civil_works: ['Public Works Department', 'Roads and Buildings Authority', 'Municipal Works Directorate'],
  energy_power: ['Power Distribution Company', 'Energy Development Agency', 'Electricity Supply Authority'], healthcare: ['Health Services Directorate', 'Hospital Development Authority', 'Medical Supplies Agency'],
  water_sanitation: ['Water Supply and Sewerage Board', 'Water Resources Authority', 'Urban Utilities Authority'], transport_logistics: ['Metropolitan Transit Authority', 'Roads and Transport Agency', 'Ports and Rail Authority'],
  education: ['Department of School Education', 'Higher Education Directorate', 'Education Infrastructure Agency'], defence_security: ['Public Safety Agency', 'Civil Security Directorate', 'Emergency Services Authority'],
  agriculture: ['Agriculture Development Board', 'Farm Cooperatives Agency', 'Rural Development Directorate'], telecom: ['Telecom Infrastructure Agency', 'Digital Connectivity Directorate', 'Communications Authority'],
  urban_smart_city: ['Smart City Development Authority', 'Urban Development Authority', 'City Infrastructure Agency'], consulting_services: ['Planning and Programmes Directorate', 'Infrastructure Finance Authority', 'Public Investment Office'],
  manufacturing_supplies: ['Central Purchase Organisation', 'Stores and Supplies Directorate', 'Government Procurement Agency'],
};
const CORP = ['Regional Infrastructure Holding Company', 'Metro Utilities Group', 'Port and Logistics Operator', 'National Telecom Operator', 'Hospital Group Limited', 'Energy Services Company', 'Industrial Parks Developer'];
const sectorLabel = Object.fromEntries(sectors.map(s => [s.id, s.label]));
const byCode = Object.fromEntries(countries.map(c => [c.code, c]));
const EU_GROUP = ['DE', 'FR', 'IT', 'ES', 'NL', 'SE', 'PL', 'IE'];
const GCC = ['AE', 'SA', 'QA'];
const AFRICA = ['NG', 'KE', 'GH', 'TZ', 'ET', 'EG', 'MA', 'ZA'];
const SOUTHASIA = ['BD', 'LK', 'NP', 'PK'];
const SEASIA = ['ID', 'PH', 'VN', 'TH', 'MY'];

const SECTOR_BASE = { it_software: 14, civil_works: 12, energy_power: 10, healthcare: 9, water_sanitation: 8, transport_logistics: 9, education: 6, defence_security: 3, agriculture: 4, telecom: 5, urban_smart_city: 7, consulting_services: 7, manufacturing_supplies: 6 };
function sectorWeights(cc) {
  const w = { ...SECTOR_BASE };
  const tilt = (ids, f) => ids.forEach(i => { w[i] *= f; });
  if (cc === 'IN') { tilt(['it_software', 'urban_smart_city', 'water_sanitation'], 1.4); }
  if (GCC.includes(cc)) { tilt(['civil_works', 'energy_power', 'urban_smart_city', 'it_software'], 1.6); tilt(['agriculture', 'education'], 0.4); }
  if (AFRICA.includes(cc) || SOUTHASIA.includes(cc)) { tilt(['water_sanitation', 'energy_power', 'transport_logistics', 'agriculture', 'healthcare'], 1.5); tilt(['urban_smart_city'], 0.5); }
  if (EU_GROUP.includes(cc) || cc === 'GB') { tilt(['it_software', 'transport_logistics', 'energy_power', 'healthcare'], 1.4); tilt(['agriculture'], 0.5); }
  if (cc === 'US') { tilt(['it_software', 'healthcare', 'defence_security'], 1.5); }
  return Object.entries(w);
}
const MEDIAN = { works: 6e6, goods: 1.5e6, services: 1.8e6, consultancy: 4e5 };
const SECTOR_VALUE = { civil_works: 1.4, energy_power: 1.4, transport_logistics: 1.2, water_sanitation: 1.1, healthcare: 1.0, it_software: 0.8, education: 0.8, defence_security: 1.1, agriculture: 0.8, telecom: 1.0, urban_smart_city: 0.9, consulting_services: 1.0, manufacturing_supplies: 0.8 };
function valueMult(cc) {
  if (['US', 'DE', 'GB', 'FR', 'AU', 'CA', 'JP', 'SG', 'NL', 'SE', 'IE'].includes(cc)) return 1.3;
  if (GCC.includes(cc)) return 1.5;
  if (AFRICA.includes(cc) || SOUTHASIA.includes(cc) || cc === 'IN') return 0.85;
  return 1.0;
}
function drawValue(cc, sector, cat) { return clamp(niceRound(MEDIAN[cat] * SECTOR_VALUE[sector] * valueMult(cc) * Math.exp(0.95 * gauss())), 60000, 60e6); }
function drawMethod(cat, value, funded) {
  let m;
  if (cat === 'consultancy') m = weighted([['qcbs', 70], ['rfp', 20], ['limited_tender', 10]]);
  else if (cat === 'works') m = value > 5e6 ? weighted([['two_stage', 55], ['open_tender', 40], ['limited_tender', 5]]) : weighted([['open_tender', 85], ['limited_tender', 10], ['single_source', 5]]);
  else if (cat === 'goods') m = weighted([['open_tender', 70], ['lcs', 18], ['limited_tender', 8], ['single_source', 4]]);
  else m = weighted([['open_tender', 55], ['qcbs', 20], ['rfp', 15], ['limited_tender', 6], ['single_source', 4]]);
  return funded && m === 'single_source' ? 'open_tender' : m;
}
function fill(tpl, place) { return tpl.replace('{place}', place).replace('{n}', String(int(5, 60))).replace('{mw}', String(int(10, 120))).replace('{mld}', String(int(10, 90))); }

// ---------- 3. tender generation ----------
const heroCount = {}; heroTenders.forEach(h => { heroCount[h.country] = (heroCount[h.country] || 0) + 1; });
const usedIds = new Set(heroTenders.map(h => h.id));
function newId(prefix, cc, digits) { let id; do { id = `${prefix}-${cc}-${String(int(digits === 4 ? 100 : 1000, 10 ** digits - 1)).padStart(digits, '0')}`; } while (usedIds.has(id)); usedIds.add(id); return id; }
function fundingFor(cc) {
  if (EU_GROUP.includes(cc)) return weighted([['eu_funds', 22], ['national', 78]]);
  if (AFRICA.includes(cc) && !['ZA', 'EG', 'MA'].includes(cc)) return weighted([['world_bank', 24], ['afdb', 18], ['national', 58]]);
  if (['ZA', 'EG', 'MA'].includes(cc)) return weighted([['world_bank', 6], ['afdb', 8], ['national', 86]]);
  if (SOUTHASIA.includes(cc)) return weighted([['world_bank', 18], ['adb', 24], ['national', 58]]);
  if (SEASIA.includes(cc) && ['ID', 'PH', 'VN'].includes(cc)) return weighted([['adb', 12], ['world_bank', 12], ['national', 76]]);
  if (cc === 'KZ') return weighted([['adb', 12], ['national', 88]]);
  if (cc === 'IN') return weighted([['world_bank', 5], ['adb', 3], ['national', 92]]);
  return 'national';
}
function drawCerts(t, cc) {
  const s = t.sector, v = t.valueUSD, c = [];
  const add = (id, p) => { if (chance(p) && !c.includes(id)) c.push(id); };
  if (s === 'it_software') { add('ISO27001', .75); add('ISO9001', .6); if (v > 1e6) add('CMMI3', .4); if (t.category === 'services') add('ISO20000', .15); }
  else if (s === 'civil_works') { add('ISO9001', .8); add('ISO45001', .55); add('ISO14001', .4); }
  else if (s === 'energy_power') { add('ISO9001', .7); add('ISO45001', .4); add('ISO14001', .35); }
  else if (s === 'healthcare') { add('ISO9001', .65); if (t.category === 'goods') add('CE_MARK', .35); }
  else if (s === 'water_sanitation') { add('ISO9001', .6); add('ISO14001', .4); add('ISO45001', .3); }
  else if (s === 'transport_logistics') { add('ISO9001', .6); add('ISO45001', .3); if (t.category === 'goods' && EU_GROUP.includes(cc)) add('CE_MARK', .4); }
  else if (s === 'education') add('ISO9001', .4);
  else if (s === 'defence_security') { add('ISO9001', .5); add('ISO27001', .25); }
  else if (s === 'agriculture') add('ISO9001', .35);
  else if (s === 'telecom') { add('ISO9001', .55); add('ISO27001', .4); }
  else if (s === 'urban_smart_city') { add('ISO9001', .6); add('ISO27001', .4); }
  else if (s === 'consulting_services') add('ISO9001', .35);
  else { add('ISO9001', .7); add('ISO14001', .25); if (t.category === 'goods' && EU_GROUP.includes(cc)) add('CE_MARK', .45); }
  if (cc === 'US' && t.buyer.type === 'government') add('SAM_REGISTRATION', .85);
  if (cc === 'US' && t.eligibility.msmePreference) add('SMALL_BUSINESS_SET_ASIDE', .8);
  if (EU_GROUP.includes(cc) && v > 150000) add('EU_ESPD_READY', .35);
  if (t.fundingSource === 'world_bank') add('WB_REGISTERED_SUPPLIER', .25);
  if (cc === 'AE') add('ICV_CERTIFICATE', .4);
  if (cc === 'IN' && t.category === 'goods' && t.eligibility.localContentPct) add('MAKE_IN_INDIA_CLASS1', .25);
  return c.slice(0, 4);
}
// Tweaks make forced demo tenders friendly to the demo company, with exactly one binding obstacle (so a policy change can flip them).
const friendly = (t, extra) => {
  t.valueUSD = clamp(t.valueUSD, 800000, 3000000);
  const e = t.eligibility;
  e.minAvgTurnoverUSD = niceRound(t.valueUSD * 0.3); e.minYearsInBusiness = Math.min(e.minYearsInBusiness, 5);
  e.similarProjects = { count: 1, minValueUSD: niceRound(t.valueUSD * 0.3), withinYears: 5 };
  e.minNetWorthUSD = niceRound(t.valueUSD * 0.15); e.allowedCountries = null; e.requiresLocalEntity = false; e.localContentPct = null;
  e.requiredCertifications = ['ISO9001']; t.emdUSD = niceRound(t.valueUSD * 0.02);
  extra(e);
};
const needsEntity = (t) => friendly(t, e => { e.requiresLocalEntity = true; });
// Demo design: policy events need enough tenders in their scope, so a few country/sector slots are forced.
const FORCE = {
  SA: [{ sector: 'manufacturing_supplies' }, { sector: 'manufacturing_supplies' }, { sector: 'consulting_services' }, { sector: 'consulting_services' }],
  KE: [{ sector: 'telecom', tweak: needsEntity }, { sector: 'telecom', tweak: needsEntity }, { sector: 'it_software', category: 'services' }],
  AE: [{ sector: 'telecom', tweak: needsEntity }, { sector: 'telecom', tweak: needsEntity }, { sector: 'civil_works' }, { sector: 'civil_works' }],
  BR: [{ sector: 'it_software', category: 'services', tweak: t => friendly(t, e => { e.requiredCertifications = ['ISO9001', 'ISO20000']; }) }, { sector: 'it_software', category: 'services', tweak: t => friendly(t, e => { e.requiredCertifications = ['ISO9001', 'ISO20000']; }) }],
  IN: [{ sector: 'telecom', category: 'works', tweak: t => friendly(t, e => { e.requiredCertifications = ['ISO9001', 'MAKE_IN_INDIA_CLASS1']; }) }, { sector: 'telecom', category: 'works', tweak: t => friendly(t, e => { e.requiredCertifications = ['ISO9001', 'MAKE_IN_INDIA_CLASS1']; }) }],
  NG: [{ sector: 'energy_power' }, { sector: 'energy_power' }], ID: [{ sector: 'manufacturing_supplies' }, { sector: 'manufacturing_supplies' }],
  MY: [{ sector: 'civil_works' }, { sector: 'civil_works' }], BD: [{ category: 'works' }, { category: 'works' }],
  SG: [{ sector: 'it_software' }, { sector: 'it_software' }], KR: [{ sector: 'manufacturing_supplies' }, { sector: 'manufacturing_supplies' }],
  KZ: [{ sector: 'energy_power' }, { sector: 'energy_power' }],
  AU: [{ sector: 'civil_works' }, { sector: 'civil_works' }], MX: [{ sector: 'energy_power' }, { sector: 'energy_power' }],
  DE: [{ sector: 'civil_works' }], FR: [{ sector: 'civil_works' }], IT: [{ sector: 'civil_works' }],
};
const forceQueue = Object.fromEntries(Object.entries(FORCE).map(([k, v]) => [k, [...v]]));
function buildTender(cc, forceClosed, farOut) {
  const f = forceQueue[cc]?.shift();
  let sector = f?.sector;
  if (!sector) sector = weighted(sectorWeights(cc).filter(([s]) => !f?.category || OBJECTS[s].some(o => o[0] === f.category)));
  const pool = OBJECTS[sector].filter(o => !f?.category || o[0] === f.category);
  const [cat, tpl] = pick(pool.length ? pool : OBJECTS[sector]);
  const place = pick(PLACES[cc]);
  const corporate = chance(0.12);
  let funding = corporate ? 'private' : fundingFor(cc);
  const funded = ['world_bank', 'adb', 'afdb'].includes(funding);
  const btype = corporate ? 'corporate' : (funded ? (chance(0.3) ? 'multilateral' : 'government') : (chance(0.02) ? 'multilateral' : 'government'));
  const buyerName = corporate ? `${pick(CORP)} (${place})` : btype === 'multilateral' ? `Regional Development Programme Office (${place})` : `${pick(BODIES[sector])} (${place} region)`;
  const value = drawValue(cc, sector, cat);
  const method = drawMethod(cat, value, funded || corporate);
  const months = cat === 'works' ? int(12, 36) : cat === 'goods' ? int(3, 18) : cat === 'services' ? int(12, 48) : int(4, 18);
  const group = cc === 'IN' ? 'IN' : cc === 'US' ? 'US' : GCC.includes(cc) ? 'GULF' : EU_GROUP.includes(cc) || cc === 'GB' ? 'EU' : 'OTHER';
  const msmeP = { IN: .6, US: .55, GULF: .15, EU: .25, OTHER: .3 }[group];
  const msmePreference = !corporate && chance(msmeP);
  const entP = group === 'GULF' ? .45 : ['NG', 'KE', 'ID', 'MY', 'KZ', 'TR'].includes(cc) ? .25 : cc === 'US' ? .25 : .12;
  const requiresLocalEntity = !funded && chance(entP);
  let allowedCountries = null;
  if (!funded && chance(0.12)) {
    if (EU_GROUP.includes(cc)) allowedCountries = [...EU_GROUP];
    else if (GCC.includes(cc)) allowedCountries = ['AE', 'SA', 'QA', 'KW', 'OM', 'BH'];
    else allowedCountries = [cc];
  }
  const jvAllowed = funded ? true : chance(value > 3e6 ? 0.6 : 0.3);
  const lcP = group === 'GULF' ? .6 : cc === 'IN' ? (cat === 'goods' ? .5 : .2) : .1;
  const localContentPct = !corporate && chance(lcP) ? int(2, 8) * 5 : null;
  const sim = value < 3e5 ? { count: chance(0.5) ? 1 : 0, f: 0.4 } : value < 2e6 ? { count: 1, f: 0.4 } : value < 1e7 ? { count: chance(0.7) ? 2 : 1, f: 0.35 } : { count: int(2, 3), f: 0.3 };
  const years = value < 5e5 ? int(2, 3) : value < 3e6 ? int(3, 5) : value < 2e7 ? int(5, 8) : int(8, 10);
  const t = {
    id: newId('TND', cc, 4), title: fill(tpl, place), summary: '',
    buyer: { name: buyerName, type: btype, country: cc }, country: cc, sector, category: cat, method, fundingSource: funding,
    valueUSD: value, localValue: localValueFor(cc, value), publishedDaysAgo: 0, deadlineInDays: 0, contractMonths: months,
    eligibility: {
      minAvgTurnoverUSD: niceRound(value * 0.3 * (0.8 + rnd() * 0.45)), minYearsInBusiness: years,
      similarProjects: { count: sim.count, minValueUSD: sim.count ? niceRound(value * sim.f * (0.85 + rnd() * 0.3)) : 0, withinYears: cat === 'works' && chance(0.4) ? 7 : 5 },
      requiredCertifications: [], allowedCountries, requiresLocalEntity, jvAllowed, msmePreference, localContentPct,
      minNetWorthUSD: niceRound(value * 0.15 * (0.8 + rnd() * 0.4)),
    },
    emdUSD: method === 'single_source' || (cat === 'consultancy' && chance(0.6)) ? 0 : niceRound(value * (0.01 + rnd() * 0.02)),
    performanceSecurityPct: cat === 'consultancy' ? (chance(0.5) ? 0 : 3) : pick([3, 5, 5, 5, 10]),
    penaltyPctPerWeek: pick([0.5, 0.5, 1, 1, 1.5]),
    paymentDays: GCC.includes(cc) ? pick([45, 60, 90]) : EU_GROUP.includes(cc) || cc === 'GB' ? 30 : cc === 'US' ? 30 : pick([30, 45, 60]),
    clauseIds: [], documents: [], source: sourceFor(cc, funding), keywords: [],
  };
  t.eligibility.requiredCertifications = drawCerts(t, cc);
  // timing
  if (forceClosed) { t.deadlineInDays = -int(1, 35); t.publishedDaysAgo = int(40, 110); }
  else if (farOut) { t.deadlineInDays = int(61, 120); t.publishedDaysAgo = int(0, 20); }
  else { t.deadlineInDays = int(5, 60); t.publishedDaysAgo = int(3, 45); }
  // summary
  const s1 = `${btype === 'corporate' ? 'A private buyer' : 'A public buyer'} is inviting bids for ${t.title.charAt(0).toLowerCase()}${t.title.slice(1)}.`;
  const s2 = { works: `Contractors must plan the site work, safety and a ${months}-month schedule.`, goods: `Suppliers deliver and install within ${months} months, with warranty and after-sales support.`, services: `The service runs for ${months} months with agreed service levels and regular reports.`, consultancy: `The consultant delivers reports and workshops over ${months} months; team quality counts for most of the marks.` }[cat];
  const funderName = { world_bank: 'World Bank', adb: 'Asian Development Bank', afdb: 'African Development Bank' }[funding];
  const s3 = funderName ? `The project is financed by the ${funderName}, so its procurement rules apply.` : jvAllowed ? 'Joint bids with a partner are allowed.' : msmePreference ? 'Small firms may qualify for preference.' : 'Read the eligibility rules before you start.';
  t.summary = `${s1} ${s2} ${s3}`;
  const words = t.title.toLowerCase().replace(/[^a-z\s]/g, '').split(/\s+/).filter(w => w.length > 5 && !['supply', 'service', 'services', 'across', 'public'].includes(w));
  t.keywords = [...new Set([sectorLabel[sector].toLowerCase(), cat, place.toLowerCase(), ...words.slice(0, 2)])];
  if (f?.tweak) { f.tweak(t); t.localValue = localValueFor(cc, t.valueUSD); }
  t.documents = docsFor(t);
  return t;
}
const generated = [];
const slots = [];
for (const [cc, tot] of Object.entries(TARGET)) { const n = tot - (heroCount[cc] || 0); if (n < 0) throw new Error('Too many heroes in ' + cc); for (let i = 0; i < n; i++) slots.push(cc); }
if (slots.length + heroTenders.length !== 300) throw new Error(`Expected 300 tenders, planned ${slots.length + heroTenders.length}`);
const order = shuffle(slots.map((cc, i) => i));
const closedSet = new Set(order.slice(0, 24)); const farSet = new Set(order.slice(24, 24 + 66));
slots.forEach((cc, i) => generated.push(buildTender(cc, closedSet.has(i), farSet.has(i))));
// pre-link up to 8 active clauses that apply
const activeClauses = clauses.filter(c => c.status === 'active');
for (const t of generated) t.clauseIds = activeClauses.filter(c => clauseApplies(c, factsOf(t))).slice(0, 8).map(c => c.id);
generated.sort((a, b) => a.country.localeCompare(b.country) || a.id.localeCompare(b.id));

// ---------- 4. awards ----------
const SINGLE_BASE = (cc) => cc === 'IN' ? .12 : cc === 'US' ? .06 : cc === 'GB' ? .05 : EU_GROUP.includes(cc) ? .07 : GCC.includes(cc) ? .2 : AFRICA.includes(cc) ? .22 : ['TR', 'KZ'].includes(cc) ? .24 : ['CA', 'BR', 'MX', 'CL'].includes(cc) ? .1 : .12;
const buyers = new Map();
function buyerFor(cc, sector, corporateRoll, multiRoll) {
  const key = `${cc}|${sector}|${corporateRoll ? 'c' : multiRoll ? 'm' : 'g'}`;
  if (!buyers.has(key)) {
    const place = pick(PLACES[cc]);
    const name = corporateRoll ? `${pick(CORP)} (${place})` : multiRoll ? `Regional Development Programme Office (${place})` : `${pick(BODIES[sector])} (${place} region)`;
    const factor = chance(0.08) ? 3.5 : 0.4 + rnd() * 1.8;
    buyers.set(key, { name, type: corporateRoll ? 'corporate' : multiRoll ? 'multilateral' : 'government', rate: clamp(SINGLE_BASE(cc) * factor, 0.01, 0.7) });
  }
  return buyers.get(key);
}
const mixProbs = (cc, cat, value) => {
  if (cc === 'IN' && cat === 'goods' && value < 5e5) return { large: .1, mid: .25, msme: .55, foreign: .1 };
  if (cc === 'IN') return { large: .25, mid: .35, msme: .33, foreign: .07 };
  if (EU_GROUP.includes(cc) || cc === 'GB') return { large: .3, mid: .4, msme: .2, foreign: .1 };
  if (cc === 'US') return { large: .3, mid: .3, msme: .3, foreign: .1 };
  if (GCC.includes(cc)) return { large: .35, mid: .25, msme: .1, foreign: .3 };
  if (AFRICA.includes(cc) || SOUTHASIA.includes(cc)) return { large: .25, mid: .3, msme: .2, foreign: .25 };
  return { large: .28, mid: .35, msme: .2, foreign: .17 };
};
const awardCountries = Object.entries(TARGET).map(([cc, n]) => [cc, (n ** 0.95) * (cc === 'IN' ? 2.2 : 1)]);
const awards = [];
const awardIds = new Set();
const CLASSES = ['large', 'mid', 'msme', 'foreign'];
for (let i = 0; i < 800; i++) {
  const cc = weighted(awardCountries);
  const sector = weighted(sectorWeights(cc));
  const [cat, tpl] = pick(OBJECTS[sector]);
  const developing = AFRICA.includes(cc) || SOUTHASIA.includes(cc) || SEASIA.includes(cc) || cc === 'KZ';
  const multi = developing ? chance(0.3) : chance(0.03);
  const corp = !multi && chance(0.12);
  const buyer = buyerFor(cc, sector, corp, multi);
  const value = drawValue(cc, sector, cat);
  const method = drawMethod(cat, value, multi || corp);
  const single = method === 'single_source' || chance(buyer.rate);
  const mean = ({ goods: 6, services: 4.5, works: 4, consultancy: 5 })[cat] + (cc === 'IN' && cat === 'goods' ? 1 : 0) - (AFRICA.includes(cc) ? 0.5 : 0);
  const bidders = single ? 1 : clamp(Math.round(mean + 2 * gauss()), 2, 14);
  const probs = mixProbs(cc, cat, value);
  const mix = { large: 0, mid: 0, msme: 0, foreign: 0 };
  for (let b = 0; b < bidders; b++) mix[weighted(CLASSES.map(c => [c, probs[c]]))]++;
  const adv = { large: 1, mid: 1.1, msme: 0.9, foreign: 0.8 };
  if (cc === 'IN' && cat === 'goods' && value < 5e5) adv.msme = 2.2;
  if (multi && cat === 'works') { adv.foreign = 2.6; adv.large = 1.4; }
  if ((EU_GROUP.includes(cc) || cc === 'GB') && cat === 'consultancy') adv.foreign = 0.5;
  const winnerClass = weighted(CLASSES.filter(c => mix[c] > 0).map(c => [c, mix[c] * adv[c]]));
  let disc = single ? 1 + 1.5 * gauss() : ({ open_tender: 9, qcbs: 4, lcs: 8, rfp: 5, two_stage: 7, limited_tender: 5, single_source: 1 })[method] + 0.6 * (bidders - 4) + 3.5 * gauss() + (winnerClass === 'msme' ? 1.5 : winnerClass === 'foreign' ? -1 : winnerClass === 'large' ? -0.5 : 0);
  if (!single && chance(0.03)) disc += 15 + rnd() * 13;
  if (disc < 0 && !chance(0.22)) disc = rnd() * 3;
  disc = Math.round(clamp(disc, -4, 45) * 10) / 10;
  awards.push({
    id: newId('AWD', cc, 5), title: fill(tpl, pick(PLACES[cc])), buyerName: buyer.name, buyerType: buyer.type, country: cc, sector, category: cat, method,
    valueUSD: value, yearsAgo: weighted([[0, 22], [1, 22], [2, 18], [3, 15], [4, 12], [5, 11]]), bidders, bidderMix: mix, winnerClass, winningDiscountPct: disc, singleBidder: bidders === 1,
  });
}
awards.sort((a, b) => a.id.localeCompare(b.id));
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'tenders.generated.json'), JSON.stringify(generated, null, 2) + '\n');
fs.writeFileSync(path.join(outDir, 'awards.json'), JSON.stringify(awards, null, 2) + '\n');
console.log(`Wrote ${generated.length} generated tenders (+${heroTenders.length} heroes = ${generated.length + heroTenders.length}) and ${awards.length} awards.`);
