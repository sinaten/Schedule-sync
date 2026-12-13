import { db } from '../../../../lib/db';
import { currentUser, isAdmin } from '../../../../lib/user';
import { getJobState, wipeJob } from '../../../../lib/jobstate';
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
  const items = await sql`select key, value from settings where starts_with(key, 'maint:')`;
  for (const it of items) {
    const v = it.value || {};
    const n = Math.max(0, Math.min(40, parseInt(v.models, 10) || 0));
    for (let i = 1; i <= n; i++) { const a = (v.slug || 'Library-Item') + '-' + i; if (!by[a]) by[a] = { job: a, has: false, name: '', at: '' }; }
  }
  const asg = {};
  for (const r of await sql`select key, value from settings where starts_with(key, 'libassign:')`) asg[r.key.slice(10)] = r.value || {};
  const list = [];
  for (const j of Object.values(by)) {
    let title = '';
    try { const s = await getJobState(sql, j.job); title = (s && s.title) || ''; } catch {}
    list.push({ ...j, title, library: /^Library-/.test(j.job), assign: asg[j.job] || null });
  }
  list.sort((a, b) => (a.library - b.library) || a.job.localeCompare(b.job, undefined, { numeric: true }));
  const projects = list.filter((m) => !m.library).map((m) => m.job);
  const mi = items.map((it) => ({ id: it.key ? it.key.slice(6) : '', name: (it.value || {}).name || '', slug: (it.value || {}).slug || '' }));
  return Response.json({ models: list, projects, items: mi });
}

// Admins only. POST { job, to: 'project'|'maint'|'none', project?, id? } = link a model to a project, or to a maintenance item (its model is copied into the next free slot Library-<Slug>-<n>; the original stays).
export async function POST(req) {
  if (!isAdmin(await currentUser())) return Response.json({ error: 'Admins only' }, { status: 403 });
  const b = await req.json().catch(() => ({}));
  const job = String(b.job || '').trim().slice(0, 120), to = String(b.to || '');
  if (!job) return Response.json({ error: 'No model' }, { status: 400 });
  const sql = await db();
  const key = 'libassign:' + job;
  if (to === 'purge') {   // PERMANENT delete, as if it never existed: { job, what: 'model'|'row', force? }. Photos and issues are kept; a Maintenance card keeps its own model copy.
    const what = b.what === 'model' ? 'model' : 'row';
    const used = (await sql`select key from settings where starts_with(key, 'jobalias:') and value->>'job' = ${job}`).map((r) => r.key.slice(9));
    if (what === 'row' && used.length && !b.force) return Response.json({ error: 'The colours of ' + used.join(', ') + ' (Maintenance) read this project\'s data. They would lose their colours.', usedBy: used }, { status: 409 });
    if (what === 'model') await sql`delete from settings where key = any(${['model:' + job, 'trashmodel:' + job, 'libassign:' + job]}::text[])`;
    else {
      await wipeJob(sql, job);
      await sql`delete from settings where key = any(${['projmeta:' + job, 'jobstate:' + job, 'libassign:' + job, 'jobalias:' + job, 'trashed:' + job, 'trashmodel:' + job, 'ifc:' + job]}::text[])`;
      if (used.length) await sql`delete from settings where key = any(${used.map((x) => 'jobalias:' + x)}::text[])`;
    }
    return Response.json({ ok: true });
  }
  if (to === 'trash') {   // soft delete with Undo: { job, what: 'model'|'row', undo?: true }; nothing is erased, the model value / a hidden flag is kept
    const what = b.what === 'model' ? 'model' : 'row', undo = !!b.undo;
    if (what === 'model') {
      if (undo) { const [t] = await sql`select value from settings where key = ${'trashmodel:' + job}`; if (t) { await sql`insert into settings(key, value) values(${'model:' + job}, ${JSON.stringify(t.value)}::jsonb) on conflict (key) do update set value = excluded.value`; await sql`delete from settings where key = ${'trashmodel:' + job}`; } }
      else { const [m] = await sql`select value from settings where key = ${'model:' + job}`; if (m) { await sql`insert into settings(key, value) values(${'trashmodel:' + job}, ${JSON.stringify(m.value)}::jsonb) on conflict (key) do update set value = excluded.value`; await sql`delete from settings where key = ${'model:' + job}`; } }
    } else if (undo) await sql`delete from settings where key = ${'trashed:' + job}`;
    else await sql`insert into settings(key, value) values(${'trashed:' + job}, ${JSON.stringify({ at: Date.now() })}::jsonb) on conflict (key) do update set value = excluded.value`;
    return Response.json({ ok: true });
  }
  if (to === 'none') { await sql`delete from settings where key = ${key}`; return Response.json({ ok: true }); }
  if (to === 'project') {
    const project = String(b.project || '').trim().slice(0, 120);
    if (!project) return Response.json({ error: 'No project' }, { status: 400 });
    await sql`insert into settings(key, value) values(${key}, ${JSON.stringify({ kind: 'project', project })}::jsonb) on conflict (key) do update set value = excluded.value`;
    return Response.json({ ok: true });
  }
  if (to === 'maint') {
    const id = String(b.id || '');
    if (!/^[a-f0-9]{32}$/.test(id)) return Response.json({ error: 'No item' }, { status: 404 });
    const [it] = await sql`select value from settings where key = ${'maint:' + id}`;
    if (!it) return Response.json({ error: 'No item' }, { status: 404 });
    const v = it.value || {}, slug = v.slug || 'Library-Item';
    const [src] = await sql`select value from settings where key = ${'model:' + job}`;
    if (!src || !src.value || !src.value.urn) return Response.json({ error: 'This model has not been published yet' }, { status: 400 });
    const copied = {};
    let address = '', n = Math.max(0, Math.min(40, parseInt(v.models, 10) || 0));
    const slotN = Math.max(0, Math.min(40, parseInt(b.slot, 10) || 0));   // optional: put the model into this exact slot (Change model inside a package)
    if (job.startsWith(slug + '-')) address = job;
    else {
      if (slotN) { address = slug + '-' + slotN; if (slotN > n) { n = slotN; await sql`update settings set value = ${JSON.stringify({ ...v, models: n })}::jsonb where key = ${'maint:' + id}`; } }
      for (let i = 1; i <= n && !address; i++) { const [m] = await sql`select value from settings where key = ${'model:' + slug + '-' + i}`; if (m && m.value && m.value.urn === src.value.urn) address = slug + '-' + i; } // the same model is already in a slot: refresh that slot
      for (let i = 1; i <= n && !address; i++) { const [m] = await sql`select value from settings where key = ${'model:' + slug + '-' + i}`; if (!m || !m.value || !m.value.urn) address = slug + '-' + i; }
      if (!address) {
        if (n >= 40) return Response.json({ error: 'This item already has 40 models' }, { status: 400 });
        n += 1; address = slug + '-' + n;
        await sql`update settings set value = ${JSON.stringify({ ...v, models: n })}::jsonb where key = ${'maint:' + id}`;
      }
      await sql`insert into settings(key, value) values(${'model:' + address}, ${JSON.stringify(src.value)}::jsonb) on conflict (key) do update set value = excluded.value`;
      // the colours come along: Revit's view-filter look, the colour rules and the part values the rules read
      try {
        for (const k of ['look:', 'colorrules:']) {
          const [c] = await sql`select value from settings where key = ${k + job}`;
          if (c) { await sql`insert into settings(key, value) values(${k + address}, ${JSON.stringify(c.value)}::jsonb) on conflict (key) do update set value = excluded.value`; copied[k.slice(0, -1)] = 'copied'; } else copied[k.slice(0, -1)] = 'none in source';
        }
        await sql`delete from rows where schedule_id in (select id from schedules where job = ${address})`;
        await sql`delete from schedules where job = ${address}`;
        const pre = address + '|';
        await sql`insert into schedules(id, name, columns, hash, job, src) select ${pre}::text || id, name, columns, hash, ${address}::text, src from schedules where job = ${job}`;
        await sql`insert into rows(schedule_id, element_id, vals, changed_at) select ${pre}::text || r.schedule_id, r.element_id, r.vals, r.changed_at from rows r join schedules s on s.id = r.schedule_id where s.job = ${job}`;
        const [cs] = await sql`select count(*)::int as n from schedules where job = ${address}`;
        const [cr] = await sql`select count(*)::int as n from rows r join schedules s on s.id = r.schedule_id where s.job = ${address}`;
        copied.schedules = cs.n; copied.rows = cr.n;
      } catch (e) { copied.error = String((e && e.message) || e).slice(0, 160); }
    }
    // the part values (ticks) may be filed under a sister job of the same Revit file: find the one with data
    let dataJob = job;
    try {
      const cnt = await sql`select s.job as job, count(r.element_id)::int as n from schedules s left join rows r on r.schedule_id = s.id where s.job is not null group by s.job`;
      const mine = cnt.find((c) => c.job === job);
      if (!mine || !mine.n) {
        const core = (x) => String(x || '').toLowerCase().replace(/\.rvt$/, '').replace(/^(\d+-)+/, '').replace(/^main-/, '');
        const c0 = core(job);
        const alts = cnt.filter((c) => c.n > 0 && !/^Library-/.test(c.job) && core(c.job) === c0);   // exact same core name only (no fuzzy "includes"): projects that are copies of one Revit file must never share part values
        if (alts.length === 1) { dataJob = alts[0].job; copied.dataFrom = alts[0].job + ' (' + alts[0].n + ' parts)'; }
        else if (alts.length > 1) copied.dataFrom = 'NOT GUESSED: ' + alts.length + ' projects have the same name core (' + alts.map((c) => c.job).join(', ').slice(0, 200) + '); this card keeps its own empty data';
        else copied.dataFrom = 'none found; jobs with data: ' + cnt.filter((c) => c.n > 0).map((c) => c.job + ' ' + c.n).join(', ').slice(0, 300);
      }
    } catch (e) { copied.dataFrom = 'error ' + String((e && e.message) || e).slice(0, 100); }
    if (address !== job) await sql`insert into settings(key, value) values(${'jobalias:' + address}, ${JSON.stringify({ job: dataJob })}::jsonb) on conflict (key) do update set value = excluded.value`;
    await sql`insert into settings(key, value) values(${key}, ${JSON.stringify({ kind: 'maint', id, name: v.name || '', address })}::jsonb) on conflict (key) do update set value = excluded.value`;
    return Response.json({ ok: true, address, copied });
  }
  return Response.json({ error: 'Bad request' }, { status: 400 });
}
