// The location of a project, read from Admin > Projects (project settings). ONE source for the weather, the Location window and the Call Sheet window.
// The project's own map pin wins; else the pin of its site. Places and contacts are the site's plus the project's own.
export async function projectLoc(sql, job) {
  const [pm] = await sql`select value from settings where key = ${'projmeta:' + job}`;
  const p = (pm && pm.value) || {};
  let s = {};
  if (p.siteId) { const [r] = await sql`select value from settings where key = ${'site:' + p.siteId}`; if (r && r.value) s = r.value; }
  const num = (v) => (v === null || v === undefined || v === '' ? null : Number.isFinite(Number(v)) ? Number(v) : null);
  let lat = num(p.lat), lng = num(p.lng);
  if (lat === null || lng === null) { lat = num(s.lat); lng = num(s.lng); }
  if (lat === null || lng === null) { lat = null; lng = null; }
  const o = s.orientation || {};
  return {
    job, siteName: s.name || p.site || '', country: s.country || p.country || '', city: s.city || p.city || '',
    address: p.address || s.address || '', lat, lng,
    places: [].concat(s.places || [], p.places || []),
    contacts: [].concat(s.contacts || [], p.contacts || []),
    where: o.where || '', when: o.when || '',
  };
}
