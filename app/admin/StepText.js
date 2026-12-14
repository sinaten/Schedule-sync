'use client';
import { useEffect, useRef, useState } from 'react';
import { LANGS } from '../../lib/steplang';
import { aiNotes, stripAi } from '../../lib/aitext';

// The text of one Maintenance step as separate boxes, one for each language, and the AI notes. It is stored as ONE text ("common FA: ... EN: ... ES: ... (AI. note)"),
// so the player and Sina keep working as before. The person writes in the SOURCE language; a few seconds later the other languages follow it (AI translation),
// except the ones edited by hand (marked "manual").
const NAME = { fa: 'FA · فارسی', en: 'EN · English', es: 'ES · Español', zh: 'ZH · 中文', ar: 'AR · العربية', fr: 'FR · Français', de: 'DE · Deutsch', tr: 'TR · Türkçe', hi: 'HI · हिन्दी', pt: 'PT · Português', ru: 'RU · Русский' };
const COL = { fa: '#dbeafe', en: '#dcfce7', es: '#fef3c7' };
const BASE = ['fa', 'en', 'es'];
const RE = /(^|\s)(FA|EN|ES|ZH|AR|FR|DE|TR|HI|PT|RU)\s*[:：]\s*/g;

function parse(text) {
  const notes = aiNotes(text || ''), plain = stripAi(text || '');
  const langs = {}; LANGS.forEach((k) => { langs[k] = ''; });
  let common = '', cur = '', last = 0, m, any = false; RE.lastIndex = 0;
  const put = (s) => { if (cur) langs[cur] += s; else common += s; };
  while ((m = RE.exec(plain))) { put(plain.slice(last, m.index)); cur = m[2].toLowerCase(); last = RE.lastIndex; any = true; }
  put(plain.slice(last));
  LANGS.forEach((k) => { langs[k] = langs[k].trim(); });
  common = common.trim();
  if (!any) { langs.fa = common; common = ''; }   // an old step without language marks: its text is shown in the Persian box
  return { notes, common, langs };
}
const safe = (t) => { let d = 0, bad = false; for (const c of String(t)) { if (c === '(') d++; else if (c === ')') { d--; if (d < 0) bad = true; } } return bad || d !== 0 ? String(t).replace(/\(/g, '（').replace(/\)/g, '）') : String(t); };
function build(st) {
  const parts = []; if (st.common && st.common.trim()) parts.push(st.common.trim());
  LANGS.forEach((k) => { if (st.langs[k] && st.langs[k].trim()) parts.push(k.toUpperCase() + ': ' + st.langs[k].trim()); });
  let out = parts.join(' ');
  st.notes.forEach((n) => { if (n && n.trim()) out += (out ? ' ' : '') + '(AI. ' + safe(n.trim()) + ')'; });
  return out;
}
export function stepChips(text) { const p = parse(text); return { langs: LANGS.filter((k) => p.langs[k]), ai: p.notes.length > 0, preview: p.langs.en || p.langs.fa || p.langs.es || p.common || (LANGS.map((k) => p.langs[k]).find(Boolean) || '') }; }

const BOX = { border: '2px solid #cbd5e1', borderRadius: 8, margin: '8px 0', overflow: 'hidden', background: '#fff' };
const TA = { width: '100%', boxSizing: 'border-box', minHeight: 110, fontSize: 16, lineHeight: 1.6, padding: 10, border: 0, resize: 'vertical', fontFamily: 'inherit', display: 'block' };

export default function StepText({ text, src, man, onChange }) {
  const [st, setSt] = useState(() => parse(text));
  const [extra, setExtra] = useState(() => { const p = parse(text); return LANGS.filter((k) => !BASE.includes(k) && p.langs[k]); });
  const [stat, setStat] = useState({});
  const stRef = useRef(st), lastText = useRef(text), seq = useRef(0), timer = useRef(null);
  const P = useRef({}); P.current = { src: src || 'fa', man: man || [], extra, onChange };
  useEffect(() => {
    if (text !== lastText.current) { lastText.current = text; const n = parse(text); stRef.current = n; setSt(n); setExtra((e) => [...new Set([...e, ...LANGS.filter((k) => !BASE.includes(k) && n.langs[k])])]); }
  }, [text]);
  useEffect(() => () => clearTimeout(timer.current), []);
  const emit = (next, patch) => { stRef.current = next; setSt(next); const t = build(next); lastText.current = t; P.current.onChange({ text: t, ...(patch || {}) }); };
  const run = async (force) => {
    const { src: s, man: mn, extra: ex } = P.current; const body = stRef.current.langs[s];
    if (!body || !body.trim()) return;
    const targets = [...BASE, ...ex].filter((k) => k !== s && (force || !mn.includes(k)));
    if (!targets.length) return;
    const my = ++seq.current; const mark = (v) => setStat((o) => { const n = { ...o }; targets.forEach((k) => { n[k] = v; }); return n; });
    mark('busy');
    const r = await fetch('/api/admin/maint-translate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ from: s, to: targets, text: body }) }).then((x) => x.json()).catch(() => ({ error: 'No connection' }));
    if (my !== seq.current) return;
    if (!r || !r.ok) { mark('err:' + ((r && r.error) || 'failed')); return; }
    const langs = { ...stRef.current.langs }; targets.forEach((k) => { if (r.tr && r.tr[k]) langs[k] = r.tr[k]; });
    emit({ ...stRef.current, langs }, force ? { man: mn.filter((k) => !targets.includes(k)) } : {});
    mark('ok');
  };
  const edit = (k, v) => {
    const { src: s, man: mn } = P.current;
    emit({ ...stRef.current, langs: { ...stRef.current.langs, [k]: v } }, k !== s && !mn.includes(k) ? { man: [...mn, k] } : {});
    if (k === s) { clearTimeout(timer.current); setStat((o) => { const n = {}; Object.keys(o).forEach((q) => { n[q] = o[q]; }); [...BASE, ...P.current.extra].forEach((q) => { if (q !== s && !P.current.man.includes(q)) n[q] = 'wait'; }); return n; }); timer.current = setTimeout(() => run(false), 1800); }
  };
  const s = src || 'fa', mn = man || [];
  const shown = [...BASE, ...extra];
  const label = (k) => (k === s ? '✔ source' : mn.includes(k) ? '✎ manual, not changed by the source' : stat[k] === 'busy' ? '… translating' : stat[k] === 'wait' ? '… waiting for the source' : stat[k] === 'ok' ? '✔ translated' : stat[k] && stat[k].startsWith('err:') ? 'translation failed: ' + stat[k].slice(4) : '');
  const free = LANGS.filter((k) => !shown.includes(k));
  const note = { fontSize: 12, color: '#475569', fontWeight: 400 };
  return (
    <div style={{ marginTop: 6 }}>
      {st.common ? <div style={BOX}><div style={{ padding: '6px 10px', fontWeight: 700, fontSize: 13, background: '#e2e8f0' }}>Text for every language</div><textarea style={{ ...TA, minHeight: 60 }} value={st.common} onChange={(e) => emit({ ...stRef.current, common: e.target.value })} /></div> : null}
      {shown.map((k) => (
        <div key={k} style={{ ...BOX, borderColor: k === s ? '#2563eb' : '#cbd5e1' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 10px', fontWeight: 700, fontSize: 13, background: COL[k] || '#f3e8ff', flexWrap: 'wrap' }}>
            <span>{NAME[k]}</span><span style={note}>{label(k)}</span>
            <span style={{ marginLeft: 'auto', display: 'flex', gap: 10, alignItems: 'center' }}>
              <label style={{ ...note, fontWeight: 600, display: 'flex', gap: 4, alignItems: 'center', cursor: 'pointer' }}><input type="radio" checked={k === s} onChange={() => P.current.onChange({ text: lastText.current, src: k })} /> source</label>
              {k !== s && <label style={{ ...note, fontWeight: 600, display: 'flex', gap: 4, alignItems: 'center', cursor: 'pointer' }}><input type="checkbox" checked={mn.includes(k)} onChange={(e) => P.current.onChange({ text: lastText.current, man: e.target.checked ? [...mn, k] : mn.filter((q) => q !== k) })} /> {'✎ manual'}</label>}
              {!BASE.includes(k) && <button type="button" onClick={() => { if (st.langs[k] && !confirm('Remove the ' + NAME[k] + ' text?')) return; setExtra((e) => e.filter((q) => q !== k)); emit({ ...stRef.current, langs: { ...stRef.current.langs, [k]: '' } }, { man: mn.filter((q) => q !== k), ...(s === k ? { src: '' } : {}) }); }} style={{ padding: '2px 8px' }}>{'×'}</button>}
            </span>
          </div>
          <textarea dir={k === 'fa' || k === 'ar' ? 'rtl' : 'ltr'} style={TA} value={st.langs[k]} onChange={(e) => edit(k, e.target.value)} />
        </div>))}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', margin: '4px 0' }}>
        {free.length > 0 && <select value="" onChange={(e) => { const k = e.target.value; if (k) setExtra((x) => [...x, k]); }} style={{ fontSize: 13, padding: 7 }}><option value="">{'＋ Other languages ▾'}</option>{free.map((k) => <option key={k} value={k}>{NAME[k]}</option>)}</select>}
        <button type="button" className="ph-btn" onClick={() => { if (mn.length && !confirm('This also replaces the texts you edited by hand. Continue?')) return; run(true); }}>{'↻ Translate again from the source'}</button>
        <span style={note}>(EL ...) and [[...]] stay as they are.</span>
      </div>
      {st.notes.map((n, q) => (
        <div key={q} style={{ background: '#efe8ff', color: '#5a2fc2', borderLeft: '5px solid #7c3aed', borderRadius: 6, padding: '10px 12px', margin: '8px 0 0' }}>
          <b style={{ display: 'block', fontSize: 12, letterSpacing: '.05em', marginBottom: 3 }}>{'AI ONLY — not read aloud'}</b>
          <textarea style={{ ...TA, minHeight: 70, fontSize: 15, background: 'transparent', color: 'inherit', padding: 0 }} value={n} onChange={(e) => emit({ ...stRef.current, notes: stRef.current.notes.map((x, j) => (j === q ? e.target.value : x)) })} />
        </div>))}
      {!st.notes.length && <button type="button" className="ph-btn" style={{ marginTop: 6 }} onClick={() => emit({ ...stRef.current, notes: [' '] })}>{'+ AI note (private)'}</button>}
    </div>);
}
