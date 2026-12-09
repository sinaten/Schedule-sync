'use client';
import { useEffect, useState } from 'react';
import IssuePanel from './IssuePanel';
import ParcelSteps from './ParcelSteps';
import IssueMail from './IssueMail';
import { StatusChip, PriorityTag, ActionPlan } from './IssueList';

// Pages of the AI sphere only. They READ from the same data as Inspection / Follow-up and never change those pages.
const ymd = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const day = (s) => (s ? String(s).slice(0, 10) : '');
// "today's work": the action plan runs today (start date <= today <= end date; one missing date is open-ended, both missing is not today)
const runsToday = (ap, t) => { if (!ap) return false; const a = day(ap.start_date), b = day(ap.end_date); if (!a && !b) return false; return (!a || a <= t) && (!b || b >= t); };
const wrap = { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, overflow: 'auto', background: '#fffdf8', color: '#141413', fontSize: 13 };

export function useIssues(job) {
  const [rows, setRows] = useState(null);
  useEffect(() => {
    let dead = false;
    const load = () => fetch('/api/issue?list=1&job=' + encodeURIComponent(job), { cache: 'no-store' }).then((r) => r.json()).then((j) => { if (!dead && j.issues) setRows(Object.assign(j.issues, { can: !!j.can, reload: load })); }).catch(() => { if (!dead) setRows((x) => x || []); });
    load(); const t = setInterval(() => { if (!document.hidden) load(); }, 30000);
    return () => { dead = true; clearInterval(t); };
  }, [job]);
  return rows;
}
const TodayBar = ({ n, what }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px 0', fontSize: 12, color: '#6b675c' }}>
    <b style={{ color: '#141413', fontSize: 13 }}>Today</b> {new Date().toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })} {'·'} {n} {what}
  </div>
);
const Empty = ({ t }) => (
  <div style={{ textAlign: 'center', color: '#6b675c', padding: '46px 20px' }}>
    <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#2e9e5b" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="m8.5 12.5 2.5 2.5 4.5-5" /></svg>
    <div style={{ fontSize: 15, fontWeight: 700, color: '#141413', marginTop: 8 }}>{t}</div>
    <div style={{ marginTop: 4 }}>Nothing is planned for today.</div>
  </div>
);
const Wait = () => <div style={{ padding: 24, textAlign: 'center', color: '#8a8576' }}>Loading…</div>;

// Issue card: only the issue cards whose action plan runs today
export function SphereIssues({ job }) {
  const rows = useIssues(job), t = ymd(new Date());
  if (!rows) return <div style={wrap}><Wait /></div>;
  const list = rows.filter((r) => runsToday(r.ap, t));
  return (
    <div style={wrap}>
      <TodayBar n={list.length} what={list.length === 1 ? 'card' : 'cards'} />
      {list.length === 0 ? <Empty t="No issue cards today" /> : list.map((r) => (
        <div key={r.element_id} style={{ border: '1px solid #e7e3d8', borderRadius: 12, background: '#fff', margin: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', background: '#f7f5ef', borderRadius: '12px 12px 0 0', flexWrap: 'wrap' }}>
            <b style={{ fontSize: 13.5 }}>{r.card}</b>
            <StatusChip st={r.status} locked />
            <PriorityTag pr={r.priority} />
          </div>
          <div style={{ background: '#fbeedb', borderTop: '3px solid #e8710a', padding: '2px 4px 8px' }}><IssuePanel job={job} element={r.element_id} portalCam /></div>
        </div>
      ))}
    </div>
  );
}

// Action plan: only the plans that run today (no weather, no parcels)
export function SphereAPs({ job }) {
  const rows = useIssues(job), t = ymd(new Date());
  if (!rows) return <div style={wrap}><Wait /></div>;
  const list = rows.filter((r) => runsToday(r.ap, t));
  return (
    <div style={wrap}>
      <TodayBar n={list.length} what={list.length === 1 ? 'plan' : 'plans'} />
      {list.length === 0 ? <Empty t="No action plans today" /> : list.map((r) => { const ap = r.ap; return (
        <div key={r.element_id} style={{ border: '1px solid #e7e3d8', borderRadius: 12, background: '#fff', margin: 10 }}>
          <div style={{ borderTop: '1.5px solid #8fcfa2', background: '#eef8f0', borderRadius: 11 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: 0.4, color: '#2c7a47' }}>ACTION PLAN</span>
              <b style={{ fontSize: 13 }}>{ap.jobNo || ('Card ' + r.card)}</b>
              <StatusChip st={ap.status} locked />
            </div>
            <div style={{ padding: '0 12px 6px', fontSize: 12, color: '#6b675c' }}>{r.card} {'·'} {day(ap.start_date) || '…'} to {day(ap.end_date) || '…'}</div>
            <div style={{ padding: '0 4px 8px' }}><IssuePanel job={job} element={r.element_id} scope="ap" portalCam /></div>
          </div>
        </div>
      ); })}
    </div>
  );
}

// Parcel tracking: every parcel of this project, with the carrier's own steps
export function SphereParcels({ job }) {
  const [map, setMap] = useState(null);
  useEffect(() => {
    let dead = false;
    const load = () => fetch('/api/orders?chips=1&job=' + encodeURIComponent(job), { cache: 'no-store' }).then((r) => r.json()).then((j) => { if (!dead) setMap(j.map || {}); }).catch(() => { if (!dead) setMap({}); });
    load(); const t = setInterval(() => { if (!document.hidden) load(); }, 60000);
    return () => { dead = true; clearInterval(t); };
  }, [job]);
  if (!map) return <div style={wrap}><Wait /></div>;
  const els = Object.keys(map);
  return (
    <div style={wrap}>
      {els.length === 0 ? <div style={{ textAlign: 'center', color: '#6b675c', padding: '46px 20px' }}>No parcels for this project yet.</div> : els.map((e) => (
        <div key={e} style={{ border: '1px solid #e7e3d8', borderRadius: 12, background: '#fff', margin: 10, padding: '8px 10px' }}>
          <div style={{ fontSize: 12, color: '#6b675c', marginBottom: 4 }}>Element {e}</div>
          <ParcelSteps job={job} element={e} />
        </div>
      ))}
    </div>
  );
}

// Location and Call Sheet read what was set in Admin > Projects (project settings), through /api/projloc. They only read.
export function SphereSoon({ title, text }) {
  return <div style={{ ...wrap, display: 'grid', placeItems: 'center', textAlign: 'center', color: '#6b675c', padding: 24 }}><div><div style={{ fontSize: 16, fontWeight: 700, color: '#141413' }}>{title}</div><div style={{ marginTop: 6 }}>{text}</div></div></div>;
}


function useProjLoc(job) {
  const [d, setD] = useState(null);
  useEffect(() => { let dead = false; fetch('/api/projloc?job=' + encodeURIComponent(job), { cache: 'no-store' }).then((r) => r.json()).then((j) => { if (!dead) setD(j); }).catch(() => { if (!dead) setD({ error: 'Could not load' }); }); return () => { dead = true; }; }, [job]);
  return d;
}
const mapSrc = (la, lo) => { const e = 0.004; return 'https://www.openstreetmap.org/export/embed.html?bbox=' + [lo - e, la - e, lo + e, la + e].join('%2C') + '&layer=mapnik&marker=' + la + '%2C' + lo; };
const row = { padding: '8px 12px', borderTop: '1px solid #eee', fontSize: 13.5 };
export function SphereLocation({ job }) {
  const d = useProjLoc(job);
  if (!d) return <div style={{ ...wrap, padding: 16, color: '#6b675c' }}>Loading…</div>;
  if (d.error) return <div style={{ ...wrap, padding: 16, color: '#c0392b' }}>{d.error}</div>;
  const has = d.lat !== null && d.lng !== null;
  const line = [d.siteName, d.address, d.city, d.country].filter(Boolean).join(' · ');
  if (!has && !line && !(d.places || []).length) return <SphereSoon title="Location" text="No location is set for this project yet. Set it in Admin > Projects." />;
  return (
    <div style={{ ...wrap, overflow: 'auto', background: '#fff' }}>
      <div style={{ padding: '10px 12px', fontWeight: 700 }}>{job}<div style={{ fontWeight: 400, color: '#6b675c', fontSize: 13 }}>{line || 'No address yet'}</div></div>
      {has && <iframe title="Map" src={mapSrc(d.lat, d.lng)} style={{ border: 0, width: '100%', height: 260 }} />}
      {has && <div style={row}><a href={'https://www.google.com/maps?q=' + d.lat + ',' + d.lng} target="_blank" rel="noreferrer">Open in Maps</a></div>}
      {d.where && <div style={row}><b>Where to meet:</b> {d.where}</div>}
      {(d.places || []).map((p, i) => <div key={p.id || i} style={row}><b>{p.type || 'Place'}</b>{p.where ? ' · ' + p.where : ''}{p.lat != null && p.lng != null ? <> · <a href={'https://www.google.com/maps?q=' + p.lat + ',' + p.lng} target="_blank" rel="noreferrer">map</a></> : null}</div>)}
    </div>
  );
}
export function SphereCallSheet({ job }) {
  const d = useProjLoc(job);
  if (!d) return <div style={{ ...wrap, padding: 16, color: '#6b675c' }}>Loading…</div>;
  if (d.error) return <div style={{ ...wrap, padding: 16, color: '#c0392b' }}>{d.error}</div>;
  const list = d.contacts || [];
  if (!list.length) return <SphereSoon title="Call Sheet" text="No contacts are set for this project yet. Add them in Admin > Projects." />;
  return (
    <div style={{ ...wrap, overflow: 'auto', background: '#fff' }}>
      {list.map((c, i) => <div key={c.id || i} style={{ ...row, borderTop: i ? '1px solid #eee' : 0 }}><b>{c.name || c.role}</b>{c.name && c.role ? <span style={{ color: '#6b675c' }}> · {c.role}</span> : null}<div>{c.phone ? <a href={'tel:' + c.phone}>{c.phone}</a> : null}{c.phone && c.email ? ' · ' : ''}{c.email ? <a href={'mailto:' + c.email}>{c.email}</a> : null}</div></div>)}
    </div>
  );
}

// Email card: only the emails that came back for the issue cards of this project (the Issue card itself has no email part)
export function SphereMail({ job }) {
  const [rows, setRows] = useState(null), [sel, setSel] = useState('');
  useEffect(() => {
    let dead = false;
    const load = () => fetch('/api/issue-mail?all=1&job=' + encodeURIComponent(job), { cache: 'no-store' }).then((r) => r.json()).then((j) => { if (!dead) setRows(j.mails || []); }).catch(() => { if (!dead) setRows([]); });
    load(); const t = setInterval(() => { if (!document.hidden) load(); }, 30000); window.addEventListener('ss-mail-read', load);
    return () => { dead = true; clearInterval(t); window.removeEventListener('ss-mail-read', load); };
  }, [job]);
  if (!rows) return <div style={wrap}><Wait /></div>;
  const pick = (m) => {
    setSel(sel === m.element_id ? '' : m.element_id);
    if (!m.seen) fetch('/api/mail-alerts', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ job, element: m.element_id }) }).then(() => { try { window.dispatchEvent(new Event('ss-mail-read')); } catch (e) { /* ignore */ } }).catch(() => {});
  };
  return (
    <div style={wrap}>
      {rows.length === 0 ? <div style={{ textAlign: 'center', color: '#6b675c', padding: '46px 20px' }}>No emails yet.</div> : rows.map((m) => (
        <div key={m.id} style={{ border: '1px solid #e7e3d8', borderRadius: 12, background: '#fff', margin: 10, padding: '8px 10px' }}>
          <div role="button" tabIndex={0} onClick={() => pick(m)} onKeyDown={(e) => { if (e.key === 'Enter') pick(m); }} style={{ cursor: 'pointer' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}><b>{m.label || 'Issue card'}{m.subject ? ' · ' + m.subject : ''}</b>{!m.seen && <span style={{ color: '#b3261e', fontSize: 12 }}>New</span>}</div>
            <div style={{ color: '#6b675c', marginTop: 2 }}>{m.alert ? '⚠ ' : ''}{m.summary || m.from_addr}</div>
          </div>
          {sel === m.element_id && <div style={{ marginTop: 8 }}><IssueMail job={job} element={m.element_id} /></div>}
        </div>
      ))}
    </div>
  );
}

// Inspection (the lamp): the issues with their linked action plan that this person may see. Today on top, the next 3 days below it for planning.
const plusDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return ymd(d); };
const startsSoon = (ap, t, t3) => { if (!ap) return false; const a = day(ap.start_date); return !!a && a > t && a <= t3; };
export function InspItem({ job, r, rows }) {
  const [cvs, setCvs] = useState([]);
  const [pan, setPan] = useState(null);
  useEffect(() => { fetch('/api/camviews?job=' + encodeURIComponent(job), { cache: 'no-store' }).then((x) => x.json()).then((j) => { if (j.views) setCvs(j.views); }).catch(() => {}); }, [job]);
  const post = (b) => fetch('/api/issue', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ job, element: r.element_id, ...b }) });
  const reload = () => { if (rows && rows.reload) rows.reload(); };
  return (
    <div style={{ border: '1px solid #e7e3d8', borderRadius: 12, background: '#fff', margin: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 12px', background: '#f7f5ef', borderRadius: '12px 12px 0 0', flexWrap: 'wrap' }}>
        <b style={{ fontSize: 13.5 }}>{r.card}</b><StatusChip st={r.status} locked /><PriorityTag pr={r.priority} />
      </div>
      <div style={{ background: '#fbeedb', borderTop: '3px solid #e8710a', padding: '2px 4px 8px' }}><IssuePanel job={job} element={r.element_id} portalCam /></div>
      {/* the very same Action plan form as the Inspection tab (Convert button, dates, how to solve it, assignees, Save) */}
      <ActionPlan cvs={cvs} job={job} r={r} can={!!(rows && rows.can)} post={post} reload={reload} openPan={(x) => setPan({ element: r.element_id, scope: 'ap', ...x })} />
      {pan && (
        <div style={{ position: 'fixed', left: 0, top: -6000, width: '100vw', zIndex: 2500 }}>
          <IssuePanel key={pan.element + pan.sheet + (pan.cam ? 'c' : '') + (pan.scope || '')} job={job} element={pan.element} scope={pan.scope || 'issue'} initialSheet={pan.sheet} autoCam={!!pan.cam} onMsg={() => {}} onClose={() => { setPan(null); reload(); }} />
        </div>
      )}
    </div>
  );
}
export function SphereInspect({ job, onAll }) {
  const rows = useIssues(job), t = ymd(new Date()), t3 = plusDays(3);
  if (!rows) return <div style={wrap}><Wait /></div>;
  const today = rows.filter((r) => runsToday(r.ap, t)), soon = rows.filter((r) => !runsToday(r.ap, t) && startsSoon(r.ap, t, t3));
  return (
    <div style={wrap}>
      <TodayBar n={today.length} what={today.length === 1 ? 'issue' : 'issues'} />
      {today.length === 0 ? <Empty t="Nothing today" /> : today.map((r) => <InspItem key={r.element_id} job={job} r={r} rows={rows} />)}
      <div style={{ padding: '14px 12px 0', fontSize: 12, color: '#6b675c' }}><b style={{ color: '#141413', fontSize: 13 }}>Next 3 days</b> {'·'} {soon.length}</div>
      {soon.length === 0 ? <Empty t="Nothing planned" /> : soon.map((r) => <InspItem key={r.element_id} job={job} r={r} rows={rows} />)}
      {onAll && <div style={{ textAlign: 'center', padding: '8px 0 16px' }}><button type="button" onClick={onAll} style={{ border: '1px solid #d9d5c8', background: '#fff', borderRadius: 16, padding: '6px 14px', fontSize: 13, cursor: 'pointer' }}>Show all issues</button></div>}
    </div>
  );
}

// Handyman window: opens like the other sphere windows (and circles the sphere when made small). Empty for now; its content is decided later.
export function SphereHandyman() {
  return <div style={{ ...wrap, background: '#fff' }} />;
}
