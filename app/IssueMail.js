'use client';
import { useEffect, useState } from 'react';

// AI tab only: email from the issue card (a draft you check, then Send) and the emails that came back for this card.
const J = { 'content-type': 'application/json' };
const inp = { width: '100%', boxSizing: 'border-box', border: '1px solid #e0dccf', borderRadius: 8, padding: '6px 8px', font: 'inherit', fontSize: 14, background: '#fff' };
const bt = { border: '1px solid #d9d5c8', background: '#fff', borderRadius: 16, padding: '6px 13px', font: 'inherit', fontSize: 13.5, cursor: 'pointer' };
export default function IssueMail({ job, element, autoStart }) {
  const [open, setOpen] = useState(false);
  const [d, setD] = useState(null);
  const [to, setTo] = useState('');
  const [cc, setCc] = useState('');
  const [sub, setSub] = useState('');
  const [body, setBody] = useState('');
  const [chk, setChk] = useState(null);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [mails, setMails] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const post = (o) => fetch('/api/issue-mail', { method: 'POST', headers: J, body: JSON.stringify({ job, element, ...o }) }).then(async (r) => ({ ok: r.ok, j: await r.json().catch(() => ({})) }));
  const load = () => fetch('/api/issue-mail?job=' + encodeURIComponent(job) + '&element=' + encodeURIComponent(element), { cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then((j) => { if (j) setMails(j.mails || []); setLoaded(true); }).catch(() => {});
  useEffect(() => { load(); }, [job, element]);
  useEffect(() => { if (autoStart && loaded && mails.length === 0 && !open) start(); }, [loaded]);
  const newIn = mails.filter((m) => m.dir === 'in' && !m.seen).length;
  const warn = mails.some((m) => m.dir === 'in' && m.alert);
  useEffect(() => { if (mails.some((m) => m.dir === 'in')) { fetch('/api/mail-alerts', { method: 'POST', headers: J, body: JSON.stringify({ job, element }) }).then(() => window.dispatchEvent(new CustomEvent('ss-mail-read'))).catch(() => {}); } }, [mails.length]);
  async function start(o) {
    setOpen(true); setMsg(''); setChk(null); setD(null);
    const r = await post({ action: 'draft', ...(o && o.mode ? o : {}) });
    if (!r.ok) { setMsg(r.j.error || 'Could not make the draft'); return; }
    setD(r.j); setTo((r.j.to || []).join(', ')); setCc((r.j.cc || []).join(', ')); setSub(r.j.subject); setBody(r.j.body);
  }
  async function check() {
    setBusy(true); setMsg('');
    const r = await post({ action: 'check', to, cc, subject: sub, body });
    setBusy(false);
    if (!r.ok) { setMsg(r.j.error || 'Check failed'); return; }
    setChk(r.j);
  }
  async function send() {
    setBusy(true); setMsg('');
    const r = await post({ action: 'send', to, cc, subject: sub, body });
    setBusy(false);
    if (!r.ok) { setMsg(r.j.error || 'Could not send'); return; }
    setMsg('Sent.'); setOpen(false); setD(null); load();
  }
  const fmt = (t) => { try { return new Date(t).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); } catch (e) { return ''; } };
  return (
    <div style={{ marginTop: 12 }}>
      {mails.length > 0 && <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, padding: '3px 10px', borderRadius: 12, marginBottom: 8, background: warn ? '#fff3e6' : '#f1efe8', color: warn ? '#b45309' : '#5f5e5a', border: '1px solid ' + (warn ? '#e8710a' : '#e0dccf') }}>{warn ? '\u26a0\ufe0f ' : '\u2709\ufe0f '}{mails.length} {mails.length === 1 ? 'email' : 'emails'}{newIn ? ' \u00b7 ' + newIn + ' new' : ''}{warn ? ' \u00b7 warning' : ''}</div>}
      {mails.map((m) => (
        <div key={m.id} style={{ border: '1px solid ' + (m.alert ? '#e8710a' : '#e7e3d8'), background: m.alert ? '#fff3e6' : '#fff', borderRadius: 10, padding: '8px 11px', marginBottom: 6, fontSize: 13.5 }}>
          <div style={{ fontSize: 12, color: '#9a9686' }}>{m.alert ? '⚠️ ' : ''}{m.dir === 'in' ? 'From ' + m.from_addr : 'Sent by ' + (m.by_user || '') + ' to ' + m.to_addr} {'·'} {fmt(m.created_at)}</div>
          <div style={{ marginTop: 2, whiteSpace: 'pre-wrap', wordBreak: 'break-word', color: '#141413' }}>{(m.dir === 'in' ? (m.body || m.summary) : m.summary) || ''}</div>
          <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
            {[['reply', 'Reply', '\u21a9'], ['replyall', 'Reply all', '\u21a9\u21a9'], ['forward', 'Forward', '\u21aa']].map(([k, t, ic]) => <button key={k} type="button" onClick={() => start({ mode: k, mailId: m.id })} style={{ ...bt, padding: '3px 10px', fontSize: 12.5 }}>{ic} {t}</button>)}
          </div>
        </div>
      ))}
      {msg && !open && <div style={{ fontSize: 13.5, color: msg === 'Sent.' ? '#1f6b3a' : '#c0392b', marginBottom: 6 }}>{msg}</div>}
      {!open && <button type="button" onClick={() => start()} style={{ ...bt, width: '100%', padding: '10px 0', fontSize: 14.5 }}>{'✉️'} Email about this card</button>}
      {open && (
        <div style={{ border: '1px solid #e7e3d8', borderRadius: 12, background: '#fff', padding: 12 }}>
          {!d && <div style={{ fontSize: 13.5 }}>{msg || 'Making the draft…'}</div>}
          {d && (<>
            <div style={{ fontSize: 12, color: '#8a8576', marginBottom: 6 }}>Nothing is sent until you press Send.</div>
            <input value={to} onChange={(e) => setTo(e.target.value)} placeholder="To (email, comma between several)" style={{ ...inp, marginBottom: 6 }} />
            <input value={cc} onChange={(e) => setCc(e.target.value)} placeholder="Cc" style={{ ...inp, marginBottom: 6 }} />
            <input value={sub} onChange={(e) => setSub(e.target.value)} style={{ ...inp, marginBottom: 6 }} />
            <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={8} style={{ ...inp, resize: 'vertical' }} />
            {chk && (
              <div style={{ marginTop: 8, fontSize: 13.5 }}>
                {chk.ok ? <div style={{ color: '#1f6b3a' }}>Checks passed.</div> : (chk.problems || []).map((p, i) => <div key={i} style={{ color: '#b45309' }}>{'•'} {p}</div>)}
                {chk.tidy && chk.tidy !== body && <div style={{ marginTop: 6 }}><button type="button" style={bt} onClick={() => { setBody(chk.tidy); setChk(null); }}>Use the tidier text</button></div>}
              </div>
            )}
            {msg && <div style={{ marginTop: 6, fontSize: 13.5, color: '#c0392b' }}>{msg}</div>}
            <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
              <button type="button" style={bt} disabled={busy} onClick={check}>Check</button>
              <button type="button" style={{ ...bt, background: '#3b82f6', color: '#fff', borderColor: '#3b82f6' }} disabled={busy} onClick={send}>{busy ? 'Working…' : 'Send'}</button>
              <button type="button" style={bt} onClick={() => { setOpen(false); setD(null); }}>Cancel</button>
            </div>
          </>)}
        </div>
      )}
    </div>
  );
}
