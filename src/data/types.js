/**
 * Schema typedefs for ATLAS data (authoritative copy lives in the shared contract C4).
 * This file holds JSDoc only, so editors can show types. It exports nothing at runtime.
 * @typedef {{code:string, iso3:string, numeric:string, name:string, region:string, lat:number, lng:number, currency:string, procurementPortal:{name:string,url:string}, blurb:string}} Country
 * @typedef {'it_software'|'civil_works'|'energy_power'|'healthcare'|'water_sanitation'|'transport_logistics'|'education'|'defence_security'|'agriculture'|'telecom'|'urban_smart_city'|'consulting_services'|'manufacturing_supplies'} SectorId
 * @typedef {'works'|'goods'|'services'|'consultancy'} Category
 * @typedef {'open_tender'|'limited_tender'|'qcbs'|'lcs'|'rfp'|'two_stage'|'single_source'} Method
 * @typedef {'national'|'world_bank'|'adb'|'afdb'|'eu_funds'|'private'} FundingSource
 * @typedef {'legal'|'finance'|'tech'|'docs'|'submit'} Lane
 * @typedef {Object} Eligibility
 * @property {number} minAvgTurnoverUSD
 * @property {number} minYearsInBusiness
 * @property {{count:number,minValueUSD:number,withinYears:number}} similarProjects
 * @property {string[]} requiredCertifications
 * @property {string[]|null} allowedCountries
 * @property {boolean} requiresLocalEntity
 * @property {boolean} jvAllowed
 * @property {boolean} msmePreference
 * @property {number|null} localContentPct
 * @property {number} minNetWorthUSD
 * @typedef {Object} Tender
 * @property {string} id @property {string} title @property {string} summary
 * @property {{name:string,type:'government'|'corporate'|'multilateral',country:string}} buyer
 * @property {string} country @property {SectorId} sector @property {Category} category @property {Method} method
 * @property {FundingSource} fundingSource @property {number} valueUSD @property {{code:string,amount:number}} [localValue]
 * @property {number} publishedDaysAgo @property {number} deadlineInDays @property {number} contractMonths
 * @property {Eligibility} eligibility @property {number} emdUSD @property {number} performanceSecurityPct
 * @property {number} penaltyPctPerWeek @property {number} paymentDays @property {string[]} clauseIds
 * @property {{id:string,label:string,mandatory:boolean}[]} documents @property {{name:string,url:string}} source @property {string[]} keywords
 * @property {Date} [publishedOn] @property {Date} [deadline] @property {number} [daysToDeadline] @property {'open'|'closing_soon'|'closed'} [status]
 * @typedef {Object} Award
 * @property {string} id @property {string} title @property {string} buyerName
 * @property {'government'|'corporate'|'multilateral'} buyerType @property {string} country
 * @property {SectorId} sector @property {Category} category @property {Method} method
 * @property {number} valueUSD @property {number} year @property {number} bidders
 * @property {{large:number,mid:number,msme:number,foreign:number}} bidderMix
 * @property {'large'|'mid'|'msme'|'foreign'} winnerClass @property {number} winningDiscountPct @property {boolean} singleBidder
 * @typedef {Object} Clause  See contract C4. One optional extra field: `supersedes` (id of the superseded v1 clause) on v2 clauses.
 * @typedef {Object} PolicyEvent  See contract C4.
 * @typedef {Object} CompanyProfile  See contract C4.
 */
export {};
