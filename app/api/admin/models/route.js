import { db } from '../../../../lib/db';
import { currentUser, isAdmin } from '../../../../lib/user';
import { getJobState } from '../../../../lib/jobstate';
export const dynamic = 'force-dynamic';

// Admins only. GET = every job that has a 3D model (or is a maintenance address waiting for one), with when its model was published.
export async function GET() {
  if (!isAdmin(await currentUser())) return Response.json({ error: 'Admins only' }, { status: 403 });
  const sql = await db();
  const rows = await sql`select key, value from settings where starts_with(key, 'model:')`;
  const by = {};
  for (const r of rows) {
    const job = r.key.slice(6);
    if (!job) continue;
    const v = r.value || {};
    by[job] = { job, has: !!v.urn, name: v.name || '', at: v.uploadedAt || '' };
  }
  // maintenance addresses (Library-<Name>-<n>) show up even before Revit has published them
  const items = await sql`select value from settings where starts_with(key, 'maint:')`;
  for (const it of items) {
    const v = it.value || {};
    const n = Math.max(0, Math.min(40, parseInt(v.models, 10) || 0));
    for (let i = 1; i <= n; i++) { const a = (v.slug || 'Library-Item') + '-' + i; if (!by[a]) by[a] = { job: a, has: false, name: '', at: '' }; }
  }
  const list = [];
  for (const j of Object.values(by)) {
    let title = '';
    try { const s = await getJobState(sql, j.job); title = (s && s.title) || ''; } catch {}
    list.push({ ...j, title, library: /^Library-/.test(j.job) });
  }
  list.sort((a, b) => (a.library - b.library) || a.job.localeCompare(b.job, undefined, { numeric: true }));
  return Response.json({ models: list });
}
