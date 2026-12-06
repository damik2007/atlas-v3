/**
 * Countries catalog: 42 countries used by ATLAS.
 * Each `numeric` code is the ISO 3166-1 numeric id used by world-atlas countries-50m.
 * scripts/generate-data.mjs re-checks every code against that file and fails loudly if one is missing.
 * Portal URLs are public portal HOMEPAGES only (never deep links).
 * @typedef {import('./types.js').Country} Country
 */
const C = (code, iso3, numeric, name, region, lat, lng, currency, portalName, portalUrl, blurb) => ({
  code, iso3, numeric, name, region, lat, lng, currency,
  procurementPortal: { name: portalName, url: portalUrl },
  blurb,
});

/** @type {Country[]} */
export const countries = [
  C('IN', 'IND', '356', 'India', 'South Asia', 28.61, 77.21, 'INR', 'Government e-Marketplace (GeM)', 'https://gem.gov.in', 'The world\'s largest public buyer by number of suppliers, with strong preference rules for small firms.'),
  C('US', 'USA', '840', 'United States', 'North America', 38.9, -77.04, 'USD', 'SAM.gov', 'https://sam.gov', 'Federal buying runs through one registration system and many set-asides for small businesses.'),
  C('GB', 'GBR', '826', 'United Kingdom', 'Europe', 51.51, -0.13, 'GBP', 'Find a Tender Service', 'https://www.find-tender.service.gov.uk', 'Public notices are published on one national service with a strong focus on transparency.'),
  C('DE', 'DEU', '276', 'Germany', 'Europe', 52.52, 13.4, 'EUR', 'e-Vergabe', 'https://www.evergabe-online.de', 'Large, well-organised public market where federal states and cities buy separately.'),
  C('FR', 'FRA', '250', 'France', 'Europe', 48.86, 2.35, 'EUR', 'BOAMP', 'https://www.boamp.fr', 'Public contracts are widely advertised and often split into lots so smaller firms can bid.'),
  C('IT', 'ITA', '380', 'Italy', 'Europe', 41.9, 12.5, 'EUR', 'ANAC', 'https://www.anticorruzione.it', 'Tenders go through national and regional platforms under a central anti-corruption authority.'),
  C('ES', 'ESP', '724', 'Spain', 'Europe', 40.42, -3.7, 'EUR', 'Plataforma de Contratación del Sector Público', 'https://contrataciondelestado.es', 'One central platform lists most national and regional public contracts.'),
  C('NL', 'NLD', '528', 'Netherlands', 'Europe', 52.37, 4.9, 'EUR', 'TenderNed', 'https://www.tenderned.nl', 'Digital-first buyers who care about sustainability and clear award criteria.'),
  C('SE', 'SWE', '752', 'Sweden', 'Europe', 59.33, 18.07, 'SEK', 'Upphandlingsmyndigheten', 'https://www.upphandlingsmyndigheten.se', 'Public buyers weigh environmental and social conditions alongside price.'),
  C('PL', 'POL', '616', 'Poland', 'Europe', 52.23, 21.01, 'PLN', 'e-Zamówienia', 'https://ezamowienia.gov.pl', 'Fast-growing public market, helped by large EU-funded infrastructure programmes.'),
  C('IE', 'IRL', '372', 'Ireland', 'Europe', 53.35, -6.26, 'EUR', 'eTenders', 'https://www.etenders.gov.ie', 'Small market with one national tender site and a strong digital and health focus.'),
  C('AE', 'ARE', '784', 'United Arab Emirates', 'Middle East & North Africa', 24.45, 54.38, 'AED', 'Ministry of Finance', 'https://www.mof.gov.ae', 'Big-ticket smart-city and infrastructure buying, with scoring for local value added.'),
  C('SA', 'SAU', '682', 'Saudi Arabia', 'Middle East & North Africa', 24.71, 46.68, 'SAR', 'Etimad', 'https://etimad.sa', 'Giga-projects and a national platform; local content is an important part of scoring.'),
  C('QA', 'QAT', '634', 'Qatar', 'Middle East & North Africa', 25.29, 51.53, 'QAR', 'Ministry of Finance', 'https://www.mof.gov.qa', 'Smaller market with high-value projects and a preference for locally registered firms.'),
  C('SG', 'SGP', '702', 'Singapore', 'Southeast Asia', 1.35, 103.82, 'SGD', 'GeBIZ', 'https://www.gebiz.gov.sg', 'One of the most digital and predictable public buyers in the world.'),
  C('JP', 'JPN', '392', 'Japan', 'East Asia', 35.68, 139.69, 'JPY', 'Government Electronic Procurement Portal', 'https://www.p-portal.go.jp', 'Mature market where relationships, quality records and local presence count a great deal.'),
  C('KR', 'KOR', '410', 'South Korea', 'East Asia', 37.57, 126.98, 'KRW', 'KONEPS', 'https://www.g2b.go.kr', 'A single national e-procurement system handles almost all public buying.'),
  C('AU', 'AUS', '036', 'Australia', 'Oceania', -35.28, 149.13, 'AUD', 'AusTender', 'https://www.tenders.gov.au', 'Federal buying is listed on one site, with participation targets for local small firms.'),
  C('NZ', 'NZL', '554', 'New Zealand', 'Oceania', -41.29, 174.78, 'NZD', 'GETS', 'https://www.gets.govt.nz', 'A small, open market with simple rules and a focus on broader outcomes.'),
  C('CA', 'CAN', '124', 'Canada', 'North America', 45.42, -75.7, 'CAD', 'CanadaBuys', 'https://canadabuys.canada.ca', 'Federal and provincial buyers run separate systems with trade-agreement rules.'),
  C('BR', 'BRA', '076', 'Brazil', 'Latin America', -15.79, -47.88, 'BRL', 'Compras Governamentais', 'https://www.comprasnet.gov.br', 'Large market where reverse auctions are common and small firms get preference.'),
  C('MX', 'MEX', '484', 'Mexico', 'Latin America', 19.43, -99.13, 'MXN', 'CompraNet', 'https://comprasmx.buengobierno.gob.mx', 'Energy and infrastructure buying with local content rules in some sectors.'),
  C('CL', 'CHL', '152', 'Chile', 'Latin America', -33.45, -70.67, 'CLP', 'Mercado Público', 'https://www.mercadopublico.cl', 'Highly digital, transparent market where all public buying is posted online.'),
  C('ZA', 'ZAF', '710', 'South Africa', 'Sub-Saharan Africa', -25.75, 28.19, 'ZAR', 'eTenders Portal', 'https://www.etenders.gov.za', 'Points-based scoring rewards broad-based ownership and local suppliers.'),
  C('NG', 'NGA', '566', 'Nigeria', 'Sub-Saharan Africa', 9.08, 7.4, 'NGN', 'Bureau of Public Procurement', 'https://www.bpp.gov.ng', 'Large energy and infrastructure needs, with local-content rules in oil, gas and power.'),
  C('KE', 'KEN', '404', 'Kenya', 'Sub-Saharan Africa', -1.29, 36.82, 'KES', 'Public Procurement Information Portal', 'https://tenders.go.ke', 'Regional hub for digital and energy projects, with set-asides for youth, women and disabled-owned firms.'),
  C('GH', 'GHA', '288', 'Ghana', 'Sub-Saharan Africa', 5.6, -0.19, 'GHS', 'Public Procurement Authority', 'https://www.ppa.gov.gh', 'Development-bank projects in health, roads and energy form a big share of tenders.'),
  C('TZ', 'TZA', '834', 'Tanzania', 'Sub-Saharan Africa', -6.16, 35.75, 'TZS', 'NeST', 'https://www.nest.go.tz', 'A national e-procurement system covers all public buyers.'),
  C('ET', 'ETH', '231', 'Ethiopia', 'Sub-Saharan Africa', 9.03, 38.75, 'ETB', 'Public Procurement Authority', 'https://www.ppa.gov.et', 'Roads, power and water projects, many funded by development banks.'),
  C('EG', 'EGY', '818', 'Egypt', 'Middle East & North Africa', 30.04, 31.24, 'EGP', 'e-Tenders', 'https://etenders.gov.eg', 'Big national projects in energy, transport and new cities.'),
  C('MA', 'MAR', '504', 'Morocco', 'Middle East & North Africa', 34.02, -6.84, 'MAD', 'Marchés Publics', 'https://www.marchespublics.gov.ma', 'Renewable energy and port projects, with a national tender portal.'),
  C('ID', 'IDN', '360', 'Indonesia', 'Southeast Asia', -6.21, 106.85, 'IDR', 'LPSE', 'https://lpse.lkpp.go.id', 'Large archipelago market with domestic-component rules for goods.'),
  C('MY', 'MYS', '458', 'Malaysia', 'Southeast Asia', 3.14, 101.69, 'MYR', 'MyProcurement', 'https://myprocurement.treasury.gov.my', 'Public buying favours locally registered companies, especially in works.'),
  C('TH', 'THA', '764', 'Thailand', 'Southeast Asia', 13.76, 100.5, 'THB', 'e-GP', 'https://www.gprocurement.go.th', 'Electronic bidding is the norm for central government buyers.'),
  C('VN', 'VNM', '704', 'Vietnam', 'Southeast Asia', 21.03, 105.85, 'VND', 'National Procurement Network', 'https://muasamcong.mpi.gov.vn', 'Fast-growing infrastructure market with a national online bidding system.'),
  C('PH', 'PHL', '608', 'Philippines', 'Southeast Asia', 14.6, 120.98, 'PHP', 'PhilGEPS', 'https://www.philgeps.gov.ph', 'A central portal lists government tenders, many co-financed by development banks.'),
  C('BD', 'BGD', '050', 'Bangladesh', 'South Asia', 23.81, 90.41, 'BDT', 'CPTU e-GP', 'https://cptu.gov.bd', 'Mandatory e-GP for public buyers; many transport and power projects use development-bank funds.'),
  C('LK', 'LKA', '144', 'Sri Lanka', 'South Asia', 6.93, 79.86, 'LKR', 'Department of Treasury', 'https://www.treasury.gov.lk', 'Smaller public market with a focus on rebuilding infrastructure and digital services.'),
  C('NP', 'NPL', '524', 'Nepal', 'South Asia', 27.72, 85.32, 'NPR', 'Bolpatra', 'https://bolpatra.gov.np', 'Hydropower and road works dominate, often with development-bank backing.'),
  C('PK', 'PAK', '586', 'Pakistan', 'South Asia', 33.69, 73.06, 'PKR', 'PPRA', 'https://www.ppra.org.pk', 'Federal and provincial buyers publish through a regulator-run portal.'),
  C('TR', 'TUR', '792', 'Türkiye', 'Europe', 39.93, 32.86, 'TRY', 'EKAP', 'https://ekap.kik.gov.tr', 'Large construction and energy market with a domestic-price preference.'),
  C('KZ', 'KAZ', '398', 'Kazakhstan', 'Central Asia', 51.16, 71.45, 'KZT', 'Goszakup', 'https://goszakup.gov.kz', 'Energy and transport projects, with local-content expectations for suppliers.'),
];
