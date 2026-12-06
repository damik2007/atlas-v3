// Deterministic rules behind the "What should I do next?" button. Pure function, no I/O.
// Input: current path + a few facts from the store. Output: ONE recommendation.

/**
 * @param {{path:string, saved?:string[], compare?:string[], companyEdited?:boolean}} ctx
 * @returns {{title:string, body:string, cta:string, to:string, saveId?:string}}
 */
export function recommendNext({ path, saved = [], compare = [], companyEdited = false }) {
  const first = saved[0];
  const planOf = (id) => ({ title: 'Open your plan', body: 'See the day-by-day route to submit this tender.', cta: 'Open my plan', to: `/plan/${id}` });
  const explore = { title: 'Pick a country on the map', body: 'Choose a country, then open one tender that looks close to your work.', cta: 'Open the map', to: '/explore' };
  const tender = path.match(/^\/tender\/([^/]+)/);
  const elig = path.match(/^\/eligibility\/([^/]+)/);
  const plan = path.match(/^\/plan\/([^/]+)/);

  if (path === '/') {
    if (!companyEdited) return { title: 'Check your company details', body: 'The sample company is filled in. Update it so scores fit your business.', cta: 'Review my company', to: '/company' };
    return first ? planOf(first) : explore;
  }
  if (path.startsWith('/explore') || path.startsWith('/country')) {
    return first ? planOf(first) : { ...explore, title: 'Open one tender and save it', body: 'Saving a tender lets you check eligibility and build a plan for it.' };
  }
  if (tender) {
    const id = decodeURIComponent(tender[1]);
    if (!saved.includes(id)) return { title: 'Save this tender and see your plan', body: 'We will save it, then open the route to submit.', cta: 'Save and open plan', to: `/plan/${id}`, saveId: id };
    return { title: 'Check if you can bid', body: 'See which requirements you meet and which can be fixed.', cta: 'Check eligibility', to: `/eligibility/${id}` };
  }
  if (elig) return planOf(decodeURIComponent(elig[1]));
  if (plan) return { title: 'See how similar tenders were won', body: 'Past results show typical prices and how many firms bid.', cta: 'Open past results', to: '/history' };
  if (path === '/plan') return first ? planOf(first) : explore;
  if (path === '/history') return explore;
  if (path === '/news') return { title: 'See what changed for you', body: 'Your home page lists the tenders touched by recent rule changes.', cta: 'Go home', to: '/' };
  if (path === '/company') return explore;
  if (path === '/saved') {
    if (compare.length >= 2) return { title: 'Compare your picks', body: 'Put the tenders you chose side by side.', cta: 'Compare', to: `/compare?ids=${compare.join(',')}` };
    return first ? planOf(first) : explore;
  }
  if (path === '/compare') return first ? planOf(first) : explore;
  return { title: 'Start from home', body: 'Home shows what changed for you and what closes soon.', cta: 'Go home', to: '/' };
}
