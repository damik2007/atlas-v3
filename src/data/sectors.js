/** Sector catalog (13 ids from the shared contract). `plain` is a one-line plain-English meaning. */
/** @type {{id:string,label:string,plain:string,typicalMethods:string[]}[]} */
export const sectors = [
  { id: 'it_software', label: 'IT and software', plain: 'Computers, software, websites, data centres and the people who run them.', typicalMethods: ['open_tender', 'qcbs', 'rfp'] },
  { id: 'civil_works', label: 'Civil works', plain: 'Building and repairing roads, bridges, buildings and other structures.', typicalMethods: ['open_tender', 'two_stage'] },
  { id: 'energy_power', label: 'Energy and power', plain: 'Power plants, solar farms, grids, meters and fuel supply.', typicalMethods: ['open_tender', 'two_stage', 'lcs'] },
  { id: 'healthcare', label: 'Healthcare', plain: 'Hospitals, medical equipment, medicines and health software.', typicalMethods: ['open_tender', 'limited_tender', 'qcbs'] },
  { id: 'water_sanitation', label: 'Water and sanitation', plain: 'Drinking water, sewers, treatment plants and irrigation.', typicalMethods: ['open_tender', 'two_stage'] },
  { id: 'transport_logistics', label: 'Transport and logistics', plain: 'Railways, buses, ports, airports, traffic systems and freight.', typicalMethods: ['open_tender', 'two_stage', 'qcbs'] },
  { id: 'education', label: 'Education', plain: 'Schools, colleges, laptops, books, training and learning systems.', typicalMethods: ['open_tender', 'limited_tender', 'lcs'] },
  { id: 'defence_security', label: 'Defence and security', plain: 'Equipment, surveillance, protective gear and security services for public bodies.', typicalMethods: ['limited_tender', 'single_source', 'two_stage'] },
  { id: 'agriculture', label: 'Agriculture', plain: 'Farm equipment, storage, irrigation, seed and food supply schemes.', typicalMethods: ['open_tender', 'lcs'] },
  { id: 'telecom', label: 'Telecom', plain: 'Fibre, towers, mobile networks, broadband and public Wi-Fi.', typicalMethods: ['open_tender', 'two_stage', 'qcbs'] },
  { id: 'urban_smart_city', label: 'Urban and smart city', plain: 'City command centres, street lighting, sensors and public-space upgrades.', typicalMethods: ['open_tender', 'qcbs', 'two_stage'] },
  { id: 'consulting_services', label: 'Consulting services', plain: 'Studies, advice, audits, project management and training for public bodies.', typicalMethods: ['qcbs', 'rfp', 'limited_tender'] },
  { id: 'manufacturing_supplies', label: 'Manufacturing and supplies', plain: 'Machines, spare parts, office goods and bulk materials.', typicalMethods: ['open_tender', 'lcs', 'limited_tender'] },
];
