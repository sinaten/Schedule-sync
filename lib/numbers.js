import { getIdFormat, issueKey, cleanIssueFormat, projectCode } from './ids';
// One numbering for everything on a card, all from the issue number:
//   MR-ISS-0018  the issue card (as set in Admin)
//   MR-AP-0018   its action plan (same number, AP instead of ISS)
//   MR-AP-0018-P1, -P2 ... the parcels of that card, in the order they were found
// Labels only: nothing in the database changes.
let cache;
export async function numberFormat(sql) {
  const [a] = await sql`select value from settings where key = ${issueKey}`;
  const fmt = cleanIssueFormat(a && a.value);
  const idf = await getIdFormat(sql);
  return { fmt, codes: idf.codes };
}
function build(nf, job, n, word) {
  const f = nf.fmt;
  const val = { project: projectCode(job, nf.codes), iss: word, no: String(Number(n) || 0).padStart(f.pad, '0') };
  return f.segs.filter((x) => x.on).map((x) => val[x.k]).join(f.sep);
}
// { issue: 'MR-ISS-0018', plan: 'MR-AP-0018' } for a card, or '' when the card has no number yet.
export async function labelsFor(sql, job, element, nf) {
  const f = nf || (await numberFormat(sql));
  const [i] = await sql`select no from issues where job = ${job} and element_id = ${element}`.catch(() => []);
  if (!i || !i.no) return { issue: '', plan: '', no: null };
  return { issue: build(f, job, i.no, 'ISS'), plan: build(f, job, i.no, 'AP'), no: i.no };
}
// Gives a parcel its label MR-AP-0018-P1 once it sits on a card. Never throws.
export async function assignLabel(sql, parcelId) {
  try {
    const [p] = await sql`select id, job, element_id, label from parcels where id = ${parcelId}`;
    if (!p || p.label || !p.job || !p.element_id) return;
    const l = await labelsFor(sql, p.job, p.element_id);
    if (!l.plan) return;
    const [c] = await sql`select count(*)::int as n from parcels where job = ${p.job} and element_id = ${p.element_id} and label is not null`;
    await sql`update parcels set label = ${l.plan + '-P' + (c.n + 1)} where id = ${p.id} and label is null`;
  } catch (e) { /* label is optional */ }
}
