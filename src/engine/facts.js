// toFacts: flattens a tender into the plain facts the rule evaluator reads (contract C5b).
// Imports: ./util.js
import { daysLeft } from './util.js';

/**
 * Build the flat TenderFacts object.
 * @param {any} tender a Tender
 * @param {Date} today the calendar day to measure from
 * @returns {{country:string,sector:string,category:string,method:string,fundingSource:string,buyerType:string,valueUSD:number,msmePreference:boolean,jvAllowed:boolean,localContentPct:number|null,requiresLocalEntity:boolean,daysToDeadline:number,contractMonths:number,emdUSD:number}}
 */
export function toFacts(tender, today) {
  const e = tender?.eligibility || {};
  return {
    country: tender?.country,
    sector: tender?.sector,
    category: tender?.category,
    method: tender?.method,
    fundingSource: tender?.fundingSource,
    buyerType: tender?.buyer?.type,
    valueUSD: tender?.valueUSD ?? 0,
    msmePreference: Boolean(e.msmePreference),
    jvAllowed: Boolean(e.jvAllowed),
    localContentPct: e.localContentPct ?? null,
    requiresLocalEntity: Boolean(e.requiresLocalEntity),
    daysToDeadline: daysLeft(tender, today),
    contractMonths: tender?.contractMonths ?? 0,
    emdUSD: tender?.emdUSD ?? 0,
  };
}
