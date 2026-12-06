'use client';
import { useState, useEffect } from 'react';
import { useIssues, InspItem } from './SphereLists';

// Issue search (AI sphere only): in the 3D model window, when the part number in the popup is mentioned in any issue card or action plan,
// a magnifier-with-house icon appears under the Copy button. It opens a sheet listing every such card, each complete (issue, action plan below).
const has = (txt, id) => !!txt && new RegExp('(^|\\D)' + id + '(\\D|$)').test(String(txt));
const Icon = () => (
  <svg viewBox="0 0 40 40" width="28" height="28" aria-hidden="true"><circle cx="16" cy="16" r="11" fill="rgba(159,230,255,.1)" stroke="#bfe9ff" strokeWidth="2.4" /><path d="M10 18 L16 12 L22 18 V22 H10 Z" fill="none" stroke="#bfe9ff" strokeWidth="1.8" strokeLinejoin="round" /><path d="M13 19 L15.5 21.5 L19.5 16.5" fill="none" stroke="#7fe3a8" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /><path d="M24 24 L33 33" stroke="#bfe9ff" strokeWidth="3.4" strokeLinecap="round" /></svg>
);
export default function SphereSearch({ job, id, x, y }) {
  const [on, setOn] = useState(false);
  const [sphere, setSphere] = useState(false);
  useEffect(() => { setSphere(typeof document !== 'undefined' && document.body.classList.contains('ms-sphere')); }, []);
  useEffect(() => { setOn(false); }, [id]);
  const rows = useIssues(sphere ? job : '');
  if (!sphere || !id || !rows) return null;
  const hit = rows.filter((r) => String(r.element_id) === String(id) || has(r.description, id) || (r.ap && has(r.ap.body, id)));
  if (!hit.length) return null;
  return (
    <>
      <button type="button" onClick={() => setOn(true)} aria-label={'Issue search ' + id} style={{ position: 'absolute', left: x, top: y + 36, zIndex: 11, pointerEvents: 'auto', width: 40, height: 40, borderRadius: 20, border: '1px solid rgba(191,233,255,.6)', background: 'rgba(10,26,51,.9)', display: 'grid', placeItems: 'center', padding: 0, cursor: 'pointer' }}>
        <Icon /><span style={{ position: 'absolute', right: -4, top: -4, minWidth: 16, height: 16, borderRadius: 8, background: '#e5484d', color: '#fff', fontSize: 11, lineHeight: '16px', textAlign: 'center' }}>{hit.length}</span>
      </button>
      {on && (
        <div style={{ position: 'absolute', left: 6, right: 6, top: 6, bottom: 6, zIndex: 30, pointerEvents: 'auto', background: '#fffdf8', color: '#141413', borderRadius: 14, overflow: 'auto', fontSize: 13 }}>
          <div style={{ position: 'sticky', top: 0, zIndex: 2, background: '#fffdf8', padding: '10px 12px', borderBottom: '1px solid #ece8dc', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div><b style={{ fontSize: 14 }}>Issue search</b><div style={{ fontSize: 12, color: '#6b675c' }}>Element {id} {'·'} {hit.length} {hit.length === 1 ? 'card' : 'cards'}</div></div>
            <button type="button" onClick={() => setOn(false)} aria-label="Close" style={{ width: 26, height: 26, borderRadius: 13, border: '1px solid #d9d5c8', background: '#fff', cursor: 'pointer', padding: 0 }}>{'×'}</button>
          </div>
          {hit.map((r) => <InspItem key={r.element_id} job={job} r={r} />)}
        </div>
      )}
    </>
  );
}
