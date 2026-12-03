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
  const [cc, setCc] = useState(null);
  const [ccIn, setCcIn] = useState({});
  const [ccMsg, setCcMsg] = useState('');
  const [rd, setRd] = useState('');
  useEffect(() => { fetch('/api/admin/mail-cc', { cache: 'no-store' }).then((r) => r.json()).then((j) => setCc(j.cc || { default: [], jobs: {} })).catch(() => setCc({ default: [], jobs: {} })); }, []);
  const ccList = (k) => (k === '_' ? cc.default : cc.jobs[k] || []);
  const ccSet = (k, l) => setCc(k === '_' ? { ...cc, default: l } : { ...cc, jobs: { ...cc.jobs, [k]: l } });
  const ccAdd = (k) => { const v = String(ccIn[k] || '').trim().toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { setCcMsg('That is not an email address'); return; } setCcMsg(''); if (!ccList(k).includes(v)) ccSet(k, [...ccList(k), v]); setCcIn({ ...ccIn, [k]: '' }); };
  async function ccSave() { setCcMsg('Saving\u2026'); try { const r = await fetch('/api/admin/mail-cc', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ cc }) }); setCcMsg(r.ok ? 'Saved' : 'Could not save'); } catch (e) { setCcMsg('Could not save'); } }
  const [pc, setPc] = useState('');
  async function testParcel() { setPc('Checking\u2026'); try { const j = await (await fetch('/api/admin/parcel-test', { cache: 'no-store' })).json(); setPc(j.ok ? 'Working: AfterShip accepted the key' : 'Failed: ' + (j.error || '')); } catch (e) { setPc('Failed: no answer'); } }
  async function readNow() { setRd('Reading\u2026'); try { const j = await (await fetch('/api/admin/mail-sync', { method: 'POST' })).json(); setRd(j.ok ? 'Looked at ' + j.looked + ' emails, ' + j.added + ' new linked to cards' : 'Failed: ' + (j.error || '')); } catch (e) { setRd('Failed: no answer'); } }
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
        <div style={{ ...row, borderBottom: 0 }}><span style={{ color: '#5d6f77' }}>Read the mailbox now</span><button type="button" style={btn} onClick={readNow}>Read now</button></div>
        {rd && <div style={{ fontSize: 13, marginTop: 2, color: rd.startsWith('Failed') ? '#c0392b' : '#1f6b3a' }}>{rd}</div>}
        <p style={{ fontSize: 12.5, color: '#8a979d', margin: '4px 0 8px' }}>It also checks the mailbox by itself every minute and reads only when something new arrived. It links an email to a card by the card number in the subject. It only reads.</p>
        <div style={{ fontWeight: 600, fontSize: 13.5, margin: '10px 0 4px' }}>Cc on emails sent from a card</div>
        {cc && ['_', ...jobs].map((k) => (
          <div key={k} style={{ padding: '7px 0', borderBottom: '1px solid #eef1f3', fontSize: 13.5 }}>
            <div style={{ color: '#5d6f77', marginBottom: 4 }}>{k === '_' ? 'Default (projects with no row of their own)' : k}</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
              {ccList(k).map((e) => <span key={e} style={{ background: '#eef1f3', borderRadius: 8, padding: '2px 8px', fontSize: 12.5 }}>{e} <button type="button" aria-label={'Remove ' + e} onClick={() => ccSet(k, ccList(k).filter((x) => x !== e))} style={{ border: 0, background: 'none', cursor: 'pointer', padding: 0, marginLeft: 2 }}>{'\u00d7'}</button></span>)}
              <input value={ccIn[k] || ''} onChange={(e) => setCcIn({ ...ccIn, [k]: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter') ccAdd(k); }} placeholder="name@company.com" style={{ padding: '4px 8px', borderRadius: 8, border: '1px solid #d5dce0', fontSize: 13, width: 190 }} />
              <button type="button" style={btn} onClick={() => ccAdd(k)} aria-label="Add">+</button>
            </div>
          </div>
        ))}
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 8 }}><button type="button" style={btn} onClick={ccSave}>Save Cc lists</button><span style={{ fontSize: 13, color: '#5d6f77' }}>{ccMsg}</span></div>
        <p style={{ fontSize: 12.5, color: '#8a979d', margin: '8px 0 0' }}>Set MAIL_USER and MAIL_APP_PASSWORD in Vercel. Never typed here.</p>
      </Sec>
      <Sec title="Outlook" tag={pill(false, '', 'not connected')} note="planned: read only">
        <div style={row}><span style={{ color: '#5d6f77' }}>Mailbox</span><span>not connected yet</span></div>
        <div style={row}><span style={{ color: '#5d6f77' }}>What it will do</span><span>read emails, suggest actions, never send</span></div>
        <p style={{ fontSize: 12.5, color: '#8a979d', margin: '8px 0 0' }}>Connecting needs a Microsoft app registration and your own sign-in. It is not built yet.</p>
      </Sec>
      <Sec title="Parcel tracking" tag={pill(!!s.parcel, 'connected', 'not set')} note="AfterShip: UPS, FedEx, USPS">
        <div style={row}><span style={{ color: '#5d6f77' }}>Carrier service</span><span>AfterShip (trial; the API key needs a paid plan later)</span></div>
        <div style={{ ...row, borderBottom: 0 }}><span style={{ color: '#5d6f77' }}>Key</span><span>{s.parcel ? 'set in Vercel' : 'AFTERSHIP_API_KEY is missing in Vercel'}</span></div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 8 }}><button type="button" style={btn} onClick={testParcel}>Test</button><span style={{ fontSize: 13, color: '#5d6f77' }}>{pc}</span></div>
        <p style={{ fontSize: 12.5, color: '#8a979d', margin: '8px 0 0' }}>Reads where a package is; it never ships or pays. Orders with a tracking number are checked once a day and on Check now. No tokens are used. Claude's web lookup is only the back-up when the tracking agent is on.</p>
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
