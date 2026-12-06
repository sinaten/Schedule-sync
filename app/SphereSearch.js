'use client';
import { useState, useEffect } from 'react';
import { useIssues, InspItem } from './SphereLists';

// Element popup icons (every 3D model window): pencil = new issue for this part; magnifier = Issue search (shown always, dim when no card mentions it).
// Issue search: in the 3D model window, when the part number in the popup is mentioned in any issue card or action plan,
// a magnifier-with-house icon appears under the Copy button. It opens a sheet listing every such card, each complete (issue, action plan below).
const has = (txt, id) => !!txt && new RegExp('(^|\\D)' + id + '(\\D|$)').test(String(txt));
const Icon = () => (
  <svg viewBox="0 0 40 40" width="28" height="28" aria-hidden="true"><circle cx="16" cy="16" r="11" fill="rgba(159,230,255,.1)" stroke="#bfe9ff" strokeWidth="2.4" /><path d="M10 18 L16 12 L22 18 V22 H10 Z" fill="none" stroke="#bfe9ff" strokeWidth="1.8" strokeLinejoin="round" /><path d="M13 19 L15.5 21.5 L19.5 16.5" fill="none" stroke="#7fe3a8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /><path d="M24 24 L33 33" stroke="#bfe9ff" strokeWidth="3.4" strokeLinecap="round" /></svg>
);
const Pen = () => (
  <svg viewBox="0 0 40 40" width="28" height="28" aria-hidden="true"><path d="M9 31 L11 24 L26 9 L31 14 L16 29 Z" fill="none" stroke="#ffd57a" strokeWidth="2.2" strokeLinejoin="round" /><path d="M23 12 L28 17" stroke="#ffd57a" strokeWidth="2.2" /><path d="M9 31 L16 29" stroke="#ffd57a" strokeWidth="2.2" /></svg>
);
const btn = { position: 'relative', width: 40, height: 40, borderRadius: 20, border: '1px solid rgba(191,233,255,.5)', background: 'rgba(20,20,19,.88)', display: 'grid', placeItems: 'center', padding: 0, cursor: 'pointer' };

// The search itself: every issue of the project (with its action plan), filters on top. Used by the magnifier in the model popup (starts with the element number) and by the Issue search window of the sphere.
export function IssueSearchPanel({ job, initialQ = '', onClose }) {
  const rows = useIssues(job);
  const [q, setQ] = useState(initialQ), [st, setSt] = useState(''), [pr, setPr] = useState(''), [apOnly, setApOnly] = useState(false);
  const all = rows || [];
  const sts = Array.from(new Set(all.map((r) => String(r.status || 'open'))));
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const list = all.filter((r) => {
    if (st && String(r.status || 'open') !== st) return false;
    if (pr && String(r.priority || '') !== pr) return false;
    if (apOnly && !r.ap) return false;
    const hay = [r.card, r.element_id, r.description, r.ap && r.ap.body, r.ap && r.ap.jobNo].join(' ').toLowerCase();
    return words.every((w) => hay.includes(w));
  });
  const chip = (on1, label, f) => <button key={label} type="button" onClick={f} style={{ border: '1px solid ' + (on1 ? '#e8710a' : '#d9d5c8'), background: on1 ? '#fbeedb' : '#fff', color: on1 ? '#8a4a0a' : '#6b675c', borderRadius: 14, padding: '3px 10px', font: 'inherit', fontSize: 12, cursor: 'pointer' }}>{label}</button>;
  return (
    <div style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, overflow: 'auto', background: '#fffdf8', color: '#141413', fontSize: 13 }}>
      <div style={{ position: 'sticky', top: 0, zIndex: 2, background: '#fffdf8', padding: '10px 12px', borderBottom: '1px solid #ece8dc' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div><b style={{ fontSize: 14 }}>Issue search</b><div style={{ fontSize: 12, color: '#6b675c' }}>{rows ? list.length + ' of ' + all.length + (all.length === 1 ? ' card' : ' cards') : 'Loading…'}</div></div>
          {onClose && <button type="button" onClick={onClose} aria-label="Close" style={{ width: 26, height: 26, borderRadius: 13, border: '1px solid #d9d5c8', background: '#fff', cursor: 'pointer', padding: 0 }}>{'\u00D7'}</button>}
        </div>
        <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Element number, card number or words" inputMode="search" style={{ flex: 1, minWidth: 0, boxSizing: 'border-box', border: '1px solid #d9d5c8', borderRadius: 14, padding: '6px 12px', font: 'inherit', fontSize: 13, background: '#fff' }} />
          {q && <button type="button" onClick={() => setQ('')} style={{ border: '1px solid #d9d5c8', background: '#fff', borderRadius: 14, padding: '0 10px', font: 'inherit', fontSize: 12, cursor: 'pointer' }}>Clear</button>}
        </div>
        <div style={{ display: 'flex', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
          {chip(!st, 'All status', () => setSt(''))}
          {sts.map((x) => chip(st === x, x.charAt(0).toUpperCase() + x.slice(1), () => setSt(st === x ? '' : x)))}
          {chip(pr === 'critical', 'Critical', () => setPr(pr === 'critical' ? '' : 'critical'))}
          {chip(pr === 'noncritical', 'Non-critical', () => setPr(pr === 'noncritical' ? '' : 'noncritical'))}
          {chip(apOnly, 'Has action plan', () => setApOnly(!apOnly))}
        </div>
      </div>
      {rows && list.length === 0 ? <div style={{ padding: '30px 16px', textAlign: 'center', color: '#6b675c' }}>No card matches. Clear the filters to see every issue.</div> : list.map((r) => <InspItem key={r.element_id} job={job} r={r} rows={rows} />)}
    </div>
  );
}
export default function SphereSearch({ job, id, x, y }) {
  const [on, setOn] = useState(false);
  const [none, setNone] = useState(false);
  useEffect(() => { setOn(false); setNone(false); }, [id]);
  const rows = useIssues(job);
  const hit = (rows || []).filter((r) => String(r.element_id) === String(id) || has(r.description, id) || (r.ap && has(r.ap.body, id)));
  const pencil = () => {
    try {
      window.dispatchEvent(new CustomEvent('ss-ai-fill', { detail: { text: '', element: String(id) } }));   // also switches to the AI tab
      setTimeout(() => window.dispatchEvent(new CustomEvent('ss-sphere-open', { detail: { key: 'issue', direct: true, replace: true } })), 450);
    } catch (e) { /* ignore */ }
  };
  const lens = () => { setOn(true); setNone(false); };   // the search always opens; with the element number it starts filtered, without a match it starts with every issue
  return (
    <>
      <div style={{ position: 'absolute', left: x, top: y + 36, zIndex: 11, pointerEvents: 'auto', display: 'flex', gap: 8, alignItems: 'center' }}>
        <button type="button" onClick={pencil} aria-label={'New issue for ' + id} style={btn}><Pen /></button>
        <button type="button" onClick={lens} aria-label={'Issue search ' + id} style={{ ...btn, opacity: hit.length ? 1 : 0.55 }}>
          <Icon />{hit.length > 0 && <span style={{ position: 'absolute', right: -4, top: -4, minWidth: 16, height: 16, borderRadius: 8, background: '#e5484d', color: '#fff', fontSize: 11, lineHeight: '16px', textAlign: 'center' }}>{hit.length}</span>}
        </button>
        {none && <span style={{ background: 'rgba(20,20,19,.88)', color: '#fff', fontSize: 12, borderRadius: 10, padding: '4px 9px', whiteSpace: 'nowrap' }}>No card found</span>}
      </div>
      {on && <div style={{ position: 'absolute', left: 6, right: 6, top: 6, bottom: 6, zIndex: 30, pointerEvents: 'auto', background: '#fffdf8', borderRadius: 14, overflow: 'hidden' }}><IssueSearchPanel job={job} initialQ={String(id)} onClose={() => setOn(false)} /></div>}
    </>
  );
}
