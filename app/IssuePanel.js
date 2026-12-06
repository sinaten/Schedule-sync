'use client';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { upload as blobUpload } from '@vercel/blob/client';
import { TOKEN, camToEdit, camFromEdit } from '../lib/camviews';
import CamIcon from './CamIcon';
import { linkNums, useModelIds } from './ElemLinks';
import { StatusChip, PriorityTag } from './IssueList';

const OR = '#e8710a';
const when = (t) => { const d = new Date(t); return d.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' }) + ' · ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); };
const url = (p) => '/api/issue/file?p=' + encodeURIComponent(p);
// Shrinks a phone photo so it fits the upload limit.
async function shrink(file) {
  if (!file.type.startsWith('image/') || file.size < 900 * 1024) return file;
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.8));
    return b ? new File([b], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' }) : file;
  } catch (e) { return file; }
}

const titleSt = { position: 'sticky', top: 0, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderBottom: '1px solid #efece3', fontWeight: 700, fontSize: 14.5 };
// How high the phone's bottom bar (QR, home, refresh) stands: a docked space opens above its top line, never under it.
function useBarTop() {
  const [b, setB] = useState(0);
  useEffect(() => {
    const m = () => {
      const el = document.querySelector('.ms-bot');
      if (!el) { setB(0); return; }
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      // only a bar lying along the bottom edge counts (on a laptop it is a small column on the left)
      if (cs.display === 'none' || cs.position !== 'fixed' || r.width < window.innerWidth * 0.8 || r.top < window.innerHeight * 0.5) { setB(0); return; }
      setB(Math.max(0, Math.round(window.innerHeight - r.top)));
    };
    m();
    window.addEventListener('resize', m);
    return () => window.removeEventListener('resize', m);
  }, []);
  return b;
}
// Bottom sheet (defined outside the panel so typing in it never loses focus).
function Sheet({ children, name, foot, close, dock }) {
  const barTop = useBarTop();
  // dock: a space under the page (no dimmed backdrop), so the model above stays visible
  if (dock) return (
    <div style={{ position: 'fixed', left: 0, right: 0, bottom: barTop, zIndex: 2000, height: barTop ? 'min(46vh, calc(100vh - ' + barTop + 'px - 90px))' : '42vh', background: '#fff', borderTop: '2px solid #e8710a', borderRadius: '18px 18px 0 0', boxShadow: '0 -4px 14px rgba(0,0,0,.12)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      <div style={titleSt}><span>{name}</span><button type="button" onClick={close} aria-label="Close" style={{ border: 0, background: '#f1ede4', width: 30, height: 30, borderRadius: 15, fontSize: 16, cursor: 'pointer' }}>{'✕'}</button></div>
      <div style={{ flex: 1, overflowY: 'auto', padding: 14 }}>{children}</div>
      {foot}
    </div>
  );
  // Files and Gallery: a compact framed card in the middle of the screen. It is only as tall as its content (never past the top of the bottom bar) and ends in a clear border.
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 2000, background: 'rgba(20,20,19,.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box', padding: '16px 14px ' + (barTop + 16) + 'px' }} onClick={close}>
      <div onClick={(e) => e.stopPropagation()} style={{ width: '100%', maxWidth: 480, maxHeight: '100%', minHeight: 0, background: '#fff', border: '1px solid #e7e3d8', borderRadius: 18, boxShadow: '0 10px 34px rgba(0,0,0,.25)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <div style={{ ...titleSt, position: 'static' }}><span>{name}</span><button type="button" onClick={close} aria-label="Close" style={{ border: 0, background: '#f1ede4', width: 30, height: 30, borderRadius: 15, fontSize: 16, cursor: 'pointer' }}>{'\u2715'}</button></div>
        <div style={{ flex: '0 1 auto', minHeight: 0, overflowY: 'auto', padding: 14 }}>{children}</div>
        {foot}
      </div>
    </div>
  );
}

// Issue card of one part: description, comments chat, files and photos.
export default function IssuePanel({ job, element, onMsg, initialSheet = '', autoCam = false, scope = 'issue', onClose, seen = -1, portalCam = false }) {
  const [d, setD] = useState(null);
  const [text, setText] = useState('');
  const [editing, setEditing] = useState(false);
  const [cvs, setCvs] = useState({ views: [], editor: false });
  const [pickV, setPickV] = useState(false);
  const taRef = useRef(null), caret = useRef(null);
  const [sheet, setSheet] = useState(initialSheet);
  const [chat, setChat] = useState('');
  const [busy, setBusy] = useState(false);
  const [cam, setCam] = useState(false);
  const [view, setView] = useState(null);
  const [menu, setMenu] = useState(false);
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState('');
  const mediaRef = useRef(null), anyRef = useRef(null);
  const photoRef = useRef(null), fileRef = useRef(null), chatPhotoRef = useRef(null), endRef = useRef(null), loaded = useRef('');
  const q = '?job=' + encodeURIComponent(job) + '&element=' + encodeURIComponent(element) + (scope === 'ap' ? '&scope=ap' : '');

  useEffect(() => {
    const f = () => fetch('/api/camviews?job=' + encodeURIComponent(job), { cache: 'no-store' }).then((r) => r.json()).then((j) => { if (j.views) setCvs(j); }).catch(() => {});
    f();
    window.addEventListener('ss-camviews-changed', f);
    return () => window.removeEventListener('ss-camviews-changed', f);
  }, [job]);
  // the words of the issue with every [[view:ID]] drawn as its icon, the same size as the letters
  useModelIds();
  const rich = (t) => {
    const out = []; let last = 0, m, k = 0;
    const re = new RegExp(TOKEN.source, 'gi');
    while ((m = re.exec(t))) {
      if (m.index > last) out.push(<span key={k++}>{linkNums(t.slice(last, m.index), 'a' + k)}</span>);
      const v = cvs.views.find((x) => x.id === m[1]);
      out.push(v
        ? <button key={k++} type="button" title={v.name} aria-label={'View: ' + v.name} onClick={(e) => { e.stopPropagation(); window.dispatchEvent(new CustomEvent('ss-goto-view', { detail: { id: v.id } })); try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (x) {} }} style={{ display: 'inline', border: 0, background: 'none', padding: 0, margin: 0, font: 'inherit', fontSize: '1em', lineHeight: 'inherit', cursor: 'pointer', verticalAlign: 'baseline' }}><CamIcon n={v.n} /></button>
        : <span key={k++} title="This view was deleted" style={{ opacity: 0.4 }}>{'\u{1F6AB}'}</span>);
      last = m.index + m[0].length;
    }
    if (last < t.length) out.push(<span key={k++}>{linkNums(t.slice(last), 'z' + k)}</span>);
    return out;
  };
  const addView = (v) => {
    const ta = taRef.current;
    const disp = camToEdit(text, cvs.views);
    const at = ta && typeof ta.selectionStart === 'number' ? ta.selectionStart : (caret.current != null ? caret.current : disp.length);
    // C + number; a space is added when a letter or digit touches it, so it still reads as a camera
    const tok = (/\w$/.test(disp.slice(0, at)) ? ' ' : '') + 'C' + v.n + (/^\w/.test(disp.slice(at)) ? ' ' : '');
    setText(camFromEdit(disp.slice(0, at) + tok + disp.slice(at), cvs.views));
    caret.current = at + tok.length;
    setPickV(false); setEditing(true);
    setTimeout(() => { const e = taRef.current; if (e) { e.focus(); try { e.setSelectionRange(caret.current, caret.current); } catch (x) {} } }, 30);
  };

  const load = async () => {
    try {
      const r = await fetch('/api/issue' + q, { cache: 'no-store' });
      if (!r.ok) return;
      const j = await r.json();
      setD(j);
      if (loaded.current !== element) { loaded.current = element; setText((j.issue && j.issue.description) || ''); }
    } catch (e) {}
  };
  useEffect(() => { loaded.current = ''; setD(null); setSheet(initialSheet); load(); }, [job, element]);
  useEffect(() => { if (sheet !== 'comments') return; const t = setInterval(load, 6000); return () => clearInterval(t); }, [sheet, job, element]);
  useEffect(() => { if (sheet === 'comments' && endRef.current) endRef.current.scrollIntoView({ block: 'end' }); }, [sheet, d, sending, err]);

  // Add photo = the same camera flow as the QR button: scan the section QR, then take photos into your folder; they also land in this issue.
  const openCam = async () => {
    if (!(d && d.issue)) { try { await fetch('/api/issue', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ job, element, description: text }) }); } catch (e) {} }
    try { sessionStorage.setItem('issuectx', JSON.stringify({ job, element, scope })); } catch (e) {}
    setCam(true);
  };
  const camStarted = useRef(false);
  useEffect(() => { if (autoCam && d && d.issue && !camStarted.current) { camStarted.current = true; openCam(); } }, [d]); // opened from the list: start the camera flow once the issue is loaded
  useEffect(() => {
    if (!cam) return;
    const f = (e) => { if (e.origin === location.origin && e.data === 'issue-close') { try { sessionStorage.removeItem('issuectx'); } catch (x) {} setCam(false); load(); onClose && onClose(); } };
    window.addEventListener('message', f);
    return () => window.removeEventListener('message', f);
  }, [cam, job, element]);

  // Gallery open: Ctrl+V (or paste on the phone) puts a copied picture, such as a QR code, straight into the gallery
  useEffect(() => {
    if (sheet !== 'photos' || locked) return;
    const f = (e) => {
      const its = Array.from((e.clipboardData && e.clipboardData.items) || []).filter((i) => i.kind === 'file' && /^image\//.test(i.type));
      if (!its.length) return;
      e.preventDefault();
      its.forEach((i) => { const file = i.getAsFile(); if (file) upload(new File([file], 'pasted-' + Date.now() + '.' + (file.type.split('/')[1] || 'png'), { type: file.type }), 'photo'); });
    };
    window.addEventListener('paste', f);
    return () => window.removeEventListener('paste', f);
  });

  // Go to 3D: the model's camera flies to this part
  const goTo3D = () => {
    try { const b = document.querySelector('.v3-box'); if (b) b.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
    const r = window.__ssGoElement ? window.__ssGoElement(element) : { ok: false, msg: 'The model is not ready yet.' };
    if (!r.ok) onMsg && onMsg(r.msg);
  };

  // while the comments space is open, leave room for it under the page
  useEffect(() => {
    if (sheet !== 'comments') return;
    const b = document.body, old = b.style.paddingBottom;
    b.style.paddingBottom = '42vh';
    window.dispatchEvent(new Event('resize'));
    return () => { b.style.paddingBottom = old; window.dispatchEvent(new Event('resize')); };
  }, [sheet]);

  const me = d ? d.me : '';
  const items = d ? d.items : [];
  const comments = items.filter((i) => i.kind === 'comment' || (i.kind === 'photo' && i.body === 'chat') || i.kind === 'chat');
  const files = items.filter((i) => i.kind === 'file');
  const photos = items.filter((i) => i.kind === 'photo' || i.kind === 'video');
  const author = d && d.issue ? d.issue.author : '';
  const locked = scope === 'ap' ? !(d && d.can) : !!author && author !== me && !(d && d.can); // the author, editors and managers may edit

  const saveText = async () => {
    if (locked || !d || text === ((d.issue && d.issue.description) || '')) return;
    const r = await fetch('/api/issue', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ job, element, description: text }) });
    if (!r.ok) { const j = await r.json().catch(() => ({})); onMsg && onMsg(j.error || 'Could not save the issue.'); return; }
    loaded.current = element; load();
  };
  // the first save creates the issue record so the author is the person who raised it
  const saveText0 = async () => { await fetch('/api/issue', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ job, element, description: text }) }); };
  const upload = async (file, kind, asChat) => {
    if (!file) return;
    setBusy(true);
    try {
      if (!(d && d.issue)) await saveText0();
      const f = kind === 'photo' ? await shrink(file) : file;
      const fd = new FormData(); fd.append('file', f); fd.append('job', job); fd.append('element', element); fd.append('kind', kind); if (scope === 'ap') fd.append('scope', 'ap'); if (asChat) fd.append('chat', '1');
      const r = await fetch('/api/issue/upload', { method: 'POST', body: fd });
      if (!r.ok) { const j = await r.json().catch(() => ({})); onMsg && onMsg(j.error || 'Upload failed.'); }
      await load();
    } catch (e) { onMsg && onMsg('No connection to the website.'); }
    setBusy(false);
  };
  const send = async () => {
    const body = chat.trim(); if (!body) return;
    setChat('');
    if (!(d && d.issue)) await saveText0();
    const r = await fetch('/api/issue', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ job, element, action: 'comment', body }) });
    if (!r.ok) { setChat(body); onMsg && onMsg('Could not send.'); }
    load();
  };
  // + in the chat: a photo, video or file goes straight to storage and appears only in the chat
  const attach = async (file) => {
    if (!file) return;
    setSending(true); setMenu(false); setErr('');
    try {
      if (!(d && d.issue)) await saveText0();
      const safe = String(file.name || 'file').replace(/[^\w.-]+/g, '_').slice(-80);
      const res = await blobUpload('issues/' + job + '/' + element + '/chat-' + Date.now() + '-' + safe, file, { access: 'private', handleUploadUrl: '/api/issue/token', clientPayload: JSON.stringify({ job, element }), contentType: file.type || undefined, multipart: file.size > 20 * 1024 * 1024 });
      const r = await fetch('/api/issue', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ job, element, action: 'attach', pathname: res.pathname, name: file.name, contentType: file.type }) });
      if (!r.ok) { const j = await r.json().catch(() => ({})); setErr('Not saved: ' + (j.error || 'server error ' + r.status)); }
      await load();
    } catch (e) { setErr('Not sent: ' + (e && e.message ? e.message : 'error')); }
    setSending(false);
  };
  const setStatus = async (status) => {
    setD((x) => (x && x.issue ? { ...x, issue: { ...x.issue, status } } : x));
    const r = await fetch('/api/issue', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ job, element, action: 'status', status }) });
    if (!r.ok) load();
  };
  const del = async (id) => { if (!window.confirm('Delete this?')) return; await fetch('/api/issue?id=' + id, { method: 'DELETE' }); load(); };

  const pill = (on) => ({ display: 'inline-flex', alignItems: 'center', gap: 5, border: '1.5px solid ' + (on ? OR : '#d9d5c8'), background: '#fff', color: on ? OR : '#6b675c', borderRadius: 14, padding: '4px 10px', font: 'inherit', fontSize: 12, fontWeight: 600, cursor: 'pointer' });
  const tab = { flex: 1, border: '1.5px solid ' + OR, borderRadius: 14, background: 'transparent', font: 'inherit', fontSize: 12.5, fontWeight: 600, color: '#141413', padding: '6px 4px', cursor: 'pointer' };
  const cnt = (n) => <span style={{ marginLeft: 4, background: n ? OR : '#e7e3d8', color: n ? '#fff' : '#8a8576', borderRadius: 9, padding: '1px 7px', fontSize: 11.5 }}>{n}</span>;
  return (
    <div style={{ margin: '0 12px 10px', border: '1px solid #f0d9bf', borderRadius: 14, background: '#fffaf4', padding: 12 }}>
      <div style={{ fontSize: 12.5, fontWeight: 600, color: '#8a4a0a', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        {d && d.issue && d.issue.card && <span style={{ color: '#141413', fontWeight: 700 }}>{d.issue.card}</span>}
        {d && d.issue && <PriorityTag pr={d.issue.priority} />}
        {d && d.issue && <StatusChip st={d.issue.status || 'open'} onPick={setStatus} locked={locked} />}
        <span>{d && d.issue ? 'Issue by ' + d.issue.author + ' · ' + when(d.issue.created_at) : d ? 'Issue by ' + (me || 'you') : 'Loading…'}</span>
      </div>
      <div style={{ border: '1px solid #e7e3d8', borderRadius: 12, background: '#fff', padding: 8 }}>
        {locked || !editing ? (
          <div onClick={() => { if (!locked) { setEditing(true); setTimeout(() => taRef.current && taRef.current.focus(), 30); } }}
            style={{ minHeight: 88, whiteSpace: 'pre-wrap', wordBreak: 'break-word', fontSize: 14, lineHeight: 1.5, color: '#141413', cursor: locked ? 'default' : 'text' }}>
            {text ? rich(text) : <span style={{ color: '#9a9686' }}>{locked ? 'No description yet.' : 'Describe the issue…'}</span>}
          </div>
        ) : (
          <textarea ref={taRef} value={camToEdit(text, cvs.views)} onChange={(e) => setText(camFromEdit(e.target.value, cvs.views))} onSelect={(e) => { caret.current = e.target.selectionStart; }} onBlur={() => { saveText(); setEditing(false); }} rows={4} placeholder="Describe the issue…"
            style={{ display: 'block', width: '100%', boxSizing: 'border-box', border: 0, outline: 'none', resize: 'none', font: 'inherit', fontSize: 14, color: '#141413', background: 'transparent' }} />
        )}
        {!locked && (
          <div style={{ marginTop: 4 }}>
            <button type="button" disabled={busy} onClick={() => openCam()} style={pill(true)}>Add photos and videos</button>
            <button type="button" onClick={goTo3D} style={{ ...pill(true), marginLeft: 6 }}>Go to 3D</button>
            {cvs.views.length > 0 && (
              <span style={{ position: 'relative', display: 'inline-block', marginLeft: 6 }}>
                <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => setPickV((o) => !o)} style={pill(true)}>Attach view</button>
                {pickV && (
                  <div style={{ position: 'absolute', left: 0, bottom: '110%', minWidth: 190, background: '#fff', border: '1px solid #efece3', borderRadius: 14, boxShadow: '0 6px 24px rgba(0,0,0,.22)', overflow: 'hidden', zIndex: 8 }}>
                    {cvs.views.map((v) => (<button key={v.id} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => addView(v)} style={{ display: 'block', width: '100%', textAlign: 'left', border: 0, borderBottom: '1px solid #f1ede4', background: '#fff', padding: '10px 14px', font: 'inherit', fontSize: 14, fontWeight: 600, cursor: 'pointer' }}><CamIcon n={v.n} /> {v.name}</button>))}
                  </div>
                )}
              </span>
            )}
          </div>
        )}
        {locked && <div style={{ marginTop: 4 }}><button type="button" onClick={goTo3D} style={pill(true)}>Go to 3D</button></div>}
      </div>
      <input ref={photoRef} type="file" accept="image/*" hidden onChange={(e) => { upload(e.target.files[0], 'photo'); e.target.value = ''; }} />
      <input ref={fileRef} type="file" hidden onChange={(e) => { upload(e.target.files[0], 'file'); e.target.value = ''; }} />
      <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
        <button type="button" style={tab} onClick={() => setSheet('comments')}>Comments{cnt(comments.length)}</button>
        <button type="button" style={tab} onClick={() => setSheet('files')}>Files{cnt(files.length)}</button>
        <button type="button" style={tab} onClick={() => setSheet('photos')}>Gallery{cnt(photos.length)}</button>
      </div>

      {cam && (portalCam && typeof document !== 'undefined' ? createPortal(
        <div onClick={(e) => e.stopPropagation()} style={{ position: 'fixed', inset: 0, zIndex: 3000, background: '#141413' }}>
          <iframe src="/scan" title="Camera" allow="camera; microphone; geolocation" style={{ width: '100%', height: '100%', border: 0 }} />
        </div>, document.body) : (
        <div style={{ position: 'fixed', inset: 0, zIndex: 3000, background: '#141413' }}>
          <iframe src="/scan" title="Camera" allow="camera; microphone; geolocation" style={{ width: '100%', height: '100%', border: 0 }} />
        </div>
      ))}
      {view && (
        <div onClick={() => setView(null)} style={{ position: 'fixed', inset: 0, zIndex: 3500, background: '#000', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {view.kind === 'video' ? <video src={url(view.pathname)} controls autoPlay playsInline onClick={(e) => e.stopPropagation()} style={{ maxWidth: '100vw', maxHeight: '100vh' }} /> : <img src={url(view.pathname)} alt="" style={{ maxWidth: '100vw', maxHeight: '100vh', objectFit: 'contain' }} />}
          <button type="button" aria-label="Close" onClick={() => setView(null)} style={{ position: 'fixed', top: 'calc(env(safe-area-inset-top) + 12px)', right: 14, width: 44, height: 44, border: 0, borderRadius: 22, background: '#fff', fontSize: 18, cursor: 'pointer' }}>{'✕'}</button>
        </div>
      )}
      {sheet === 'comments' && (
        <Sheet dock close={() => { setSheet(''); onClose && onClose(); }} name="Comments" foot={
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 12px calc(10px + env(safe-area-inset-bottom))', borderTop: '1px solid #efece3', position: 'relative' }}>
            {menu && (
              <div style={{ position: 'absolute', left: 12, bottom: 58, width: 220, background: '#fff', borderRadius: 16, boxShadow: '0 6px 24px rgba(0,0,0,.22)', border: '1px solid #efece3', overflow: 'hidden', zIndex: 5 }}>
                <button type="button" onClick={() => mediaRef.current && mediaRef.current.click()} style={{ display: 'block', width: '100%', textAlign: 'left', border: 0, borderBottom: '1px solid #f1ede4', background: '#fff', padding: '12px 16px', font: 'inherit', fontSize: 14, fontWeight: 600, color: '#141413', cursor: 'pointer' }}>Photo or video</button>
                <button type="button" onClick={() => anyRef.current && anyRef.current.click()} style={{ display: 'block', width: '100%', textAlign: 'left', border: 0, background: '#fff', padding: '12px 16px', font: 'inherit', fontSize: 14, fontWeight: 600, color: '#141413', cursor: 'pointer' }}>File</button>
              </div>
            )}
            <button type="button" aria-label="Add" disabled={sending} onClick={() => setMenu((m) => !m)} style={{ width: 38, height: 38, borderRadius: 19, border: '1.5px solid ' + OR, background: menu ? '#fff7ef' : '#fff', color: OR, fontSize: 24, lineHeight: '30px', cursor: 'pointer', flex: 'none', padding: 0 }}>{sending ? '…' : '+'}</button>
            <input value={chat} onChange={(e) => setChat(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); send(); } }} placeholder="Write a comment…" enterKeyHint="send"
              style={{ flex: 1, minWidth: 0, height: 38, boxSizing: 'border-box', border: '1.5px solid #e0dccf', borderRadius: 19, padding: '0 14px', font: 'inherit', fontSize: 14, outline: 'none' }} />
            <button type="button" aria-label="Send" onClick={send} style={{ border: 0, background: OR, color: '#fff', width: 38, height: 38, borderRadius: 19, fontSize: 19, fontWeight: 700, cursor: 'pointer', flex: 'none' }}>{'✓'}</button>
            <input ref={mediaRef} type="file" accept="image/*,video/*" hidden onChange={(e) => { attach(e.target.files[0]); e.target.value = ''; }} />
            <input ref={anyRef} type="file" hidden onChange={(e) => { attach(e.target.files[0]); e.target.value = ''; }} />
          </div>
        }>
          {comments.length === 0 && <p style={{ textAlign: 'center', color: '#9a9686', fontSize: 13 }}>No comments yet.</p>}
          {comments.map((c, ci) => {
            const mine = c.author === me;
            const nw = seen >= 0 && ci >= seen; // not read yet: shown red until the sheet is closed
            return (
              <div key={c.id} style={{ display: 'flex', flexDirection: 'column', alignItems: mine ? 'flex-end' : 'flex-start', marginBottom: 10 }}>
                <div style={{ fontSize: 11.5, color: nw ? '#c0392b' : '#8a8576', fontWeight: nw ? 700 : 400, margin: '0 6px 2px' }}>{c.author} {'·'} {new Date(c.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                <div onDoubleClick={() => (mine ? del(c.id) : null)} style={{ outline: nw ? '2px solid #c0392b' : 'none', outlineOffset: 1, maxWidth: '80%', padding: c.kind === 'comment' ? '8px 12px' : 4, borderRadius: 16, background: mine ? OR : '#eeece5', color: mine ? '#fff' : '#141413', fontSize: 14, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                  {c.kind === 'comment' ? rich(c.body) : /^video\//.test(c.content_type || '') ? (
                    <button type="button" onClick={() => setView({ kind: 'video', pathname: c.pathname })} style={{ display: 'block', position: 'relative', padding: 0, border: 0, background: 'transparent', cursor: 'pointer' }}>
                      <video src={url(c.pathname) + '#t=0.1'} preload="metadata" muted playsInline style={{ display: 'block', width: 180, maxWidth: '100%', borderRadius: 12, background: '#141413' }} />
                      <span style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%)', width: 34, height: 34, borderRadius: 17, background: 'rgba(20,20,19,.6)', color: '#fff', lineHeight: '34px', fontSize: 13 }}>{'▶'}</span>
                    </button>
                  ) : c.kind === 'photo' || /^image\//.test(c.content_type || '') ? (
                    <button type="button" onClick={() => setView({ kind: 'photo', pathname: c.pathname })} style={{ display: 'block', padding: 0, border: 0, background: 'transparent', cursor: 'pointer' }}><img src={url(c.pathname)} alt="" style={{ display: 'block', width: 180, maxWidth: '100%', borderRadius: 12 }} /></button>
                  ) : (
                    <a href={url(c.pathname) + '&dl=1'} style={{ display: 'block', padding: '6px 10px', color: mine ? '#fff' : OR, fontWeight: 600, fontSize: 13, textDecoration: 'none', wordBreak: 'break-all' }}>{c.name || 'File'}</a>
                  )}
                </div>
              </div>
            );
          })}
          {sending && <p style={{ textAlign: 'center', color: OR, fontSize: 13, fontWeight: 600 }}>Sending…</p>}
          {err && <p onClick={() => setErr('')} style={{ textAlign: 'center', color: '#c0392b', fontSize: 13, fontWeight: 600, background: '#fdecea', borderRadius: 10, padding: '8px 10px' }}>{err}</p>}
          <div ref={endRef} />
        </Sheet>
      )}
      {sheet === 'files' && (
        <Sheet close={() => { setSheet(''); onClose && onClose(); }} name={scope === 'ap' ? 'Action plan \u00B7 Files' : 'Files'}>
          {files.length === 0 && <p style={{ textAlign: 'center', color: '#9a9686', fontSize: 13, margin: '6px 0 10px' }}>No files yet.</p>}
          {files.map((f, fi) => (
            <div key={f.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', marginBottom: 6, borderRadius: 10, background: '#faf9f5', border: '1px solid #efece3', ...(seen >= 0 && fi >= seen ? { color: '#c0392b', borderColor: '#c0392b' } : {}) }}>
              <span style={{ width: 34, height: 34, flex: 'none', borderRadius: 8, background: '#fff3e6', color: OR, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 10.5, fontWeight: 700 }}>{(String(f.name || '').split('.').pop() || 'FILE').slice(0, 4).toUpperCase()}</span>
              <a href={url(f.pathname) + '&dl=1'} style={{ flex: 1, minWidth: 0, color: seen >= 0 && files.indexOf(f) >= seen ? '#c0392b' : '#141413', fontSize: 14, fontWeight: 600, textDecoration: 'none', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.name}<div style={{ fontWeight: 400, fontSize: 11.5, color: '#8a8576' }}>{f.author} {'·'} {when(f.created_at)}</div></a>
              {(f.author === me) && <button type="button" onClick={() => del(f.id)} aria-label="Delete" style={{ border: 0, background: 'transparent', color: '#b0ab9a', fontSize: 16, cursor: 'pointer' }}>{'✕'}</button>}
            </div>
          ))}
          {!locked && <button type="button" disabled={busy} onClick={() => fileRef.current && fileRef.current.click()} style={{ ...pill(true), marginTop: 12 }}>Add file</button>}
        </Sheet>
      )}
      {sheet === 'photos' && (
        <Sheet close={() => { setSheet(''); onClose && onClose(); }} name={scope === 'ap' ? 'Action plan \u00B7 Gallery' : 'Gallery'}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
            <button type="button" disabled={busy} onClick={() => photoRef.current && photoRef.current.click()} style={{ aspectRatio: '1', border: '2px dashed ' + OR, borderRadius: 12, background: '#fff7ef', color: OR, font: 'inherit', fontSize: 12.5, fontWeight: 600, cursor: 'pointer', padding: 6 }}>{'＋'}<br />Add picture<br /><span style={{ fontWeight: 500, fontSize: 11, color: '#8a8576' }}>or press Ctrl+V</span></button>
            {photos.map((p, pi) => (
              <div key={p.id} style={{ position: 'relative', ...(seen >= 0 && pi >= seen ? { outline: '3px solid #c0392b', outlineOffset: -1, borderRadius: 12 } : {}) }}>
                <button type="button" onClick={() => setView(p)} style={{ display: 'block', width: '100%', padding: 0, border: 0, background: 'transparent', cursor: 'pointer', position: 'relative' }}>
                  {p.kind === 'video' ? <video src={url(p.pathname) + '#t=0.1'} preload="metadata" muted playsInline style={{ width: '100%', aspectRatio: '1', objectFit: 'cover', borderRadius: 12, display: 'block', background: '#141413' }} /> : <img src={url(p.pathname)} alt="" style={{ width: '100%', aspectRatio: '1', objectFit: 'cover', borderRadius: 12, display: 'block' }} />}
                  {p.kind === 'video' && <span style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%,-50%)', width: 34, height: 34, borderRadius: 17, background: 'rgba(20,20,19,.6)', color: '#fff', lineHeight: '34px', fontSize: 13 }}>{'▶'}</span>}
                </button>
                {p.author === me && <button type="button" onClick={() => del(p.id)} aria-label="Delete" style={{ position: 'absolute', top: 4, right: 4, width: 24, height: 24, border: 0, borderRadius: 12, background: 'rgba(20,20,19,.6)', color: '#fff', cursor: 'pointer' }}>{'✕'}</button>}
              </div>
            ))}
          </div>
        </Sheet>
      )}
    </div>
  );
}
