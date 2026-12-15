'use client';
import { useEffect, useRef, useState } from 'react';
import { upload as blobUpload } from '@vercel/blob/client';
import Viewer3D from '../Viewer3D';
import { linkNums, goPart, useModelIds } from '../ElemLinks';
import { slugOf } from '../../lib/maintenance';
import { aiNotes, stripAi } from '../../lib/aitext';
import { tagEls, normPairs, viewTable } from '../../lib/elemtag';
import StepText, { stepChips } from './StepText';
import { langParts, hasLang } from '../../lib/steplang';

// Admin > Maintenance (its own tab). Training items Sina walks through: name, clean models (each a Library-... job published from Revit),
// which projects can use it, rules for Sina, steps (model + saved camera view + text) and synonyms. Nothing else on the site reads this yet.
const BOX = { border: '1px solid var(--line)', borderRadius: 8, padding: '10px 12px', marginTop: 10 };
const IN = { width: '100%', font: 'inherit', padding: 8, border: '1px solid var(--line)', borderRadius: 6, boxSizing: 'border-box' };
const H = { fontWeight: 600, marginBottom: 2 };
const SUB = { border: '1px solid #e3dfd2', borderRadius: 12, padding: '10px 12px 12px', marginTop: 10, background: '#fdfcf9' };
const arrow = (o) => <span aria-hidden="true" style={{ marginLeft: 'auto', width: 8, height: 8, borderRight: '2px solid var(--mut)', borderBottom: '2px solid var(--mut)', transform: o ? 'rotate(45deg)' : 'rotate(-45deg)', transition: 'transform .15s' }} />;
const HEAD = { display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: '10px 12px', border: 0, background: 'transparent', font: 'inherit', fontWeight: 600, color: 'var(--ink)', cursor: 'pointer', textAlign: 'left' };

function Item({ it, jobs, sel, onOpen, onPreview, onSaved, onDeleted }) {
  const [d, setD] = useState(it);
  const [open, setOpen] = useState(!it.id);
  const [dirty, setDirty] = useState(!it.id);
  const [msg, setMsg] = useState('');
  const [fqForm, setFqForm] = useState(null);   // the + Add form of the Fast question box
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
  const addMedia = async (k, file, model) => {
    if (!file) return;
    if (!it.id) { setMsg('Save the item first, then upload.'); return; }
    setMsg('Uploading ' + file.name + '…');
    try {
      const safe = String(file.name || 'file').replace(/[^\w.-]+/g, '_').slice(-80);
      const r = await blobUpload('maint/' + it.id + '/' + Date.now() + '-' + safe, file, { access: 'private', handleUploadUrl: '/api/admin/maint-upload', contentType: file.type || undefined, multipart: file.size > 20 * 1024 * 1024 });
      const pre = k === 'video' ? 'V' : k === 'file' ? 'F' : 'P';
      const nums = (d.media || []).filter((m) => m.id[0] === pre).map((m) => +m.id.slice(1));
      const m = { id: pre + (Math.max(0, ...nums) + 1), k, model: model || 0, name: String(file.name || '').replace(/\.[^.]+$/, '').slice(0, 80), path: r.pathname };
      const nd = { ...d, media: [...(d.media || []), m] };
      setD(nd); await save(nd);
    } catch (e) { setMsg('Upload failed: ' + (e.message || e)); }
  };
  const addMany = async (files, model) => {   // several files at once; one Save at the end
    const list = Array.from(files || []); if (!list.length) return;
    if (!it.id) { setMsg('Save the item first, then upload.'); return; }
    let media = [...(d.media || [])], okN = 0;
    for (const file of list) {
      const k = /^image\//.test(file.type) ? 'photo' : /^video\//.test(file.type) ? 'video' : 'file', pre = k === 'video' ? 'V' : k === 'file' ? 'F' : 'P';
      setMsg('Uploading ' + (okN + 1) + ' of ' + list.length + ': ' + file.name + '\u2026');
      try {
        const safe = String(file.name || 'file').replace(/[^\w.-]+/g, '_').slice(-80);
        const r = await blobUpload('maint/' + it.id + '/' + Date.now() + '-' + safe, file, { access: 'private', handleUploadUrl: '/api/admin/maint-upload', contentType: file.type || undefined, multipart: file.size > 20 * 1024 * 1024 });
        const nums = media.filter((m) => m.id[0] === pre).map((m) => +m.id.slice(1));
        media = [...media, { id: pre + (Math.max(0, ...nums) + 1), k, model: model || 0, name: String(file.name || '').replace(/\.[^.]+$/, '').slice(0, 80), path: r.pathname }]; okN++;
      } catch (e) { setMsg('Upload failed for ' + file.name + ': ' + (e.message || e)); }
    }
    if (okN) { const nd = { ...d, media }; setD(nd); await save(nd); }
  };
  // synonyms of a model: the AI proposes, the person ticks
  const [synBusy, setSynBusy] = useState(0), [synTab, setSynTab] = useState('en');
  const fillSyn = async (n) => {
    setSynBusy(n);
    try {
      const r = await fetch('/api/admin/maint-syn', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: d.name, model: n, steps: (d.steps || []).filter((x) => (x.model || 0) === n).map((x) => x.text) }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.words) { setMsg(j.error || 'The AI could not fill it'); setSynBusy(0); return; }
      const cur = (d.msyn || {})[n] || {}, g = {};
      ['en', 'fa', 'es'].forEach((l) => { const have = cur[l] || []; g[l] = [...have, ...(j.words[l] || []).filter((w) => !have.some((x) => x.v.toLowerCase() === w.toLowerCase())).map((w) => ({ v: w, ok: false }))]; });
      up({ msyn: { ...(d.msyn || {}), [n]: g } });
    } catch (e) { setMsg('The AI could not fill it'); }
    setSynBusy(0);
  };
  const setSyn = (n, l, i, p) => { const g = { ...((d.msyn || {})[n] || {}) }; g[l] = (g[l] || []).map((w, k) => (k === i ? { ...w, ...p } : w)).filter((w) => w.v !== ''); up({ msyn: { ...(d.msyn || {}), [n]: g } }); };
  // test: open the player at the first step of this model and ask Sina to explain it, like she does for a person
  const testModel = (n, stp) => {
    const lg = (window.__ssSinaLang && window.__ssSinaLang()) || '', lgName = lg ? ({ en: 'English', fa: 'Persian (Farsi)', es: 'Spanish', zh: 'Chinese' })[lg] || '' : '';   // the language chosen in Sina's own language switch
    window.dispatchEvent(new CustomEvent('ss-maint-open', { detail: { id: it.id, step: stp } }));
    const ask = () => { window.__ssNoIntro = false; try { window.__ssSinaSend && window.__ssSinaSend('TEST of the maintenance item "' + d.name + '" (id ' + it.id + '). The player is already open at step ' + stp + ' (model ' + n + '). Call maint_goto with step "' + stp + '" (do NOT call maint_start), then explain it as you would to a technician, ' + (lgName ? 'speaking ONLY ' + lgName + ', the language Sina is set to now (translate the step text if needed)' : 'in the language I am using now') + '. Wait for me to say next.'); } catch (e) { /* ignore */ } };
    // Sina speaks only with her live voice: switch it on if it is off, wait until it is connected, then ask her to explain
    try {
      window.__ssNoIntro = true; setTimeout(() => { window.__ssNoIntro = false; }, 60000);   // only for this Test; never stays on   // the Test goes straight to the step: no "I am Sina..." introduction
      if (!(window.__ssSinaVoiceOn && window.__ssSinaVoiceOn())) window.dispatchEvent(new Event('ss-sina-voice'));
      let tries = 0;
      const wait = () => { tries++; if (window.__ssSinaRtReady && window.__ssSinaRtReady()) setTimeout(ask, 3500); else if (tries < 40) setTimeout(wait, 500); else ask(); };
      setTimeout(wait, 800);
    } catch (e) { /* ignore */ }
  };
  const setAi = (n, p) => up({ ai: { ...(d.ai || {}), [n]: { start: '', style: 'short', note: '', ...((d.ai || {})[n] || {}), ...p } } });
  const rename = (id, name) => up({ media: d.media.map((m) => (m.id === id ? { ...m, name } : m)) });
  const tag = (t) => '[[' + t + ']]';
  useModelIds();
  const setStep = (i, p) => up({ steps: d.steps.map((s, k) => (k === i ? { ...s, ...p } : s)) });
  const projs = jobs.filter((j) => !/^Library-/.test(j));
  // models as dropdowns: the steps of each model are grouped under it; a step can move to another model; two models can swap places (their steps go with them)
  const dragRef = useRef(null);
  const [openM, setOpenM] = useState({});
  const [delAsk, setDelAsk] = useState(-1);   // the step the trash was pressed on, waiting for the person's yes
  const [openS, setOpenS] = useState({});   // steps are closed rows; the person opens the one to edit
  const [overM, setOverM] = useState(null);
  const groups = (() => {
    const st = d.steps || [], order = [];
    st.forEach((x) => { if (!order.includes(x.model || 0)) order.push(x.model || 0); });
    for (let n = 1; n <= (d.models || 0); n++) if (!order.includes(n) && !(d.removed || []).includes(n)) order.push(n);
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
  // Change model: pick any published project model and put it into this package's slot
  const [pkr, setPkr] = useState(null);   // { n, sel, msg, busy }
  const [pst, setPst] = useState({});     // project job -> status text
  const statusOf = (j) => (!j.model ? 'no model yet' : j.model.status === 'success' ? 'ready' : j.model.status === 'failed' ? 'conversion failed' : 'converting ' + (j.model.progress || ''));
  const openPick = (n) => {
    if (pkr && pkr.n === n) { setPkr(null); return; }
    setPkr({ n, sel: '', msg: '', busy: false });
    projs.forEach((pj) => { if (pst[pj]) return; fetch('/api/aps?job=' + encodeURIComponent(pj), { cache: 'no-store' }).then((r) => r.json()).then((j) => setPst((v) => ({ ...v, [pj]: statusOf(j) }))).catch(() => setPst((v) => ({ ...v, [pj]: '?' }))); });
  };
  const doAssign = async () => {
    if (!pkr || !pkr.sel) return;
    const n = pkr.n; setPkr((x) => ({ ...x, busy: true, msg: '' }));
    try {
      const r = await fetch('/api/admin/models', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ job: pkr.sel, to: 'maint', id: it.id, slot: n }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || j.error) { setPkr((x) => ({ ...x, busy: false, msg: '\u2717 ' + (j.error || 'Could not assign') })); return; }
      const a2 = await fetch('/api/aps?job=' + encodeURIComponent(addr(n)), { cache: 'no-store' }).then((q) => q.json()).catch(() => ({}));
      setMst((v) => ({ ...v, [addr(n)]: !a2.model ? 'no model yet' : (a2.model.name || 'Model') + ' - ' + statusOf(a2) }));
      setViews((v) => { const c = { ...v }; delete c[addr(n)]; return c; }); loadViews(n);
      setPkr((x) => ({ ...x, busy: false, sel: '', msg: '\u2713 Model ' + n + ' now uses: ' + pkr.sel + ' (' + (a2.model ? statusOf(a2) : 'no model yet') + ')' }));
    } catch (e) { setPkr((x) => ({ ...x, busy: false, msg: '\u2717 ' + (e.message || e) })); }
  };
  const firstModel = (groups.find((g) => g.model > 0) || { model: 1 }).model;   // media saved before models had their own cards belong to the first model
  // delete with undo: the change is only in this editor until Save, and Undo (9 s) brings the old state back
  const [askDel, setAskDel] = useState(null), [undoBar, setUndoBar] = useState(null), undoT = useRef(0);
  const keep = (msg) => { setUndoBar({ msg, d }); clearTimeout(undoT.current); undoT.current = setTimeout(() => setUndoBar(null), 9000); };
  const undoNow = () => { if (undoBar) { setD(undoBar.d); setDirty(true); setUndoBar(null); setAskDel(null); } };
  const delModel = (n, keepSteps) => {   // the Revit model and its address stay; only this card (steps, media) leaves the item
    keep('Model ' + n + ' card deleted');
    const other = (groups.find((g) => g.model > 0 && g.model !== n) || {}).model || 0;
    let steps = (d.steps || []).filter((x) => keepSteps || (x.model || 0) !== n).map((x) => ((x.model || 0) === n ? { ...x, model: other, view: '', pic: '' } : x));
    const media = (d.media || []).filter((x) => (x.model || firstModel) !== n);
    let models = d.models || 0, removed = [...(d.removed || []), n];
    while (models > 0 && removed.includes(models)) { removed = removed.filter((x) => x !== models); models -= 1; }
    up({ steps, media, models, removed }); setAskDel(null);
  };
  const addModelCard = () => { const rm = (d.removed || []).slice().sort((a, b) => a - b); if (rm.length) up({ removed: rm.slice(1) }); else up({ models: (d.models || 0) + 1 }); };
  const addStepTo = (m) => {   // a new step goes at the end of that model's steps
    const st = d.steps.slice(); let at = -1; st.forEach((y, k) => { if ((y.model || 0) === m) at = k; });
    const ni = at >= 0 ? at + 1 : st.length;
    st.splice(ni, 0, { text: '', model: m, view: '', pic: '', media: '' });
    setOpenS((o) => ({ ...o, [ni]: true }));
    up({ steps: st }); setOpenM((o) => ({ ...o, [m]: true })); if (m) loadViews(m);
  };
  const swapGroups = (a, b) => {
    const g = groups.slice(); [g[a], g[b]] = [g[b], g[a]];
    up({ steps: g.flatMap((q) => q.idxs.map((k) => d.steps[k])) });
  };
  // one step row (the step number is its place in the whole card, so numbering continues across models)
  const swapStep = (i, dir) => {   // arrows: the step trades its place with the previous / next step of the same model (numbers follow by themselves)
    const g = groups.find((q) => q.idxs.includes(i)); if (!g) return;
    const j = g.idxs[g.idxs.indexOf(i) + dir]; if (j == null) return;
    const st = d.steps.slice(); [st[i], st[j]] = [st[j], st[i]];
    setOpenS((o) => ({ ...o, [i]: !!o[j], [j]: !!o[i] }));
    up({ steps: st });
  };
  const renderStep = (i) => {
    const s = d.steps[i]; const vs = views[addr(s.model)] || [];
    const sc = stepChips(s.text), isOpen = !!openS[i];
    const chip = { fontSize: 11, padding: '1px 7px', borderRadius: 10, background: '#dcfce7', color: '#166534' };
    return (
      <div key={i} style={{ margin: '8px 0', border: '1px solid #cbd5e1', borderRadius: 10, background: '#fafafa', overflow: 'hidden' }}>
        <div draggable onDragStart={(e) => { dragRef.current = i; try { e.dataTransfer.setData('text', 'x'); } catch (x) { /* ignore */ } }} onDragEnd={() => { dragRef.current = null; setOverM(null); }} onClick={() => setOpenS((o) => ({ ...o, [i]: !o[i] }))} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 10, cursor: 'pointer' }}>
          <span style={{ display: 'inline-flex', flexDirection: 'column', gap: 2 }} onClick={(e) => e.stopPropagation()}>{[-1, 1].map((dir) => { const g = groups.find((q) => q.idxs.includes(i)); const pos = g ? g.idxs.indexOf(i) : -1; const ok = g && pos + dir >= 0 && pos + dir < g.idxs.length; return <button key={dir} type="button" disabled={!ok} title={dir < 0 ? 'Move this step up' : 'Move this step down'} onClick={() => swapStep(i, dir)} style={{ width: 26, height: 20, padding: 0, border: '1px solid #cbd5e1', borderRadius: 5, background: ok ? '#fff' : '#f1f5f9', color: ok ? '#334155' : '#b6bfc9', cursor: ok ? 'pointer' : 'default', fontSize: 11, lineHeight: 1 }}>{dir < 0 ? '\u25B2' : '\u25BC'}</button>; })}</span>
          <span title="Drag to another model" style={{ cursor: 'grab', color: '#a29c88' }}>{'\u22EE\u22EE'}</span>
          <span style={{ fontSize: 13, display: 'inline-block', transform: isOpen ? 'rotate(90deg)' : 'none', transition: '.15s' }}>{'\u25B6'}</span>
          <b style={{ minWidth: 22 }}>{i + 1}.</b>
          {sc.langs.map((k) => <span key={k} style={chip}>{k.toUpperCase() + ' \u2714'}</span>)}
          {sc.ai && <span style={{ ...chip, background: '#ede9fe', color: '#5b21b6' }}>AI</span>}
          <span style={{ flex: 1, minWidth: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', color: '#334155', fontSize: 14 }}>{sc.preview || '(empty step)'}</span>
          <button type="button" title="Delete this step" aria-label="Delete this step" onClick={(e) => { e.stopPropagation(); setDelAsk(i); }} style={{ border: '1px solid #fca5a5', background: '#fff', color: '#b91c1c', borderRadius: 8, width: 34, height: 34, fontSize: 17, cursor: 'pointer', flex: 'none' }}>{'\uD83D\uDDD1'}</button>
        </div>
        {delAsk === i && <div role="dialog" aria-label="Delete step" onClick={(e) => { e.stopPropagation(); setDelAsk(-1); }} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, zIndex: 3000 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ background: '#fff', borderRadius: 12, padding: 16, maxWidth: 340, width: '100%' }}>
            <b>{'Delete step ' + (i + 1) + '?'}</b>
            <div style={{ color: '#64748b', fontSize: 13, margin: '6px 0 12px' }}>{'\u201C' + String(sc.preview || '(empty step)').slice(0, 40) + '\u201D \u2014 only this step is removed. Other steps and models stay; the numbers update by themselves.'}</div>
            <button type="button" className="ph-btn" onClick={() => setDelAsk(-1)}>Cancel</button>{' '}
            <button type="button" className="ph-btn" style={{ background: '#dc2626', color: '#fff', borderColor: '#dc2626' }} onClick={() => { keep('Step deleted'); setDelAsk(-1); setOpenS({}); up({ steps: d.steps.filter((_, k) => k !== i) }); }}>Delete step</button>
          </div>
        </div>}
        {isOpen && <div style={{ padding: '0 10px 10px' }}>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
            <select style={{ ...IN, width: 'auto' }} value={s.model} onChange={(e) => { if (+e.target.value === (s.model || 0)) return; moveStep(i, +e.target.value); }}>
              <option value={0}>Model\u2026</option>{Array.from({ length: d.models || 0 }, (_, k) => k + 1).map((n) => <option key={n} value={n}>Model {n}</option>)}
            </select>
            <select style={{ ...IN, width: 'auto' }} value={s.media ? 'm:' + s.media : s.pic ? 'p:' + s.pic : s.view ? 'v:' + s.view : ''} onChange={(e) => { const v = e.target.value; setStep(i, v.startsWith('m:') ? { media: v.slice(2), view: '', pic: '' } : v.startsWith('p:') ? { pic: v.slice(2), view: '', media: '' } : v.startsWith('v:') ? { view: v.slice(2), pic: '', media: '' } : { view: '', pic: '', media: '' }); }} disabled={!s.model && !(d.media || []).length}>
              <option value="">Angle, picture, photo or video\u2026</option>
              {vs.map((v) => <option key={v.id} value={'v:' + v.id}>Angle {v.n ? v.n + '. ' : ''}{v.name}</option>)}
              {(pics[addr(s.model)] || []).map((p) => <option key={p.id} value={'p:' + p.id}>Picture: {p.name || p.id}</option>)}
              {(d.media || []).map((m) => <option key={m.id} value={'m:' + m.id}>{m.k === 'video' ? 'Play video ' : m.k === 'file' ? 'Open file ' : 'Show photo '}{m.id}: {m.name}</option>)}
            </select>
            {it.id && (s.model > 0 || s.media) && <button type="button" className="ph-btn" onClick={() => onPreview(s.model ? addr(s.model) : '', s.media ? { ...s, media: (d.media || []).find((m) => m.id === s.media) } : s)}>Preview</button>}
            <button type="button" className="ph-btn" onClick={() => { keep('Step deleted'); up({ steps: d.steps.filter((_, k) => k !== i) }); }} aria-label="Remove step">{'\u00d7'}</button>
          </div>
          <StepText text={s.text} src={s.src} man={s.man} onChange={(p) => setStep(i, p)} />
          {s.text && (/\d{5,9}|\[\[/.test(s.text)) && <div style={{ fontSize: 12.5, color: '#5b6b73', margin: '6px 2px 0', wordBreak: 'break-word' }}><b style={{ color: '#334155' }}>{'Links: '}</b>{previewText(stripAi(s.text), 'pv' + i, addr(s.model), d.fq)}</div>}
        </div>}
      </div>);
  };
  return (
    <div style={{ border: '1px solid var(--line)', borderRadius: 8, marginTop: 10, background: '#fff' }}>
      {undoBar && <div role="status" style={{ position: 'fixed', left: '50%', bottom: 18, transform: 'translateX(-50%)', background: '#141413', color: '#fff', padding: '10px 12px 10px 16px', borderRadius: 11, fontSize: 13, display: 'flex', alignItems: 'center', gap: 12, zIndex: 100000 }}><span>{undoBar.msg}</span><button type="button" onClick={undoNow} style={{ background: '#fff', color: '#141413', border: 0, borderRadius: 7, padding: '5px 11px', fontWeight: 600, cursor: 'pointer' }}>Undo</button></div>}
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} style={HEAD}><span>{d.name || 'New item'}</span>{dirty && <span className="muted" style={{ fontWeight: 400, fontSize: 13 }}>not saved</span>}{arrow(open)}</button>
      {open && (
        <div style={{ padding: '0 12px 12px' }}>
          <div style={BOX}><div style={H}>Name</div><div className="muted" style={{ fontSize: 13, marginBottom: 6 }}>You choose it (Circuit breaker, Contactor…). The model addresses are made from it{it.id ? ' and are now fixed' : ''}.</div>
            <input style={IN} value={d.name} onChange={(e) => up({ name: e.target.value })} /></div>

          <div style={BOX}><div style={H}>Models</div><div className="muted" style={{ fontSize: 13, marginBottom: 6 }}>Each model is one package: the model itself (assigned from Revit by its address), then the steps of that model. Tap a model to open it. Copy the address and paste it in Revit as the Project Number, then publish.{!it.id ? ' Save first to fix the addresses.' : ''}</div>
            {groups.map((g, gi) => {
              const n = g.model, isOpen = openM[n] === true, over = overM === n;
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
                    {n > 0 && <button type="button" className="ph-btn" onClick={(e) => { e.stopPropagation(); setAskDel(askDel === n ? null : n); }} aria-label="Delete this model card" title="Delete this model card" style={{ background: '#fde8e6', color: '#c62828' }}>{'\u{1F5D1}'}</button>}
                  </div>
                  {askDel === n && (
                    <div style={{ padding: '10px 12px', background: '#fff4f2', borderTop: '1px solid #f3cfca', borderBottom: '1px solid #f3cfca' }}>
                      <b style={{ fontSize: 13.5, color: '#a32117' }}>{'Delete Model ' + n + '?'}</b>
                      <div className="muted" style={{ fontSize: 12.5, margin: '3px 0 8px' }}>{'Its model card, ' + g.idxs.length + ' steps and ' + (d.media || []).filter((x) => (x.model || firstModel) === n).length + ' photos/videos/files leave this item. The Revit model itself is not touched. Undo for 9 seconds; nothing is saved until you press Save.'}</div>
                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                        <button type="button" className="ph-btn" style={{ background: '#c62828', color: '#fff' }} onClick={() => delModel(n, false)}>Delete model and its steps</button>
                        {g.idxs.length > 0 && groups.some((q) => q.model > 0 && q.model !== n) && <button type="button" className="ph-btn" onClick={() => delModel(n, true)}>{'Delete model, move steps to Model ' + (groups.find((q) => q.model > 0 && q.model !== n) || {}).model}</button>}
                        <button type="button" className="ph-btn" onClick={() => setAskDel(null)}>Cancel</button>
                      </div>
                    </div>)}
                  {isOpen && <div style={{ padding: '4px 12px 12px' }}>
                    {n > 0 && <div style={SUB}>
                      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.05em', textTransform: 'uppercase', color: '#6b6759', marginBottom: 4 }}>Model card</div>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', padding: 10, borderRadius: 10, background: '#f4f6f7', border: '1px solid #e3e8ea' }}>
                        <code style={{ flex: '1 1 240px', minWidth: 200, overflowWrap: 'anywhere' }}>{addr(n)}</code>
                        {it.id && <span className="muted" style={{ fontSize: 12 }}>{(views[addr(n)] || []).length} views, {(pics[addr(n)] || []).length} pictures</span>}
                        <button type="button" className="ph-btn" onClick={() => copy(addr(n))}>Copy</button>
                        {it.id && <button type="button" className="ph-btn" onClick={() => copy(tag('M' + n))}>{tag('M' + n)}</button>}
                        {it.id && <button type="button" className="ph-btn" onClick={() => onOpen(sel === addr(n) ? '' : addr(n))}>{sel === addr(n) ? 'Close' : 'Open'}</button>}
                        {it.id && <button type="button" className="ph-btn" onClick={() => openPick(n)}>{'Change model\u2026'}</button>}
                        {pkr && pkr.n === n && (
                          <div style={{ flex: '1 1 100%', border: '1.5px solid #2b7bff', borderRadius: 11, background: '#f1f6ff', padding: 10 }}>
                            <b style={{ fontSize: 13 }}>Pick the model for this package</b>
                            <div className="muted" style={{ fontSize: 12.5 }}>Every project model is here. Colours and parameters come with it.</div>
                            {projs.map((pj) => <div key={pj} role="button" tabIndex={0} onClick={() => setPkr((x) => ({ ...x, sel: pj, msg: '' }))} style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', padding: '7px 9px', border: '1px solid ' + (pkr.sel === pj ? '#2b7bff' : '#d8e3fb'), boxShadow: pkr.sel === pj ? '0 0 0 2px #cfe0ff' : 'none', borderRadius: 9, marginTop: 6, background: '#fff', cursor: 'pointer', fontSize: 13 }}><span style={{ flex: '1 1 160px', minWidth: 140, overflowWrap: 'break-word' }}>{pj}</span><span style={{ fontSize: 11.5, fontWeight: 600, padding: '2px 9px', borderRadius: 20, whiteSpace: 'nowrap', background: pst[pj] === 'ready' ? '#e3f3e6' : '#fde8e6', color: pst[pj] === 'ready' ? '#2e7d32' : '#c62828' }}>{pst[pj] || '\u2026'}</span></div>)}
                            <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                              <button type="button" className="ph-btn" disabled={!pkr.sel || pkr.busy} onClick={doAssign}>{pkr.busy ? 'Assigning\u2026' : 'OK, assign'}</button>
                              <button type="button" className="ph-btn" onClick={() => setPkr(null)}>Cancel</button>
                            </div>
                            {pkr.msg && <div style={{ marginTop: 6, fontSize: 12.5, fontWeight: 600, color: pkr.msg.startsWith('\u2713') ? '#2e7d32' : '#c62828' }}>{pkr.msg}</div>}
                          </div>)}
                        {it.id && <b style={{ flex: '1 1 100%', fontSize: 12, color: mst[addr(n)] && /ready/.test(mst[addr(n)]) ? '#2e7d32' : '#c62828' }}>{mst[addr(n)] || '…'}</b>}
                      </div>
                      {it.id && ((views[addr(n)] || []).length || (pics[addr(n)] || []).length) ? (
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', margin: '6px 0 0', fontSize: 12 }}>
                          {(views[addr(n)] || []).map((v) => <button key={v.id} type="button" className="ph-btn" style={{ fontSize: 12 }} onClick={() => copy(tag('M' + n + '.A' + (v.n || '')))} title={v.name}>{tag('M' + n + '.A' + (v.n || ''))}</button>)}
                          {(pics[addr(n)] || []).map((p2) => <button key={'p' + p2.id} type="button" className="ph-btn" style={{ fontSize: 12 }} onClick={() => copy(tag('M' + n + '.S' + p2.id))} title={p2.name}>{tag('M' + n + '.S' + p2.id)}</button>)}
                        </div>) : null}
                    </div>}
                    <div style={{ ...SUB, background: '#f8faff', borderColor: '#d8e3fb' }}>
                    <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.05em', textTransform: 'uppercase', color: '#6b6759' }}>{'Steps card \u2014 ' + (n ? 'Model ' + n : 'no model') + ' (' + g.idxs.length + ' steps, numbers continue across models)'}</div>
                    {g.idxs.map((i) => renderStep(i))}
                    <div style={{ marginTop: 8, border: '1.5px dashed #c9c3ae', borderRadius: 10, padding: 8, textAlign: 'center', fontSize: 12.5, color: '#8a8576' }}>Drop a step here to add it to {n ? 'Model ' + n : 'this group'}</div>
                    <div className="muted" style={{ fontSize: 12.5, marginTop: 6 }}>Write <span style={{ background: '#efe8ff', color: '#5a2fc2', borderRadius: 6, padding: '1px 6px' }}>(AI. a private note)</span> inside a step: Sina follows it but never says it out loud.</div>
                    <div className="muted" style={{ fontSize: 12.5, marginTop: 4 }}>Languages in one step: write <b>FA:</b> persian text <b>EN:</b> english text <b>ES:</b> texto. Sina reads only the language she speaks (capital letters and a colon).</div>
                    <button type="button" className="ph-btn" style={{ marginTop: 8 }} onClick={() => addStepTo(n)}>+ Add step to {n ? 'Model ' + n : 'this group'}</button>
                    {g.idxs.length > 0 && <button type="button" className="ph-btn" style={{ marginTop: 8, marginLeft: 8 }} onClick={() => { keep('All steps of ' + (n ? 'Model ' + n : 'this group') + ' deleted'); up({ steps: d.steps.filter((x) => (x.model || 0) !== n) }); }}>Delete all steps of this model</button>}
                    </div>
                    {n > 0 && (() => {
                      const a = (d.ai || {})[n] || { start: '', style: 'short', note: '' };
                      const steps = g.idxs;
                      return (
                        <div style={{ ...SUB, background: '#f6f1ff', borderColor: '#ddd0f7' }}>
                          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.05em', textTransform: 'uppercase', color: '#6b6759' }}>{'AI explanation \u2014 Model ' + n}</div>
                          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
                            <label style={{ flex: '1 1 160px', fontSize: 12.5 }}>Start explaining from
                              <select style={{ ...IN, marginTop: 3 }} value={a.start} onChange={(e) => setAi(n, { start: e.target.value })}>
                                <option value="">The first step</option>{steps.map((i) => <option key={i} value={String(i + 1)}>{'Step ' + (i + 1)}</option>)}
                              </select></label>
                            <label style={{ flex: '1 1 160px', fontSize: 12.5 }}>Style
                              <select style={{ ...IN, marginTop: 3 }} value={a.style} onChange={(e) => setAi(n, { style: e.target.value })}>
                                <option value="short">Short, one step at a time</option><option value="detailed">Detailed</option></select></label>
                          </div>
                          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginTop: 8, fontSize: 12.5 }}>
                            <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}><input type="checkbox" checked={a.orbit !== false} onChange={(e) => setAi(n, { orbit: e.target.checked })} /> Turn the model while explaining</label>
                            
                            <label style={{ display: 'flex', gap: 6, alignItems: 'center' }}>Speed <select style={{ ...IN, width: 'auto', padding: 4 }} value={a.speed || 3} onChange={(e) => setAi(n, { speed: +e.target.value })}>{[1, 2, 3, 4, 5, 6, 8, 10].map((v) => <option key={v} value={v}>{v}</option>)}</select></label>
                          </div>
                          <div style={{ fontSize: 12.5, marginTop: 8 }}>Extra instruction for the AI on this model</div>
                          <textarea style={{ ...IN, minHeight: 54, marginTop: 3 }} value={a.note} onChange={(e) => setAi(n, { note: e.target.value })} placeholder="Example: wait for the person to say done before the next step." />
                          <div className="muted" style={{ fontSize: 12.5, marginTop: 4 }}>Sina reads this when it explains Model {n}. It is never read aloud.</div>
                        </div>);
                    })()}
                    {n > 0 && (() => {
                      const mine = (d.media || []).filter((m) => (m.model || firstModel) === n);
                      const up2 = (k, accept, label) => <label className="ph-btn" style={{ cursor: 'pointer' }}>{label}<input type="file" accept={accept} style={{ display: 'none' }} onChange={(e) => { addMedia(k, e.target.files[0], n); e.target.value = ''; }} /></label>;
                      return (
                        <div style={{ ...SUB, background: '#fffaf3', borderColor: '#f0dcc0' }}>
                          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.05em', textTransform: 'uppercase', color: '#6b6759' }}>{'Photos \u00B7 Videos \u00B7 Files \u2014 Model ' + n + ' (' + mine.length + ')'}</div>
                          {mine.map((m) => (
                            <div key={m.id} style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', padding: '7px 9px', border: '1px solid #efe3cf', borderRadius: 9, marginTop: 6, background: '#fff', fontSize: 13 }}>
                              <span aria-hidden="true">{m.k === 'video' ? '\u{1F39E}' : m.k === 'file' ? '\u{1F4C4}' : '\u{1F5BC}'}</span><b style={{ minWidth: 30 }}>{m.id}</b>
                              <input style={{ ...IN, flex: '1 1 140px', minWidth: 140, width: 'auto' }} value={m.name} onChange={(e) => rename(m.id, e.target.value)} aria-label="Name" />
                              <button type="button" className="ph-btn" onClick={() => (m.k === 'file' ? window.open('/api/maint/file?p=' + encodeURIComponent(m.path) + '&raw=1', '_blank') : onPreview('', { media: m }))}>{'\u{1F441} Preview'}</button>
                              <button type="button" className="ph-btn" onClick={() => copy(tag(m.id))} title="Copy the icon, then paste it in a step text">{'\u{1F4CB} Copy icon ' + tag(m.id)}</button>
                              <button type="button" className="ph-btn" style={{ background: '#fde8e6', color: '#c62828' }} onClick={() => { keep('Deleted ' + m.id); up({ media: d.media.filter((x) => x.id !== m.id) }); }} aria-label="Delete">{'\u{1F5D1} Delete'}</button>
                            </div>))}
                          {it.id ? <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}><label className="ph-btn" style={{ cursor: 'pointer' }}>+ Add files (many at once)<input type="file" multiple accept="image/*,video/*,.pdf,.doc,.docx,.xls,.xlsx,.txt" style={{ display: 'none' }} onChange={(e) => { addMany(e.target.files, n); e.target.value = ''; }} /></label></div> : <div className="muted" style={{ fontSize: 12.5, marginTop: 6 }}>Save the item first, then upload.</div>}
                          <div className="muted" style={{ fontSize: 12.5, marginTop: 6 }}>Press Copy icon, then paste it in a step text. Sina shows the photo, plays the video or opens the file at that step.</div>
                          {(() => { const found = []; g.idxs.forEach((i) => { String(d.steps[i].text || '').replace(/\[\[\s*([PVF]\d+)\s*\]\]/gi, (_, t) => { found.push([i + 1, t.toUpperCase()]); }); if (d.steps[i].media) found.push([i + 1, d.steps[i].media]); }); return found.length ? <div style={{ fontSize: 12.5, marginTop: 6 }}><b>Icons used in the steps:</b> {found.map(([st, t], q) => { const ok = (d.media || []).some((m) => m.id === t); return <span key={q} style={{ display: 'inline-block', margin: '2px 4px 2px 0', padding: '1px 8px', borderRadius: 20, background: ok ? '#e3f3e6' : '#fde8e6', color: ok ? '#2e7d32' : '#c62828' }}>{'Step ' + st + ' \u2192 ' + t + (ok ? '' : ' (missing)')}</span>; })}</div> : null; })()}
                        </div>);
                    })()}
                    {n > 0 && it.id && (
                      <div style={{ marginTop: 10, padding: '10px 12px', border: '1.5px dashed #9fd2ae', borderRadius: 12, background: '#f1f9f3', display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                        <button type="button" className="ph-btn" style={{ fontWeight: 700 }} onClick={() => { const st = d.steps.map((x, k) => (g.idxs.includes(k) ? { ...x, text: tagEls(x.text || '') } : x)); const nd = { ...d, steps: st }; setD(nd); save(nd); }}>{'\uD83D\uDCBE Save Model ' + n}</button>
                        <button type="button" className="ph-btn" disabled={!g.idxs.length || dirty} onClick={() => testModel(n, g.idxs[0] + 1)}>{'\u25B6 Test Model ' + n}</button>
                        <span className="muted" style={{ fontSize: 12.5, flex: '1 1 200px' }}>{dirty ? 'Press Save Model first, then test. Save also turns element numbers into (EL number) blue links.' : !g.idxs.length ? 'Add a step first.' : 'Opens the player at this model and Sina starts explaining. Say or tap Next to go on.'}</span>
                      </div>)}
                    {n > 0 && (() => {
                      const g2 = ((d.msyn || {})[n] || {})[synTab] || [];
                      return (
                        <div style={{ ...SUB, background: '#f3faf5', borderColor: '#cfe6d6' }}>
                          <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.05em', textTransform: 'uppercase', color: '#6b6759' }}>{'Synonyms \u2014 Model ' + n}</div>
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center', margin: '6px 0' }}>
                            <button type="button" className="ph-btn" disabled={synBusy === n} onClick={() => fillSyn(n)}>{synBusy === n ? 'The AI is thinking\u2026' : '\u2728 Let the AI fill synonyms'}</button>
                            {[['en', 'English'], ['fa', '\u0641\u0627\u0631\u0633\u06CC'], ['es', 'Espa\u00F1ol']].map(([l, t]) => <button key={l} type="button" className="ph-btn" style={synTab === l ? { background: '#141413', color: '#fff' } : undefined} onClick={() => setSynTab(l)}>{t}</button>)}
                          </div>
                          {g2.length === 0 && <div className="muted" style={{ fontSize: 12.5 }}>Nothing here yet.</div>}
                          {g2.map((w, i) => (
                            <div key={i} style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap', marginTop: 5 }}>
                              <input style={{ ...IN, flex: '1 1 150px', width: 'auto', minWidth: 140 }} value={w.v} onChange={(e) => setSyn(n, synTab, i, { v: e.target.value })} dir="auto" />
                              <button type="button" className="ph-btn" style={w.ok ? { background: '#2e7d32', color: '#fff' } : undefined} onClick={() => setSyn(n, synTab, i, { ok: !w.ok })}>{w.ok ? '\u2714 Approved' : 'Approve'}</button>
                              <button type="button" className="ph-btn" onClick={() => setSyn(n, synTab, i, { v: '' })} aria-label="Remove">{'\u00D7'}</button>
                            </div>))}
                          <div className="muted" style={{ fontSize: 12.5, marginTop: 6 }}>Nothing is used until you press Approve and Save. You can edit any word.</div>
                        </div>);
                    })()}
                  </div>}
                </div>);
            })}
            <button type="button" className="ph-btn" onClick={addModelCard}>+ Add model</button></div>

          {(() => {
            const rows = d.fq || [], lastOf = (r) => (r.on && r.on.length ? r.views.filter((v) => r.on.includes(v)).slice(-1)[0] : null);
            const dels = d.fqdel || [];
            const setRows = (fq, saveNow, fqdel) => { const nd = { ...d, fq, ...(fqdel ? { fqdel } : {}) }; setD(nd); setDirty(true); if (saveNow) save(nd); };
            const update = () => {   // looks in all the step texts: new parts / views are added (ticks stay); parts no longer written are marked
              const tab = viewTable((d.steps || []).map((x) => ({ texts: [x.text], model: x.model })));
              const out = rows.map((r) => ({ ...r })); let added = 0;   // ONLY adds: nothing you changed (names, ticks, views) is touched; deleted rows stay deleted
              tab.forEach((t) => {
                const r = out.find((x) => x.el === t.el);
                if (!r) { if (dels.includes(t.el)) return; out.push({ m: t.model || 0, name: t.name, el: t.el, views: t.views.map(Number), on: t.last ? [Number(t.last)] : [], gone: false }); added++; }
                else { const nv = t.views.map(Number).filter((v) => !r.views.includes(v)); if (nv.length) { r.views = [...r.views, ...nv]; added++; } if (r.gone) r.gone = false; }
              });
              out.forEach((r) => { if (!r.manual && !tab.some((t) => t.el === r.el)) r.gone = true; });
              setRows(out, true); keep(added ? 'Fast question: ' + added + ' new' : 'Fast question: nothing new');
            };
            const tick = (i, v) => setRows(rows.map((r, k) => (k === i ? { ...r, on: r.on.includes(v) ? r.on.filter((x) => x !== v) : [...r.on, v] } : r)), false);
            const fast = (i, c) => setRows(rows.map((r, k) => (k === i ? { ...r, on: c ? r.views.slice(-1) : [] } : r)), false);
            const test = (r, v) => { const st = (d.steps || []).findIndex((x) => (x.model || 0) === (r.m || 0)); window.dispatchEvent(new CustomEvent('ss-maint-view', { detail: { id: it.id, step: Math.max(1, st + 1), view: v } })); };
            const addView = (i) => { const n = parseInt(window.prompt('Add which view number?'), 10); if (n >= 1 && n <= 9999 && !rows[i].views.includes(n)) setRows(rows.map((r, k) => (k === i ? { ...r, views: [...r.views, n].sort((a, b) => a - b) } : r)), false); };
            const vlist = fqForm ? (views[addr(fqForm.m)] || []).map((v) => v.n).filter(Boolean) : [];
            const addRow = () => { const f = fqForm; const el = String(f.el || '').replace(/\D/g, ''); if (!f.name.trim() || !el) { window.alert('Name and element number are needed'); return; } if (rows.some((r) => r.el === el)) { window.alert('This element is already in the table'); return; } const vs = [...f.views].sort((a, b) => a - b); setRows([...rows, { m: parseInt(f.m, 10) || 0, name: f.name.trim(), el, syn: f.syn, views: vs, on: f.fast && vs.length ? [vs[vs.length - 1]] : [], gone: false, manual: true }], false, dels.filter((x) => x !== el)); setFqForm(null); };
            const CELL = { padding: '6px 3px', borderTop: '1px solid #e5e2d8', verticalAlign: 'middle' };
            return <div style={{ ...BOX, border: '2px solid #1a6fd4' }}><div style={H}>Fast question</div><div className="muted" style={{ fontSize: 13, marginBottom: 6 }}>When Sina is asked about a part she looks here (part name or any synonym, any language): the LAST ticked view opens; no tick = plain zoom. Save = saves your changes. Update = adds NEW parts/views from the steps, nothing you changed is touched. Tap a view number to test it.</div>
              {rows.length === 0 ? <div className="muted" style={{ fontSize: 13 }}>Empty. Press Update.</div> : <div style={{ overflowX: 'auto' }}><table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}><thead><tr style={{ textAlign: 'left', color: '#6b6759', fontSize: 11 }}><th>#</th><th>M</th><th>Part</th><th>Synonyms</th><th>Element</th><th>Views</th><th>Fast</th><th /></tr></thead><tbody>
                {rows.map((r, i) => <tr key={r.el}><td style={CELL}>{i + 1}</td><td style={CELL}>{r.m || '-'}</td><td style={CELL}><input style={{ ...IN, padding: 4, width: 90 }} value={r.name} onChange={(e) => setRows(rows.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)))} />{r.manual && <div className="muted" style={{ fontSize: 11 }}>added by hand</div>}{r.gone && <div style={{ color: '#b26a00', fontSize: 11 }}>not in text any more</div>}</td><td style={CELL}><input style={{ ...IN, padding: 4, width: 120 }} placeholder="bracket, soporte, \u067e\u0627\u06cc\u0647" value={r.syn || ''} onChange={(e) => setRows(rows.map((x, k) => (k === i ? { ...x, syn: e.target.value } : x)))} /></td><td style={CELL}>{r.el}</td>
                  <td style={{ ...CELL, whiteSpace: 'nowrap' }}>{r.views.length ? r.views.map((v) => <label key={v} style={{ display: 'inline-flex', alignItems: 'center', gap: 3, marginRight: 8 }}><input type="checkbox" checked={r.on.includes(v)} onChange={() => tick(i, v)} /><a href="#" onClick={(e) => { e.preventDefault(); test(r, v); }} style={{ color: '#1a6fd4', textDecoration: 'underline', fontWeight: 700 }}>{v}</a></label>) : <span className="muted">no view</span>} <span title="Add a view" onClick={() => addView(i)} style={{ color: '#1a6fd4', fontWeight: 700, border: '1px solid #1a6fd4', borderRadius: 12, padding: '0 7px', cursor: 'pointer' }}>+</span></td>
                  <td style={CELL}><input type="checkbox" checked={r.on.length > 0} onChange={(e) => fast(i, e.target.checked)} /></td>
                  <td style={CELL}><button type="button" title="Delete row" aria-label="Delete row" onClick={() => { if (window.confirm('Delete row ' + (i + 1) + ' (' + (r.name || r.el) + ')?')) { keep('Row deleted'); setRows(rows.filter((_, k) => k !== i), false, [...dels, r.el]); } }} style={{ border: 0, background: 'none', color: '#c62828', fontSize: 17, cursor: 'pointer' }}>{'\uD83D\uDDD1'}</button></td></tr>)}
              </tbody></table></div>}
              {!fqForm && <button type="button" className="ph-btn" style={{ width: '100%', marginTop: 8, borderStyle: 'dashed', color: '#1a6fd4', borderColor: '#1a6fd4' }} onClick={() => setFqForm({ name: '', el: '', m: 1, syn: '', views: [], fast: true })}>+ Add</button>}
              {fqForm && <div style={{ border: '2px solid #1a6fd4', borderRadius: 10, padding: 10, marginTop: 8, background: '#f5f9ff' }}><b>New part</b>
                <div className="muted" style={{ fontSize: 11, marginTop: 6 }}>Part name</div><input style={IN} value={fqForm.name} onChange={(e) => setFqForm({ ...fqForm, name: e.target.value })} />
                <div className="muted" style={{ fontSize: 11, marginTop: 6 }}>Element number</div><input style={IN} inputMode="numeric" value={fqForm.el} onChange={(e) => setFqForm({ ...fqForm, el: e.target.value })} />
                <div className="muted" style={{ fontSize: 11, marginTop: 6 }}>Model</div><input style={IN} inputMode="numeric" value={fqForm.m} onChange={(e) => setFqForm({ ...fqForm, m: e.target.value })} onBlur={() => loadViews(parseInt(fqForm.m, 10))} />
                <div className="muted" style={{ fontSize: 11, marginTop: 6 }}>Synonyms (comma)</div><input style={IN} value={fqForm.syn} onChange={(e) => setFqForm({ ...fqForm, syn: e.target.value })} />
                <label style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 8, fontSize: 13 }}><input type="checkbox" checked={fqForm.fast} onChange={(e) => setFqForm({ ...fqForm, fast: e.target.checked })} /> Use for fast question (last view opens)</label>
                <div className="muted" style={{ fontSize: 11, marginTop: 6 }}>Views (tap to choose)</div><div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>{(vlist.length ? vlist : Array.from({ length: 30 }, (_, k) => k + 1)).map((v) => { const on = fqForm.views.includes(v); return <span key={v} onClick={() => setFqForm({ ...fqForm, views: on ? fqForm.views.filter((x) => x !== v) : [...fqForm.views, v] })} style={{ padding: '5px 10px', borderRadius: 16, border: '1px solid #1a6fd4', background: on ? '#1a6fd4' : '#fff', color: on ? '#fff' : '#1a6fd4', cursor: 'pointer', fontSize: 13 }}>{v}</span>; })}</div>
                <div style={{ display: 'flex', gap: 8, marginTop: 10 }}><button type="button" className="ph-btn" style={{ flex: 1 }} onClick={() => setFqForm(null)}>Cancel</button><button type="button" className="ph-btn" style={{ flex: 1, background: '#1a6fd4', color: '#fff', borderColor: '#1a6fd4', fontWeight: 700 }} onClick={addRow}>Add</button></div></div>}
              <div style={{ display: 'flex', gap: 8, marginTop: 10 }}><button type="button" className="ph-btn" disabled={!dirty} style={{ flex: 1, fontWeight: 700, background: dirty ? '#2e7d32' : '#e5e2d8', color: dirty ? '#fff' : '#889', borderColor: dirty ? '#2e7d32' : '#e5e2d8' }} onClick={() => save(d)}>{dirty ? 'Save *' : 'Save'}</button><button type="button" className="ph-btn" style={{ flex: 1, background: '#1a6fd4', color: '#fff', borderColor: '#1a6fd4', fontWeight: 700 }} onClick={update}>Update</button></div>{dels.length > 0 && <button type="button" className="ph-btn" style={{ width: '100%', marginTop: 6, fontSize: 12 }} onClick={() => { setRows(rows, true, []); keep('Deleted rows can come back'); }}>{'Bring back deleted rows (' + dels.length + ') on next Update'}</button>}</div>;
          })()}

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
function goView(job, n, el, btn) {   // Admin link: the saved view (camera place) first; no view -> the element
  fetch('/api/camviews?job=' + encodeURIComponent(job), { cache: 'no-store' }).then((r) => r.json()).then((j) => { const v = ((j && j.views) || []).find((x) => String(x.n) === String(n)); if (v && window.__ssGoCam) window.__ssGoCam({ cam: v.cam, view: v.view || '' }); else if (el) goPart(el, btn); }).catch(() => { if (el) goPart(el, btn); });
}
function previewText(t0, key, job, fq) {
  const t = normPairs(t0);
  const out = []; let last = 0, m, k = 0;
  const re = /\[\[\s*([^\]]+?)\s*\]\]|\(EL\s*(\d{1,9})\)|\(AN\s*(\d+)\)/gi;
  while ((m = re.exec(t))) {
    if (m.index > last) out.push(<span key={key + 'a' + k++}>{linkNums(t.slice(last, m.index), key + 'x' + k)}</span>);
    if (m[2]) out.push(<button key={key + 'e' + k++} type="button" title={'Go to element ' + m[2] + ' (its saved view first, if it has one)'} onClick={(e) => { e.stopPropagation(); const el = m[2], row = (fq || []).find((r) => String(r.el) === String(el)); const vw = row ? (row.views || []).filter((x) => (row.on || []).includes(x)).slice(-1)[0] : (new RegExp('\\(AN\\s*(\\d+)\\)\\s*\\(EL\\s*' + el + '\\)', 'i').exec(t) || [])[1]; if (vw && job) goView(job, vw, el, e.currentTarget); else goPart(el, e.currentTarget); }} style={{ display: 'inline', border: 0, background: 'none', padding: 0, margin: '0 2px', font: 'inherit', color: '#1a6fd4', textDecoration: 'underline', cursor: 'pointer', fontWeight: 600 }}>{'EL ' + m[2]}</button>);
    else if (m[3]) out.push(<button key={key + 'n' + k++} type="button" title="Go to this saved view" onClick={(e) => { e.stopPropagation(); if (job) goView(job, m[3], '', e.currentTarget); }} style={{ background: '#e3f0fd', color: '#1565c0', borderRadius: 6, padding: '0 6px', margin: '0 2px', fontSize: 12, border: 0, cursor: 'pointer' }}>{'\u{1F4F7} view ' + m[3]}</button>);
    else out.push(<span key={key + 'c' + k++} style={{ background: '#e3f0fd', color: '#1565c0', borderRadius: 6, padding: '0 6px', margin: '0 2px', fontSize: 12 }}>{'\u{1F4F7} ' + m[1]}</span>);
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
