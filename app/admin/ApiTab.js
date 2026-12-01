'use client';
import { useEffect, useState } from 'react';

// Admin > API: the outside services in one place, as accordions. Status only: keys are set in Vercel, never typed here.
const pill = (ok, a, b) => <span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 8, background: ok ? '#e6f4ea' : '#fdf1d6', color: ok ? '#1f6b3a' : '#8a5a12' }}>{ok ? a : b}</span>;
const row = { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '7px 0', borderBottom: '1px solid #eef1f3', fontSize: 13.5 };
const btn = { border: '1px solid #d5dce0', background: '#fff', borderRadius: 8, padding: '6px 12px', font: 'inherit', fontSize: 13, cursor: 'pointer' };
function Sec({ title, tag, note, children, def }) {
  const [o, setO] = useState(!!def);
  return (
    <div style={{ border: '1px solid #e6eaed', borderRadius: 12, background: '#fff', marginBottom: 8, overflow: 'hidden' }}>
      <button type="button" aria-expanded={o} onClick={() => setO(!o)} style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: '11px 14px', border: 0, background: 'none', font: 'inherit', fontSize: 15, fontWeight: 600, color: '#16262e', cursor: 'pointer', textAlign: 'left' }}>
        {title}{tag}<span style={{ marginLeft: 'auto', fontSize: 12, color: '#8a979d', fontWeight: 400 }}>{note}</span><span style={{ fontSize: 13, color: '#7a8a92' }}>{o ? '▴' : '▾'}</span>
      </button>
      {o && <div style={{ borderTop: '1px solid #e6eaed', padding: '8px 14px 12px' }}>{children}</div>}
    </div>
  );
}
export default function ApiTab() {
  const [st, setSt] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [job, setJob] = useState('');
  const [wx, setWx] = useState('');
  const [ml, setMl] = useState(null);
  async function testMail() {
    setMl({ busy: true });
    try { setMl(await (await fetch('/api/admin/mail-test', { cache: 'no-store' })).json()); } catch { setMl({ ok: false, error: 'No answer' }); }
  }
  useEffect(() => {
    fetch('/api/admin/api-status', { cache: 'no-store' }).then((r) => r.json()).then(setSt).catch(() => setSt({}));
    fetch('/api/admin/jobs', { cache: 'no-store' }).then((r) => r.json()).then((j) => { const l = (j.jobs || []).map((x) => x.job); setJobs(l); if (l[0]) setJob(l[0]); }).catch(() => {});
  }, []);
  async function testWx() {
    if (!job) return;
    setWx('Checking…');
    try {
      const r = await fetch('/api/issue?weather=1&job=' + encodeURIComponent(job), { cache: 'no-store' });
      const j = await r.json();
      if (!r.ok || j.error) setWx('Failed: ' + (j.error || r.status));
      else setWx('Working' + (j.place ? ' · ' + j.place : '') + (j.source ? ' · ' + j.source : ''));
    } catch (e) { setWx('Failed: no connection'); }
  }
  const s = st || {};
  return (
    <div>
      <Sec def title="Weather" tag={pill(true, 'no key needed', '')} note="2 sources">
        <div style={row}><span style={{ color: '#5d6f77' }}>Main source</span><span>US National Weather Service (forecast and warnings)</span></div>
        <div style={row}><span style={{ color: '#5d6f77' }}>Backup source</span><span>Open-Meteo (hourly)</span></div>
        <div style={row}><span style={{ color: '#5d6f77' }}>Site location</span><span>set per project in its weather tab</span></div>
        <div style={{ ...row, borderBottom: 0, flexWrap: 'wrap' }}>
          <span style={{ color: '#5d6f77' }}>Check a project now</span>
          <span style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <select value={job} onChange={(e) => setJob(e.target.value)} style={{ padding: '5px 8px', borderRadius: 8, border: '1px solid #d5dce0', fontSize: 13, maxWidth: 200 }}>{jobs.map((j) => <option key={j} value={j}>{j}</option>)}</select>
            <button type="button" style={btn} onClick={testWx}>Check</button>
          </span>
        </div>
        {wx && <div style={{ fontSize: 13, color: wx.startsWith('Failed') ? '#c0392b' : '#1f6b3a', marginTop: 4 }}>{wx}</div>}
      </Sec>
      <Sec title="Site email (Gmail)" tag={pill(!!s.mail, 'set', 'not set')} note="read only">
        <div style={row}><span style={{ color: '#5d6f77' }}>Mailbox login (in Vercel)</span>{pill(!!s.mail, 'set', 'missing')}</div>
        <div style={row}><span style={{ color: '#5d6f77' }}>What it does</span><span>reads only, never sends or deletes</span></div>
        <div style={{ ...row, borderBottom: 0 }}><span style={{ color: '#5d6f77' }}>Test the connection</span><button type="button" style={btn} onClick={testMail}>Test</button></div>
        {ml && ml.busy && <div style={{ fontSize: 13, marginTop: 4 }}>Checking…</div>}
        {ml && !ml.busy && (ml.ok
          ? <div style={{ fontSize: 13, color: '#1f6b3a', marginTop: 4 }}>Connected to {ml.user}. Inbox: {ml.total} emails.{(ml.latest || []).map((m, i) => <div key={i} style={{ color: '#5d6f77' }}>{m.from} — {m.subject}</div>)}</div>
          : <div style={{ fontSize: 13, color: '#c0392b', marginTop: 4 }}>Failed: {ml.error}</div>)}
        <p style={{ fontSize: 12.5, color: '#8a979d', margin: '8px 0 0' }}>Set MAIL_USER and MAIL_APP_PASSWORD in Vercel. Never typed here.</p>
      </Sec>
      <Sec title="Outlook" tag={pill(false, '', 'not connected')} note="planned: read only">
        <div style={row}><span style={{ color: '#5d6f77' }}>Mailbox</span><span>not connected yet</span></div>
        <div style={row}><span style={{ color: '#5d6f77' }}>What it will do</span><span>read emails, suggest actions, never send</span></div>
        <p style={{ fontSize: 12.5, color: '#8a979d', margin: '8px 0 0' }}>Connecting needs a Microsoft app registration and your own sign-in. It is not built yet.</p>
      </Sec>
      <Sec title="Parcel tracking" tag={pill(false, '', 'not set')} note="planned">
        <div style={{ ...row, borderBottom: 0 }}><span style={{ color: '#5d6f77' }}>Carrier service</span><span>not chosen yet</span></div>
      </Sec>
      <Sec title="Keys and services" note="status only">
        <div style={row}><span>Claude (Anthropic)</span>{pill(!!s.claude, 'set', 'missing')}</div>
        <div style={row}><span>Live voice (OpenAI)</span>{pill(!!s.openai, 'set', 'missing')}</div>
        <div style={row}><span>Autodesk viewer</span>{pill(!!s.autodesk, 'set', 'missing')}</div>
        <div style={row}><span>Scheduled jobs (cron)</span>{pill(!!s.cron, 'set', 'missing')}</div>
        <div style={{ ...row, borderBottom: 0 }}><span>Database</span>{pill(!!s.database, 'set', 'missing')}</div>
        <p style={{ fontSize: 12.5, color: '#8a979d', margin: '8px 0 0' }}>Keys are changed in Vercel, never typed here.</p>
      </Sec>
    </div>
  );
}
