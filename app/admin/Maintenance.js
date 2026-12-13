'use client';
import { useEffect, useRef, useState } from 'react';
import { upload as blobUpload } from '@vercel/blob/client';
import Viewer3D from '../Viewer3D';
import { linkNums, useModelIds } from '../ElemLinks';
import { slugOf } from '../../lib/maintenance';

// Admin > Maintenance (its own tab). Training items Sina walks through: name, clean models (each a Library-... job published from Revit),
// which projects can use it, rules for Sina, steps (model + saved camera view + text) and synonyms. Nothing else on the site reads this yet.
const BOX = { border: '1px solid var(--line)', borderRadius: 8, padding: '10px 12px', marginTop: 10 };
const IN = { width: '100%', font: 'inherit', padding: 8, border: '1px solid var(--line)', borderRadius: 6, boxSizing: 'border-box' };
const H = { fontWeight: 600, marginBottom: 2 };
const arrow = (o) => <span aria-hidden="true" style={{ marginLeft: 'auto', width: 8, height: 8, borderRight: '2px solid var(--mut)', borderBottom: '2px solid var(--mut)', transform: o ? 'rotate(45deg)' : 'rotate(-45deg)', transition: 'transform .15s' }} />;
const HEAD = { display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: '10px 12px', border: 0, background: 'transparent', font: 'inherit', fontWeight: 600, color: 'var(--ink)', cursor: 'pointer', textAlign: 'left' };

function Item({ it, jobs, sel, onOpen, onPreview, onSaved, onDeleted }) {
  const [d, setD] = useState(it);
  const [open, setOpen] = useState(!it.id);
  const [dirty, setDirty] = useState(!it.id);
  const [msg, setMsg] = useState('');
  const [views, setViews] = useState({}); // job -> saved camera views
  const [mst, setMst] = useState({});  // job -> model status text
  const [pics, setPics] = useState({});   // job -> still pictures (Snapshots)
  const up = (p) => { setD((x) => ({ ...x, ...p })); setDirty(true); };
  const slug = it.id ? d.slug : slugOf(d.name);
  const addr = (n) => slug + '-' + n;
  const loadViews = (n) => { const job = addr(n); if (!n || views[job]) return; fetch('/api/aps?job=' + encodeURIComponent(job), { cache: 'no-store' }).then((r) => r.json()).then((j) => setMst((v) => ({ ...v, [job]: !j.model ? 'no model yet' : (j.model.name || 'Model') + ' - ' + (j.model.status === 'success' ? 'ready' : j.model.status === 'failed' ? 'conversion failed' : 'converting ' + (j.model.progress || '')) }))).catch(() => {}); fetch('/api/camviews?job=' + encodeURIComponent(job), { cache: 'no-store' }).then((r) => r.json()).then((j) => setViews((v) => ({ ...v, [job]: j.views || [] }))).catch(() => setViews((v) => ({ ...v, [job]: [] }))); fetch('/api/snap?job=' + encodeURIComponent(job), { cache: 'no-store' }).then((r) => r.json()).then((j) => setPics((v) => ({ ...v, [job]: j.snaps || [] }))).catch(() => setPics((v) => ({ ...v, [job]: [] }))); };
  useEffect(() => { if (open) { (d.steps || []).forEach((s) => loadViews(s.model)); for (let n = 1; n <= (d.models || 0); n++) loadViews(n); } }, [open, d.steps && d.steps.length, d.models, it.id]);
  const save = async (dd) => {
    const cur = dd && dd.name !== undefined ? dd : d;
    setMsg('Saving…');
    const r = await fetch('/api/admin/maintenance', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: it.id || undefined, item: { ...cur, slug } }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { setMsg(j.error || 'Could not save'); return; }
    setDirty(false); setMsg('Saved'); onSaved(it.id ? j : j, it);
  };
  const del = async () => { if (!it.id) { onDeleted(it); return; } if (!confirm('Delete "' + d.name + '"? Models already published stay on the site.')) return; await fetch('/api/admin/maintenance?id=' + it.id, { method: 'DELETE' }); onDeleted(it); };
  const copy = async (t) => { try { await navigator.clipboard.writeText(t); setMsg('Copied: ' + t); } catch (e) { setMsg(t); } };
  const addMedia = async (k, file) => {
    if (!file) return;
    if (!it.id) { setMsg('Save the item first, then upload.'); return; }
    setMsg('Uploading ' + file.name + '…');
    try {
      const safe = String(file.name || 'file').replace(/[^\w.-]+/g, '_').slice(-80);
      const r = await blobUpload('maint/' + it.id + '/' + Date.now() + '-' + safe, file, { access: 'private', handleUploadUrl: '/api/admin/maint-upload', contentType: file.type || undefined, multipart: file.size > 20 * 1024 * 1024 });
      const pre = k === 'video' ? 'V' : 'P';
      const nums = (d.media || []).filter((m) => m.id[0] === pre).map((m) => +m.id.slice(1));
      const m = { id: pre + (Math.max(0, ...nums) + 1), k, name: String(file.name || '').replace(/\.[^.]+$/, '').slice(0, 80), path: r.pathname };
      const nd = { ...d, media: [...(d.media || []), m] };
      setD(nd); await save(nd);
    } catch (e) { setMsg('Upload failed: ' + (e.message || e)); }
  };
  const rename = (id, name) => up({ media: d.media.map((m) => (m.id === id ? { ...m, name } : m)) });
  const tag = (t) => '[[' + t + ']]';
  useModelIds();
  const setStep = (i, p) => up({ steps: d.steps.map((s, k) => (k === i ? { ...s, ...p } : s)) });
  const projs = jobs.filter((j) => !/^Library-/.test(j));
  // models as dropdowns: the steps of each model are grouped under it; a step can move to another model; two models can swap places (their steps go with them)
  const dragRef = useRef(null);
  const [openM, setOpenM] = useState({});
  const [overM, setOverM] = useState(null);
  const groups = (() => {
    const st = d.steps || [], order = [];
    st.forEach((x) => { if (!order.includes(x.model || 0)) order.push(x.model || 0); });
    for (let n = 1; n <= (d.models || 0); n++) if (!order.includes(n)) order.push(n);
    return order.map((m) => ({ model: m, idxs: st.map((x, k) => ((x.model || 0) === m ? k : -1)).filter((k) => k >= 0) }));
  })();
  const moveStep = (i, m) => {   // the step leaves its model and goes after the last step of the target model (numbers are recalculated by themselves)
    const st = d.steps.slice(), x = { ...st[i], model: m, view: '', pic: '' };
    if ((st[i].model || 0) === m) return;
    st.splice(i, 1);
    let at = -1; st.forEach((y, k) => { if ((y.model || 0) === m) at = k; });
    st.splice(at >= 0 ? at + 1 : st.length, 0, x);
    up({ steps: st }); setOpenM((o) => ({ ...o, [m]: true })); if (m) loadViews(m);
  };
  const addStepTo = (m) => {   // a new step goes at the end of that model's steps
    const st = d.steps.slice(); let at = -1; st.forEach((y, k) => { if ((y.model || 0) === m) at = k; });
    st.splice(at >= 0 ? at + 1 : st.length, 0, { text: '', model: m, view: '', pic: '', media: '' });
    up({ steps: st }); setOpenM((o) => ({ ...o, [m]: true })); if (m) loadViews(m);
  };
  const swapGroups = (a, b) => {
    const g = groups.slice(); [g[a], g[b]] = [g[b], g[a]];
    up({ steps: g.flatMap((q) => q.idxs.map((k) => d.steps[k])) });
  };
  // one step row (the step number is its place in the whole card, so numbering continues across models)
  const renderStep = (i) => {
    const s = d.steps[i]; const vs = views[addr(s.model)] || [];
    return (
      <div key={i} draggable onDragStart={(e) => { dragRef.current = i; try { e.dataTransfer.setData('text', 'x'); } catch (x) { /* ignore */ } }} onDragEnd={() => { dragRef.current = null; setOverM(null); }} style={{ margin: '8px 0' }}>
                <div style={{ display: 'flex', gap: 6, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                  <span title="Drag to another model" style={{ cursor: 'grab', color: '#a29c88', paddingTop: 6 }}>{'\u22EE\u22EE'}</span><b style={{ minWidth: 22, paddingTop: 8 }}>{i + 1}.</b>
                  <select style={{ ...IN, width: 'auto' }} value={s.model} onChange={(e) => { if (+e.target.value === (s.model || 0)) return; moveStep(i, +e.target.value); }}>
                    <option value={0}>Model…</option>{Array.from({ length: d.models || 0 }, (_, k) => k + 1).map((n) => <option key={n} value={n}>Model {n}</option>)}
                  </select>
                  <select style={{ ...IN, width: 'auto' }} value={s.media ? 'm:' + s.media : s.pic ? 'p:' + s.pic : s.view ? 'v:' + s.view : ''} onChange={(e) => { const v = e.target.value; setStep(i, v.startsWith('m:') ? { media: v.slice(2), view: '', pic: '' } : v.startsWith('p:') ? { pic: v.slice(2), view: '', media: '' } : v.startsWith('v:') ? { view: v.slice(2), pic: '', media: '' } : { view: '', pic: '', media: '' }); }} disabled={!s.model && !(d.media || []).length}>
                    <option value="">Angle, picture, photo or video…</option>
                    {vs.map((v) => <option key={v.id} value={'v:' + v.id}>Angle {v.n ? v.n + '. ' : ''}{v.name}</option>)}
                    {(pics[addr(s.model)] || []).map((p) => <option key={p.id} value={'p:' + p.id}>Picture: {p.name || p.id}</option>)}
                    {(d.media || []).map((m) => <option key={m.id} value={'m:' + m.id}>{m.k === 'video' ? 'Play video ' : 'Show photo '}{m.id}: {m.name}</option>)}
                  </select>
                  <div style={{ flex: '1 1 220px', minWidth: 0 }}>
                    <textarea style={{ ...IN, width: '100%', minHeight: 44 }} value={s.text} onChange={(e) => setStep(i, { text: e.target.value })} />
                    {s.text && (/\d{5,9}|\[\[/.test(s.text)) && <div style={{ fontSize: 12.5, color: '#5b6b73', margin: '2px 2px 0', wordBreak: 'break-word' }}>{previewText(s.text, 'pv' + i)}</div>}
                  </div>
                  {it.id && (s.model > 0 || s.media) && <button type="button" className="ph-btn" onClick={() => onPreview(s.model ? addr(s.model) : '', s.media ? { ...s, media: (d.media || []).find((m) => m.id === s.media) } : s)}>Preview</button>}
                  <button type="button" className="ph-btn" onClick={() => up({ steps: d.steps.filter((_, k) => k !== i) })} aria-label="Remove step">×</button>
                </div>
      </div>);
  };
  return (
    <div style={{ border: '1px solid var(--line)', borderRadius: 8, marginTop: 10, background: '#fff' }}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} style={HEAD}><span>{d.name || 'New item'}</span>{dirty && <span className="muted" style={{ fontWeight: 400, fontSize: 13 }}>not saved</span>}{arrow(open)}</button>
      {open && (
        <div style={{ padding: '0 12px 12px' }}>
          <div style={BOX}><div style={H}>Name</div><div className="muted" style={{ fontSize: 13, marginBottom: 6 }}>You choose it (Circuit breaker, Contactor…). The model addresses are made from it{it.id ? ' and are now fixed' : ''}.</div>
            <input style={IN} value={d.name} onChange={(e) => up({ name: e.target.value })} /></div>

          <div style={BOX}><div style={H}>Models</div><div className="muted" style={{ fontSize: 13, marginBottom: 6 }}>Each model is one package: the model itself (assigned from Revit by its address), then the steps of that model. Tap a model to open it. Copy the address and paste it in Revit as the Project Number, then publish.{!it.id ? ' Save first to fix the addresses.' : ''}</div>
            {groups.map((g, gi) => {
              const n = g.model, isOpen = openM[n] !== false && (openM[n] !== undefined || gi === 0), over = overM === n;
              const okUp = gi > 0 && g.idxs.length > 0 && groups[gi - 1].idxs.length > 0, okDn = gi < groups.length - 1 && g.idxs.length > 0 && groups[gi + 1].idxs.length > 0;
              return (
                <div key={'g' + n} style={{ border: '1.5px solid ' + (over ? '#2b7bff' : '#d9d4c2'), borderRadius: 12, margin: '10px 0', overflow: 'hidden', background: over ? '#f1f6ff' : '#fff' }}
                  onDragOver={(e) => { if (dragRef.current != null) { e.preventDefault(); setOverM(n); } }} onDragLeave={() => setOverM((x) => (x === n ? null : x))} onDrop={(e) => { e.preventDefault(); if (dragRef.current != null) moveStep(dragRef.current, n); dragRef.current = null; setOverM(null); }}>
                  <div role="button" tabIndex={0} aria-expanded={isOpen} onClick={() => setOpenM((x) => ({ ...x, [n]: !isOpen }))} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px', background: '#f7f4ea', cursor: 'pointer', userSelect: 'none', flexWrap: 'wrap' }}>
                    <span aria-hidden="true" style={{ fontSize: 11 }}>{isOpen ? '\u25BC' : '\u25B6'}</span>
                    <b style={{ minWidth: 28, height: 28, borderRadius: 8, background: '#141413', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>{n || '-'}</b>
                    <b style={{ fontSize: 14.5 }}>{n ? 'Model ' + n : 'No model'}</b>
                    {n > 0 && it.id && <span style={{ fontSize: 11.5, fontWeight: 600, padding: '2px 9px', borderRadius: 20, background: mst[addr(n)] && /ready/.test(mst[addr(n)]) ? '#e3f3e6' : '#fde8e6', color: mst[addr(n)] && /ready/.test(mst[addr(n)]) ? '#2e7d32' : '#c62828' }}>{mst[addr(n)] && /ready/.test(mst[addr(n)]) ? 'model ready' : mst[addr(n)] ? 'model not ready' : '…'}</span>}
                    <span className="muted" style={{ fontSize: 12 }}>{g.idxs.length} steps</span>
                    <span style={{ flex: 1 }} />
                    <button type="button" className="ph-btn" disabled={!okUp} onClick={(e) => { e.stopPropagation(); swapGroups(gi, gi - 1); }} aria-label="Move model up">{'\u25B2'}</button>
                    <button type="button" className="ph-btn" disabled={!okDn} onClick={(e) => { e.stopPropagation(); swapGroups(gi, gi + 1); }} aria-label="Move model down">{'\u25BC'}</button>
                  </div>
                  {isOpen && <div style={{ padding: '4px 12px 12px' }}>
                    {n > 0 && <div style={{ marginTop: 8 }}>
                      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.05em', textTransform: 'uppercase', color: '#6b6759', marginBottom: 4 }}>The model of this package</div>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', padding: 10, borderRadius: 10, background: '#f4f6f7', border: '1px solid #e3e8ea' }}>
                        <code style={{ flex: '1 1 240px', minWidth: 200, overflowWrap: 'anywhere' }}>{addr(n)}</code>
                        {it.id && <span className="muted" style={{ fontSize: 12 }}>{(views[addr(n)] || []).length} views, {(pics[addr(n)] || []).length} pictures</span>}
                        <button type="button" className="ph-btn" onClick={() => copy(addr(n))}>Copy</button>
                        {it.id && <button type="button" className="ph-btn" onClick={() => copy(tag('M' + n))}>{tag('M' + n)}</button>}
                        {it.id && <button type="button" className="ph-btn" onClick={() => onOpen(sel === addr(n) ? '' : addr(n))}>{sel === addr(n) ? 'Close' : 'Open'}</button>}
                        {it.id && <b style={{ flex: '1 1 100%', fontSize: 12, color: mst[addr(n)] && /ready/.test(mst[addr(n)]) ? '#2e7d32' : '#c62828' }}>{mst[addr(n)] || '…'}</b>}
                      </div>
                      {it.id && ((views[addr(n)] || []).length || (pics[addr(n)] || []).length) ? (
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', margin: '6px 0 0', fontSize: 12 }}>
                          {(views[addr(n)] || []).map((v) => <button key={v.id} type="button" className="ph-btn" style={{ fontSize: 12 }} onClick={() => copy(tag('M' + n + '.A' + (v.n || '')))} title={v.name}>{tag('M' + n + '.A' + (v.n || ''))}</button>)}
                          {(pics[addr(n)] || []).map((p2) => <button key={'p' + p2.id} type="button" className="ph-btn" style={{ fontSize: 12 }} onClick={() => copy(tag('M' + n + '.S' + p2.id))} title={p2.name}>{tag('M' + n + '.S' + p2.id)}</button>)}
                        </div>) : null}
                    </div>}
                    <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.05em', textTransform: 'uppercase', color: '#6b6759', margin: '12px 0 0' }}>Steps of this model (numbers continue across all models)</div>
                    {g.idxs.map((i) => renderStep(i))}
                    <div style={{ marginTop: 8, border: '1.5px dashed #c9c3ae', borderRadius: 10, padding: 8, textAlign: 'center', fontSize: 12.5, color: '#8a8576' }}>Drop a step here to add it to {n ? 'Model ' + n : 'this group'}</div>
                    <button type="button" className="ph-btn" style={{ marginTop: 8 }} onClick={() => addStepTo(n)}>+ Add step to {n ? 'Model ' + n : 'this group'}</button>
                  </div>}
                </div>);
            })}
            <button type="button" className="ph-btn" onClick={() => up({ models: (d.models || 0) + 1 })}>+ Add model</button></div>

          <div style={BOX}><div style={H}>Photos and videos</div><div className="muted" style={{ fontSize: 13, marginBottom: 6 }}>Each file gets a tag (P1, V1…). Copy the tag and paste it in a step text or in the rules, so Sina knows when to show it or play it.{!it.id ? ' Save the item first, then upload.' : ''}</div>
            {(d.media || []).map((m) => (
              <div key={m.id} style={{ display: 'flex', gap: 6, alignItems: 'center', margin: '4px 0', flexWrap: 'wrap' }}>
                <b style={{ minWidth: 26 }}>{m.id}</b>
                <input style={{ ...IN, flex: '1 1 160px', width: 'auto' }} value={m.name} onChange={(e) => rename(m.id, e.target.value)} aria-label="Name" />
                <button type="button" className="ph-btn" onClick={() => copy(tag(m.id))}>{tag(m.id)}</button>
                <button type="button" className="ph-btn" onClick={() => onPreview('', { media: m })}>Preview</button>
                <button type="button" className="ph-btn" onClick={() => up({ media: d.media.filter((x) => x.id !== m.id) })} aria-label="Remove">×</button>
              </div>))}
            {it.id && <div style={{ display: 'flex', gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
              <label className="ph-btn" style={{ cursor: 'pointer' }}>+ Upload photo<input type="file" accept="image/*" style={{ display: 'none' }} onChange={(e) => { addMedia('photo', e.target.files[0]); e.target.value = ''; }} /></label>
              <label className="ph-btn" style={{ cursor: 'pointer' }}>+ Upload video<input type="file" accept="video/*" style={{ display: 'none' }} onChange={(e) => { addMedia('video', e.target.files[0]); e.target.value = ''; }} /></label>
            </div>}</div>

          <div style={BOX}><div style={H}>Assigned to</div><div className="muted" style={{ fontSize: 13, marginBottom: 6 }}>Tick by hand, or ask Sina to tick it.</div>
            <label style={{ display: 'flex', gap: 8, padding: '4px 0' }}><input type="checkbox" checked={!!d.general} onChange={(e) => up({ general: e.target.checked })} /> General (all projects)</label>
            {projs.map((p) => <label key={p} style={{ display: 'flex', gap: 8, padding: '4px 0' }}><input type="checkbox" checked={d.projects.includes(p)} onChange={(e) => up({ projects: e.target.checked ? [...d.projects, p] : d.projects.filter((x) => x !== p) })} /> {p}</label>)}</div>

          <div style={BOX}><div style={H}>Rules for Sina</div><div className="muted" style={{ fontSize: 13, marginBottom: 6 }}>What to say and what not to say.</div>
            <textarea style={{ ...IN, minHeight: 70 }} value={d.rules} onChange={(e) => up({ rules: e.target.value })} /></div>

          <div style={BOX}><div style={H}>Synonyms</div><div className="muted" style={{ fontSize: 13, marginBottom: 6 }}>Other words, other languages. Separate with commas.</div>
            <textarea style={{ ...IN, minHeight: 50 }} value={d.syn} onChange={(e) => up({ syn: e.target.value })} /></div>

          <div style={{ display: 'flex', gap: 8, marginTop: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <button type="button" className="ph-btn" onClick={() => save()}>Save</button>
            <button type="button" className="ph-btn" onClick={del}>Delete</button>
            <span className="muted" style={{ fontSize: 13 }}>{msg}</span>
          </div>
        </div>
      )}
    </div>
  );
}


// like the issue card: a part number of the open model is a blue link, and a [[M1.A2]] / [[V1]] tag is shown as a small chip
function previewText(t, key) {
  const out = []; let last = 0, m, k = 0;
  const re = /\[\[\s*([^\]]+?)\s*\]\]/g;
  while ((m = re.exec(t))) {
    if (m.index > last) out.push(<span key={key + 'a' + k++}>{linkNums(t.slice(last, m.index), key + 'x' + k)}</span>);
    out.push(<span key={key + 'c' + k++} style={{ background: '#e3f0fd', color: '#1565c0', borderRadius: 6, padding: '0 6px', margin: '0 2px', fontSize: 12 }}>{'\u{1F4F7} ' + m[1]}</span>);
    last = m.index + m[0].length;
  }
  if (last < t.length) out.push(<span key={key + 'z' + k++}>{linkNums(t.slice(last), key + 'y' + k)}</span>);
  return out;
}
export default function Maintenance() {
  const [items, setItems] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [draft, setDraft] = useState(0);
  const [sel, setSel] = useState('');   // the model shown in the fixed place at the top
  const [still, setStill] = useState(null);   // { url, video } shown in the top box instead of the model
  const preview = (job, st) => {
    setStill(null);
    const top = () => { try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { /* ignore */ } };
    if (st && st.media) { setSel(job || 'media'); setStill({ url: '/api/maint/file?p=' + encodeURIComponent(st.media.path) + '&raw=1', video: st.media.k === 'video', name: st.media.id + ' ' + st.media.name }); top(); return; }
    if (st && st.pic && !st.view) { setSel(job); setStill({ url: '/api/snap/file?id=' + st.pic, video: false, name: 'Picture' }); top(); return; }
    const go = () => { if (st && st.view) window.dispatchEvent(new CustomEvent('ss-goto-view', { detail: { id: st.view } })); };
    const same = sel === job; setSel(job); top();
    if (same) go(); else [2500, 5000, 8000].forEach((t) => setTimeout(go, t)); // the model needs a moment to load, so the angle is asked for again a few times (harmless if repeated)
  };
  const openModel = (job) => { setStill(null); setSel(job); if (job) { try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) { /* ignore */ } } };
  useEffect(() => {
    fetch('/api/admin/maintenance', { cache: 'no-store' }).then((r) => r.json()).then((j) => setItems(j.items || [])).catch(() => setItems([]));
    fetch('/api/admin/jobs', { cache: 'no-store' }).then((r) => r.json()).then((j) => setJobs((j.jobs || []).map((x) => x.job))).catch(() => {});
  }, []);
  const blank = { name: '', slug: '', general: false, projects: [], rules: '', syn: '', models: 0, steps: [] };
  return (
    <div style={{ maxWidth: 820 }}>
      <div style={{ border: '1px solid var(--line)', borderRadius: 10, padding: 10, marginBottom: 12, background: '#fff' }}>
        {sel ? (
          <>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}><b style={{ wordBreak: 'break-all' }}>{sel === 'media' ? 'Photo or video' : sel}</b><button type="button" className="ph-btn" style={{ marginLeft: 'auto' }} onClick={() => { setSel(''); setStill(null); }}>Close</button></div>
            {still ? (still.video ? <video src={still.url} controls autoPlay playsInline style={{ width: '100%', borderRadius: 8, background: '#000' }} /> : <img src={still.url} alt={still.name} style={{ width: '100%', borderRadius: 8 }} />) : <Viewer3D key={sel} job={sel} />}
            {still && <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>{still.name}. <button type="button" className="ph-btn" onClick={() => setStill(null)}>{sel === 'media' ? 'Close' : 'Back to the model'}</button></div>}
          </>
        ) : <div className="muted" style={{ textAlign: 'center', padding: '48px 12px' }}>Choose a model: open a maintenance item below and press Open next to a model. It shows here, and you can save camera views under it.</div>}
      </div>
      <div className="muted" style={{ fontSize: 14 }}>Training items Sina can walk through step by step. Each has its own clean models.</div>
      {items === null && <div className="muted">Loading…</div>}
      {(items || []).map((it) => <Item key={it.id} it={it} jobs={jobs} sel={sel} onOpen={openModel} onPreview={preview} onSaved={(j) => setItems((l) => l.map((x) => (x.id === j.id ? { id: j.id, ...j.item } : x)))} onDeleted={(x) => setItems((l) => l.filter((y) => y.id !== x.id))} />)}
      {draft > 0 && <Item key={'new' + draft} it={{ ...blank, id: '' }} jobs={jobs} sel={sel} onOpen={openModel} onPreview={preview} onSaved={(j) => { setItems((l) => [...(l || []), { id: j.id, ...j.item }]); setDraft(0); }} onDeleted={() => setDraft(0)} />}
      {!draft && <button type="button" className="ph-btn" style={{ marginTop: 10 }} onClick={() => setDraft(1)}>+ New maintenance item</button>}
    </div>
  );
}
