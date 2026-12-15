'use client';
import { markSwitch, takeSwitch } from './sphereSwitch';
import { liveState } from './sphereState';
import { RESUME_SAY } from '../lib/syncvoice';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { sayEls, lastViewOf } from '../lib/elemtag';
import { stripAi, aiNotes } from '../lib/aitext';
import { elLinks, useModelIds } from './ElemLinks';
import { pickLang as pickSayLang } from '../lib/steplang';
import { LIB, runOpener } from './sphereOpener';
import { manage } from './sphereManager';
import { getNews, newsText, hoursLeft } from './sphereNews';
import { VOICE_KEYS, phrasesOf, newsFor, nameOf, NEWS } from './sphereVoice';
const chatKey = () => { try { const m = location.pathname.match(/^\/j\/([^/]+)/); return 'sina-chat:' + (m ? m[1] : ''); } catch (e) { return 'sina-chat:'; } };   // each project keeps its own chat history

// Sina (the phone's big middle button). Press once: Sina is on (the button shows the moving picture), the phone listens, Sina answers in text and aloud.
// Press again (or the X): everything stops and the button goes back to the still picture.
// Voice uses the phone's own speech tools (no extra cost); only the question text goes to the agent. Where the phone has no voice for a language, the answer stays text.
const LANGS = { en: 'en-US', fa: 'fa-IR', es: 'es-ES', zh: 'zh-CN' };
const pickLang = () => {
  try { const s = localStorage.getItem('sina-lang'); if (s && LANGS[s]) return s; } catch (e) { /* ignore */ }
  const n = String((typeof navigator !== 'undefined' && navigator.language) || 'en').slice(0, 2).toLowerCase();
  return LANGS[n] ? n : 'en';
};

export default function GuidePanel() {
  useModelIds();   // chat numbers become links when the model has them
  const [open, setOpen] = useState(false);
  const [st, setSt] = useState(null); // { on, admin }
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [lat, setLat] = useState('');
  const LIVE_ONLY = true;   // ONE voice only: the live (Realtime) teacher voice. Set to false to bring back the old record-and-play and browser voices.
  const [lang, setLang] = useState('en');
  const [hear, setHear] = useState(false);
  const [voice, setVoice] = useState(false);
  const [pick, setPick] = useState(-1);
  const [size, setSize] = useState('norm');
  const [lib, setLib] = useState(false), [ph, setPh] = useState(false), [nw, setNw] = useState(false), [, bumpN] = useState(0);
  const router = useRouter();
  const end = useRef(null);
  const R = useRef({ open: false, on: null, busy: false, speaking: false, msgs: [], lang: 'en', rec: null, hearing: false, timer: 0, voice: false, sv: false, svOk: false, stream: null, mr: null, ctx: null, audio: null, svTimer: 0, svAbort: false });
  R.current.lang = lang;
  R.current.on = st ? st.on : null;
  R.current.busy = busy;
  R.current.msgs = msgs;
  const getSid = () => { try { let v = sessionStorage.getItem('sina-sid'); if (!v) { v = 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); sessionStorage.setItem('sina-sid', v); } return v; } catch (e) { return 's' + Date.now().toString(36); } };
  const postLog = (body) => { try { fetch('/api/guide/chatlog', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ sid: getSid(), job: (/^\/j\/([^/]+)/.exec(location.pathname) || [])[1] ? decodeURIComponent(/^\/j\/([^/]+)/.exec(location.pathname)[1]) : '', ...body }) }).catch(() => {}); } catch (e) { /* ignore */ } };
  useEffect(() => {
    // every line is saved on the server the moment it is finished (text only), so a restarted voice session can continue
    const r = R.current;
    if (msgs.length < (r.logged || 0)) r.logged = 0;
    const lines = msgs.slice(r.logged || 0).filter((m) => !m.draft && m.content).map((m) => ({ role: m.role === 'user' ? 'user' : 'assistant', content: String(m.content) }));
    r.logged = msgs.length;
    const dm = [...msgs].reverse().find((m) => m.draft);
    if (dm) { const js = JSON.stringify(dm.draft); if (js !== r.dlog) { r.dlog = js; lines.push({ role: 'draft', content: js }); } }
    if (lines.length) postLog({ lines });
  }, [msgs]);

  const SR = () => (typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null);
  const stopHear = () => { const r = R.current; clearTimeout(r.timer); r.hearing = false; setHear(false); try { if (r.rec) { r.rec.onend = null; r.rec.onresult = null; r.rec.onerror = null; r.rec.abort(); } } catch (e) { /* ignore */ } r.rec = null; };
  const startHear = () => {
    const r = R.current, C = SR();
    if (!C || !r.open || !r.voice || r.speaking || r.busy || r.on === false || r.hearing) return;
    try {
      const rec = new C();
      rec.lang = LANGS[r.lang] || 'en-US'; rec.continuous = false; rec.interimResults = false; rec.maxAlternatives = 1;
      rec.onresult = (e) => { const t = e.results && e.results[0] && e.results[0][0] && e.results[0][0].transcript; if (t) send(String(t)); };
      rec.onerror = (e) => { r.hearing = false; setHear(false); const c = e && e.error; if (c === 'not-allowed' || c === 'service-not-allowed' || c === 'audio-capture') { r.voice = false; setVoice(false); r.rec = null; setErr(c === 'service-not-allowed' ? 'Voice typing is off on this iPhone. Settings > General > Keyboard > turn on Enable Dictation (and Siri). Code: ' + c : c === 'audio-capture' ? 'No microphone found. Code: ' + c : 'The phone blocked the microphone. Code: ' + c); } else if (c && c !== 'no-speech' && c !== 'aborted') setErr('Voice error: ' + c); };
      rec.onend = () => { r.hearing = false; setHear(false); r.rec = null; if (r.open && r.voice && !r.speaking && !r.busy) r.timer = setTimeout(startHear, 400); };
      r.rec = rec; r.hearing = true; setHear(true); rec.start();
    } catch (e) { r.hearing = false; setHear(false); }
  };

  // Server voice: the phone only records and plays; the server turns speech into text and text into speech.
  const stopSv = (killStream) => {
    const r = R.current; clearInterval(r.svTimer); r.svTimer = 0; r.svAbort = true; r.spk = (r.spk || 0) + 1;
    try { if (r.mr && r.mr.state !== 'inactive') r.mr.stop(); } catch (e) { /* ignore */ }
    r.mr = null; setHear(false);
    try { if (r.audio) { r.audio.pause(); r.audio.onended = null; } } catch (e) { /* ignore */ }
    if (killStream) { try { r.stream && r.stream.getTracks().forEach((t) => t.stop()); } catch (e) { /* ignore */ } r.stream = null; try { r.ctx && r.ctx.close(); } catch (e) { /* ignore */ } r.ctx = null; }
  };
  const svListen = () => {
    const r = R.current;
    if (!r.open || !r.voice || !r.sv || r.busy || r.speaking || r.mr || !r.stream) return;
    try {
      const types = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'];
      const mt = types.find((t) => window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || '';
      const mr = new MediaRecorder(r.stream, mt ? { mimeType: mt } : undefined);
      const chunks = []; let talked = false, lastLoud = 0; const t0 = Date.now();
      r.svAbort = false;
      const an = r.ctx.createAnalyser(); an.fftSize = 1024;
      const src = r.ctx.createMediaStreamSource(r.stream); src.connect(an);
      const buf = new Uint8Array(an.fftSize);
      mr.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
      mr.onstop = async () => {
        clearInterval(r.svTimer); r.svTimer = 0; try { src.disconnect(); } catch (e) { /* ignore */ }
        r.mr = null; setHear(false);
        if (r.svAbort || !r.open || !r.voice) return;
        if (!talked) { if (r.open && r.voice) setTimeout(svListen, 200); return; }
        const blob = new Blob(chunks, { type: mr.mimeType || mt || 'audio/mp4' });
        const fd = new FormData(); fd.append('audio', blob, 'clip.' + (/webm/.test(blob.type) ? 'webm' : 'm4a')); fd.append('lang', r.lang);
        setBusy(true); r.busy = true;
        let t = '';
        try {
          const res = await fetch('/api/guide/voice', { method: 'POST', body: fd });
          const j = await res.json().catch(() => ({}));
          if (res.ok) t = String(j.text || ''); else if (j.error === 'novoicekey') { setErr('Server voice is not set up yet (needs OPENAI_API_KEY in Vercel).'); r.sv = false; r.voice = false; setVoice(false); } else setErr(j.error || 'Could not hear');
        } catch (e) { setErr('No connection'); }
        setBusy(false); r.busy = false;
        if (t.trim()) send(t); else if (r.open && r.voice) setTimeout(svListen, 200);
      };
      mr.start(); r.mr = mr; setHear(true);
      r.svTimer = setInterval(() => {
        an.getByteTimeDomainData(buf);
        let m = 0; for (let i = 0; i < buf.length; i++) { const v = Math.abs(buf[i] - 128) / 128; if (v > m) m = v; }
        const now = Date.now();
        if (m > 0.06) { talked = true; lastLoud = now; }
        if ((talked && now - lastLoud > 900) || now - t0 > 25000 || (!talked && now - t0 > 12000)) { try { if (mr.state !== 'inactive') mr.stop(); } catch (e) { /* ignore */ } }
      }, 100);
    } catch (e) { setErr('Could not start recording'); r.voice = false; setVoice(false); }
  };
  const svSpeak = async (t) => {
    if (LIVE_ONLY) return; // ONE voice only
    const r = R.current;
    const my = (r.spk = (r.spk || 0) + 1);
    const parts = []; { const raw = String(t).match(/[^.!?؟۔。！？\n]+[.!?؟۔。！？]*/g) || [String(t)]; let cur = ''; raw.forEach((x) => { cur += x; if (cur.trim().length >= 45) { parts.push(cur.trim()); cur = ''; } }); if (cur.trim()) parts.push(cur.trim()); }
    const grab = async (x) => { const res = await fetch('/api/guide/speak', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: x }) }); if (!res.ok) { const j = await res.json().catch(() => ({})); throw new Error(j.error || 'Could not speak'); } return URL.createObjectURL(await res.blob()); };
    const play = (url) => new Promise((done) => { const a = r.audio || (r.audio = new Audio()); a.onended = () => { try { URL.revokeObjectURL(url); } catch (e) { /* ignore */ } done(); }; a.onerror = a.onended; a.src = url; try { a.playbackRate = 1.6; a.defaultPlaybackRate = 1.6; a.preservesPitch = true; } catch (e) { /* ignore */ } const pr = a.play(); if (pr && pr.catch) pr.catch(() => done()); });
    try {
      r.speaking = true; setHear(false);
      // barge-in: the microphone stays on while Sina talks; if the person speaks over her, she stops and listens
      clearInterval(r.bgTimer); r.bgTimer = 0;
      try {
        if (r.ctx && r.stream) {
          const an2 = r.ctx.createAnalyser(); an2.fftSize = 1024;
          const src2 = r.ctx.createMediaStreamSource(r.stream); src2.connect(an2);
          const b2 = new Uint8Array(an2.fftSize); let hits = 0;
          r.bgTimer = setInterval(() => {
            if (r.spk !== my || !r.speaking) { clearInterval(r.bgTimer); r.bgTimer = 0; try { src2.disconnect(); } catch (e) { /* ignore */ } return; }
            an2.getByteTimeDomainData(b2);
            let m = 0; for (let i = 0; i < b2.length; i++) { const v = Math.abs(b2[i] - 128) / 128; if (v > m) m = v; }
            hits = m > 0.3 ? hits + 1 : 0;
            if (hits >= 3) {
              clearInterval(r.bgTimer); r.bgTimer = 0; try { src2.disconnect(); } catch (e) { /* ignore */ }
              r.spk = (r.spk || 0) + 1; r.speaking = false;
              try { if (r.audio) { r.audio.pause(); } } catch (e) { /* ignore */ }
              if (r.open && r.voice) svListen();
            }
          }, 100);
        }
      } catch (e) { /* ignore */ }
      let nextP = grab(parts[0]);
      for (let i = 0; i < parts.length; i++) {
        const url = await nextP;
        if (i + 1 < parts.length) nextP = grab(parts[i + 1]);
        if (r.spk !== my || !r.open || !r.voice) { try { URL.revokeObjectURL(url); } catch (e) { /* ignore */ } break; }
        await play(url);
        if (r.spk !== my) break;
      }
    } catch (e) { setErr(String((e && e.message) || 'The phone did not play the sound')); }
    clearInterval(r.bgTimer); r.bgTimer = 0;
    if (r.spk === my) { r.speaking = false; if (r.open && r.voice) svListen(); }
  };
  const resume = () => { if (R.current.rt) return; if (R.current.sv) svListen(); else startHear(); };
  const speak = (t) => {
    const r = R.current;
    if (LIVE_ONLY) return; // ONE voice only: the live teacher voice. The phone's own robot voice must never speak.
    try {
      const ss = window.speechSynthesis;
      if (!ss || !t) { resume(); return; }
      const lc = LANGS[r.lang] || 'en-US';
      const v = ss.getVoices().find((x) => x.lang && x.lang.toLowerCase().replace('_', '-').startsWith(lc.slice(0, 2).toLowerCase()));
      if (!v && ss.getVoices().length) { resume(); return; } // no voice on this phone for the language: the answer stays text
      const u = new SpeechSynthesisUtterance(t);
      if (v) u.voice = v;
      u.lang = lc;
      r.speaking = true; stopHear();
      u.onend = u.onerror = () => { r.speaking = false; if (r.open && r.voice) resume(); };
      ss.cancel(); ss.speak(u);
    } catch (e) { r.speaking = false; resume(); }
  };
  if (typeof window !== 'undefined') { window.__ssSinaSend = (t) => send(t); window.__ssSinaIsOpen = () => !!R.current.open; window.__ssSinaVoiceOn = () => !!R.current.voice; window.__ssSinaLang = () => R.current.lang; window.__ssSinaRtReady = () => !!(R.current.rt && R.current.rt.dc && R.current.rt.dc.readyState === 'open'); }
  async function send(raw) {
    const t = String(raw || '').trim();
    const r = R.current;
    if (!t || r.busy) return;
    if (r.rt && r.rt.dc && r.rt.dc.readyState === 'open') {
      setMsgs((p) => [...p, { role: 'user', content: t }]); setText(''); setPick(-1);
      try { r.rt.dc.send(JSON.stringify({ type: 'conversation.item.create', item: { type: 'message', role: 'user', content: [{ type: 'input_text', text: t }] } })); r.rt.dc.send(JSON.stringify({ type: 'response.create' })); } catch (e) { /* ignore */ }
      return;
    }
    const done = manage(t, r.lang);   // Sina gives the text to the manager first; an agent that claims it does the job, otherwise Sina answers as usual
    if (done) { setText(''); setMsgs([...r.msgs, { role: 'user', content: t }, { role: 'assistant', content: done.text }]); return; }
    const next = [...r.msgs, { role: 'user', content: t }];
    setMsgs(next); setText(''); setBusy(true); r.busy = true; setErr(''); stopHear(); stopSv(false);
    let reply = '';
    try {
      const res = await fetch('/api/guide', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ lang: r.lang, onJob: document.body.hasAttribute('data-ms-job'), tab: document.body.getAttribute('data-ms-tab') || '', path: location.pathname, news: newsText(jobOf()), state: liveState(), messages: next.filter((m) => !m.draft).map((m) => ({ role: m.role, content: m.content })) }) });
      const j = await res.json().catch(() => ({}));
      if (res.ok) { reply = j.reply || ''; if (j.sphere) { const it = runOpener(j.sphere); if (it && !reply) reply = '✓ ' + it.name; } if (j.tab) { try { window.dispatchEvent(new CustomEvent('ss-set-tab', { detail: j.tab })); } catch (e) { /* ignore */ } } if (j.issue) { try { window.dispatchEvent(new CustomEvent('ss-ai-fill', { detail: j.issue })); } catch (e) { /* ignore */ } }
      setPick(-1); setMsgs([...next, { role: 'assistant', content: reply, open: j.open || null, choices: Array.isArray(j.choices) ? j.choices : [] }]); }
      else if (j.error === 'off') { setSt((s) => ({ ...(s || {}), on: false })); } else setErr(j.error || 'No answer');
    } catch (e) { setErr('No connection'); }
    setBusy(false); r.busy = false;
    if (R.current.open && R.current.voice) { if (reply) { if (R.current.sv) svSpeak(reply); else speak(reply); } else resume(); }
  }
  useEffect(() => {   // a new update in the sphere: Sina says one short sentence about it (one at a time, never several together)
    const h = (e) => { const key = (e.detail && e.detail.key) || 'other'; const line = newsFor(key, R.current.lang); if (!line) return; setMsgs((p) => [...p, { role: 'assistant', content: line }]); if (R.current.open && R.current.voice && !R.current.rt) { try { speak(line); } catch (x) { /* ignore */ } } };
    window.addEventListener('ss-sina-news', h); return () => window.removeEventListener('ss-sina-news', h);
  });
  const clearChat = () => {
    const r = R.current;
    stopHear(); stopSv(false); try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) { /* ignore */ }
    if (r.rt) { stopRt(); r.voice = false; setVoice(false); }
    r.spk = (r.spk || 0) + 1; r.speaking = false;
    r.draft = null; r.logged = 0; r.dlog = ''; setMsgs([]); setPick(-1); setText(''); setErr('');
    try { localStorage.removeItem(chatKey()); sessionStorage.removeItem('sina-sid'); } catch (e) { /* ignore */ }
  };
  const close = () => {
    const r = R.current; r.open = false;
    stopHear(); stopRt(); stopSv(true); try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) { /* ignore */ }
    r.speaking = false; r.voice = false; setVoice(false); setOpen(false);
  };
  const INTRO = {
    fa: 'سلام',
    en: 'Hi',
    es: 'Hola',
    zh: '你好',
  };

  // Live voice (OpenAI Realtime over WebRTC): the model listens and talks directly; real work is handed to Claude through /api/guide.
  const stopRt = () => {
    const r = R.current; const x = r.rt; r.rt = null; if (!x) return;
    try { if (x.st) clearInterval(x.st); } catch (e) { /* ignore */ }
    try { x.dc && x.dc.close(); } catch (e) { /* ignore */ }
    try { x.pc && x.pc.close(); } catch (e) { /* ignore */ }
    try { x.stm && x.stm.getTracks().forEach((t) => t.stop()); } catch (e) { /* ignore */ }
    try { if (x.au) { x.au.pause(); x.au.srcObject = null; } } catch (e) { /* ignore */ }
  };
  const nextCard = async () => {
    try {
      const m = /^\/j\/([^/]+)/.exec(location.pathname); if (!m) return '';
      const res = await fetch('/api/issue', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ job: m[1], action: 'reserve' }) }); const j = await res.json();
      return j && j.card ? j.card : '';
    } catch (e) { return ''; }
  };
  const showDraft = () => {
    const d = { ...R.current.draft };
    setMsgs((p) => { const i = p.map((x) => !!x.draft).lastIndexOf(true); const it = { role: 'assistant', content: '', draft: d }; return i >= 0 ? p.map((x, k) => (k === i ? it : x)) : [...p, it]; });
  };
  const toCard = () => {
    const d = R.current.draft; if (!d) return;
    try { window.dispatchEvent(new CustomEvent('ss-set-tab', { detail: 'ai' })); window.dispatchEvent(new CustomEvent('ss-ai-fill', { detail: { text: d.text || '', priority: d.priority || 'noncritical', element: d.element || '' } })); } catch (e) { /* ignore */ }
  };
  const jobOf = () => { const m = /^\/j\/([^/]+)/.exec(location.pathname); return m ? decodeURIComponent(m[1]) : ''; };
  const markSaved = (el, card) => { postLog({ link: { element: el || '', card: card || '' } }); setMsgs((p) => { const i = p.map((z) => !!z.draft).lastIndexOf(true); return i < 0 ? p : p.map((z, k) => (k === i ? { ...z, draft: { ...z.draft, saved: true, savedEl: el || '' } } : z)); }); };
  const verifyIssue = async (job, el, text) => {
    try { const x = await fetch('/api/issue?job=' + encodeURIComponent(job) + '&element=' + encodeURIComponent(el), { cache: 'no-store' }).then((q) => q.json()); return !!(x && x.issue && String(x.issue.description || '').trim() === String(text || '').trim()); } catch (e) { return false; }
  };
  const directSave = async (job, d) => {
    const J = { 'content-type': 'application/json' };
    try {
      const tk = await fetch('/api/issue', { method: 'POST', headers: J, body: JSON.stringify({ job, action: 'reserve' }) }).then((q) => q.json()).catch(() => ({}));
      const pr = d.priority === 'critical' ? 'critical' : 'noncritical';
      let id = '';
      if (/^\d+$/.test(String(d.element || ''))) {
        const q = await fetch('/api/issue', { method: 'POST', headers: J, body: JSON.stringify({ job, element: d.element, description: d.text, draft: true, token: tk.no }) });
        if (!q.ok) return { ok: false, error: 'The site refused the save' };
        id = String(d.element);
      } else {
        const q = await fetch('/api/issue', { method: 'POST', headers: J, body: JSON.stringify({ job, action: 'create', description: d.text, priority: pr, draft: true, token: tk.no }) });
        const j = await q.json().catch(() => ({}));
        if (!q.ok || !j.element) return { ok: false, error: 'The site refused the save' };
        id = j.element;
      }
      await fetch('/api/issue', { method: 'POST', headers: J, body: JSON.stringify({ job, element: id, action: 'priority', priority: pr }) }).catch(() => {});
      return { ok: true, element: id };
    } catch (e) { return { ok: false, error: 'No connection' }; }
  };
  const managerSave = async (job, d) => {
    for (let k = 0; k < 2; k++) {
      R.current.draft = d; toCard();
      await new Promise((ok) => setTimeout(ok, 150));
      const x = await new Promise((resolve) => {
        const t = setTimeout(() => resolve(null), 9000);
        try { window.dispatchEvent(new CustomEvent('ss-ai-save', { detail: { cb: (y) => { clearTimeout(t); resolve(y); } } })); } catch (e) { clearTimeout(t); resolve(null); }
      });
      if (x && x.ok && x.element) {
        // the card says it saved: check it on the site (twice); never save again, that would make a second issue
        let seen = await verifyIssue(job, x.element, d.text);
        if (!seen) { await new Promise((ok) => setTimeout(ok, 900)); seen = await verifyIssue(job, x.element, d.text); }
        window.dispatchEvent(new CustomEvent('ss-issues-changed'));
        return { ok: true, element: x.element, by: 'card', checked: seen };
      }
    }
    const y = await directSave(job, d);
    if (y.ok && (await verifyIssue(job, y.element, d.text))) { window.dispatchEvent(new CustomEvent('ss-issues-changed')); return { ok: true, element: y.element, by: 'manager' }; }
    return { ok: false, error: (y && y.error) || 'It could not be saved after 3 tries' };
  };
  // The "manager" (plain code, it never talks): works out which of the 8 issue steps are done, so a new voice session continues instead of starting again.
  const STEPS = ['project', 'element in the 3D model', 'tick the status in the parameter list under the model', 'card number and status', 'Critical or Non-critical', 'who writes the text', 'questions and the professional text', 'confirmation', 'saved'];
  const stepNo = (d) => { if (!d) return 0; if (d.saved) return 9; if (!d.element) return 2; if (!d.priority) return 5; if (!d.text) return 6; return 8; };
  const resumeBrief = (srv) => {
    const r = R.current;
    let last = [...r.msgs].reverse().find((m) => m.draft);
    if (!last && srv) { const dl = [...srv].reverse().find((l) => l.role === 'draft'); if (dl) { try { last = { draft: JSON.parse(dl.content) }; } catch (e) { /* ignore */ } } }
    if (!r.draft && last && last.draft && !last.draft.saved) r.draft = { ...last.draft };
    const d = r.draft || (last && last.draft) || null;
    const el = (d && d.element) || String(window.__ssLastCopy || '');
    const n = d ? stepNo(d) : (el ? 3 : 0);
    const src = srv && srv.length ? srv.filter((l) => l.role !== 'draft').map((l) => ({ role: l.role, content: l.content })) : r.msgs.filter((m) => !m.draft && m.content);
    const talk = src.slice(-12).map((m) => (m.role === 'user' ? 'Person: ' : 'You: ') + String(m.content).slice(0, 160)).join('\n');
    let t = 'RESUME. This voice session started again in the middle of a conversation. Do NOT introduce yourself and do NOT repeat earlier steps.\n';
    if (n === 0) t += 'No issue is in progress. Continue the talk below.';
    else if (n === 9) t += 'The issue ' + ((d && d.no) || '') + ' was already saved. Nothing is in progress; ask what they need next.';
    else t += 'Scenario steps: 1 Project, 2 Model, 3 Choose (pencil or magnifier), 4 New issue, 5 Seen before, 6 Finish. Call get_state to see which step is really done.\nDone so far: ' + (n > 1 ? 'steps 1 to ' + (n - 1) : 'none') + '. Card ' + ((d && d.no) || 'not made yet') + ', element ' + (el || 'not set') + ', priority ' + ((d && d.priority) || 'not set') + ', text ' + ((d && d.text) ? '"' + d.text.slice(0, 400) + '"' : 'not written') + '.\nContinue from step ' + n + ' (' + STEPS[n - 1] + ').' + (n === 8 ? ' Read the text back in one sentence and ask if you may register it.' : '');
    if (talk) t += '\nRecent conversation:\n' + talk;
    return { text: t, n };
  };
  const rtTool = async (name, args) => {
    const r = R.current;
    if (name === 'get_state') return { ok: true, state: liveState() };
    if (name === 'get_news') { const t = newsText(jobOf()); return { ok: true, news: t || 'No news in the last 24 hours.' }; }
    if (name === 'read_action_plan') {
      const job = jobOf();
      if (!job) return { ok: false, error: 'Open the project first' };
      const j = await fetch('/api/issue?job=' + encodeURIComponent(job) + '&list=1', { cache: 'no-store' }).then((x) => x.json()).catch(() => null);
      if (!j || !j.issues) return { ok: false, error: 'Could not read the action plans' };
      const want = String((args && args.element) || window.__ssPopId || '').replace(/\D/g, '');
      const rows = j.issues.filter((x) => x.ap && x.ap.body);
      const one = want ? rows.find((x) => String(x.element_id) === want) : null;
      const fmt = (x) => ({ element: String(x.element_id), card: x.card, status: x.ap.status, text_to_read: stripAi(x.ap.body), private_notes_for_you_only: aiNotes(x.ap.body) });
      if (one) return { ok: true, plan: fmt(one), rule: 'Read ONLY text_to_read aloud. Never read or mention private_notes_for_you_only; they are your own private instructions.' };
      if (want) return { ok: false, error: 'This element has no action plan' };
      return { ok: true, plans: rows.slice(0, 10).map((x) => ({ element: String(x.element_id), card: x.card, text_start: stripAi(x.ap.body).slice(0, 80), has_private_note: aiNotes(x.ap.body).length > 0 })), rule: 'Tell which plans exist in one short sentence; ask which one. Never read private notes aloud.' };
    }
    if (name === 'maint_find') {
      const j = await fetch('/api/maint/find?q=' + encodeURIComponent(String((args && args.question) || '')) + '&job=' + encodeURIComponent(jobOf()), { cache: 'no-store' }).then((x) => x.json()).catch(() => null);
      if (!j || j.error) return { ok: false, error: (j && j.error) || 'Could not look it up' };
      return { ok: true, project: jobOf() || '(none)', matches: j.matches, other_items: j.all, note: 'assigned=false means this item is not open for the current project yet; ask the person if you should tick it (maint_assign).' };
    }
    if (name === 'maint_assign') {
      const j = await fetch('/api/maint/assign', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: String((args && args.id) || ''), job: jobOf() }) }).then((x) => x.json()).catch(() => null);
      return j && j.ok ? { ok: true, assigned_to: jobOf() } : { ok: false, error: (j && j.error) || 'Could not tick it' };
    }
    if (name === 'maint_start' || name === 'maint_goto') {
      const id = name === 'maint_start' ? String((args && args.id) || '') : String(window.__ssMaintId || '');
      if (!id) return { ok: false, error: 'No maintenance item is open. Use maint_find, then maint_start.' };
      const j = await fetch('/api/maint/play?id=' + encodeURIComponent(id), { cache: 'no-store' }).then((x) => x.json()).catch(() => null);
      if (!j || !j.item) return { ok: false, error: 'Could not open it' };
      const it = j.item, total = it.steps.length;
      if (!total) return { ok: false, error: 'This item has no steps yet' };
      const cur = parseInt(window.__ssMaintStep, 10) || 1;
      const w = String((args && args.step) == null ? '' : args.step).toLowerCase().trim();
      const cnt = Math.max(1, Math.min(20, parseInt(args && args.count, 10) || 1));
      const rel = /^[-+]\d+$/.test(w) ? parseInt(w, 10) : null;
      const fastFrom = window.__ssFast ? window.__ssFast.from : 0, resuming = name === 'maint_goto' && w === 'resume';
      if (name === 'maint_start' || resuming) window.__ssFast = null;   // the person said continue (or a new lesson): fast question mode ends
      const want = name === 'maint_start' ? 1
        : resuming ? (fastFrom || 1)
        : rel !== null ? cur + rel
        : w === 'next' || w === 'forward' ? cur + cnt
        : w === 'back' || w === 'previous' || w === 'prev' ? cur - cnt
        : w === 'repeat' || w === 'again' || w === 'same' ? cur
        : w === 'start' || w === 'restart' || w === 'first' || w === 'beginning' ? 1
        : parseInt(w, 10) || cur;
      const stp = Math.max(1, Math.min(total, want));
      if (name === 'maint_start') window.dispatchEvent(new CustomEvent('ss-maint-open', { detail: { id, step: stp } })); else window.dispatchEvent(new CustomEvent('ss-maint-goto', { detail: { step: stp } }));
      const s = it.steps[stp - 1];
      const how = 'You are the trainer. Steps are numbered through the whole card, one after the other, and each step belongs to a model. You always know where you are: ' + 'step ' + stp + ' of ' + total + (s.model ? ', model ' + s.model : '') + '. Rules for the person\'s words: "repeat / say it again / I did not understand" = call maint_goto with step "repeat" and say the SAME step again, a little simpler; "one step back / go back" = step "back"; "two steps back" = step "back" with count 2 (or "-2"); "from the beginning / start again" = step "restart"; "next" = step "next". After a move, say the new step in the person\'s language, short, then WAIT. NEVER introduce yourself, never greet, never announce what you are going to do or how the lesson works, never say "I will explain step by step": say only the step itself. Never read lines that start with AI: aloud.';
      const intro = undefined;   // no introduction sentence in Maintenance, ever: only the step
      const mi = (it.ai && it.ai[String(s.model)]) || null;
      const wl = R.current.lang || 'en', pk = s.sayBy ? pickSayLang(s.sayBy, wl) : null;
      return { ok: true, name: it.name, step: stp, total, model: s.model || undefined, say: sayEls(pk ? pk.text : s.say), zoom_rule: /\[zoom:/.test(sayEls(pk ? pk.text : s.say)) ? 'The text has markers like [zoom:123456]. While you speak, say the NAME of the part as written in the text (e.g. bracket) but NEVER say the number or the word element-number/EL/search; at that marker call maint_zoom with that number silently; the camera stays on that element for 2 seconds (the tool answers after 2 seconds), then go on talking. Never read the marker aloud. Several markers: zoom each one when you reach it, in order.' : undefined, say_language_note: pk && !pk.exact ? 'This step has no text in ' + wl + ' yet; translate it and say it in ' + wl : undefined, private_notes_for_you_only: s.notes && s.notes.length ? s.notes : undefined, how_to_explain_this_model: mi ? { style: mi.style === 'detailed' ? 'detailed' : 'short, one step at a time', instruction: mi.note || undefined, begin_from_step: mi.start || undefined, language: ({ en: 'English', fa: 'Persian (Farsi)', es: 'Spanish', zh: 'Chinese' })[R.current.lang] + ' ONLY (the language Sina is set to): speak in it, translate the step text if needed' } : undefined, private_rule: 'Say only the say text. Never read, quote or mention private_notes_for_you_only; they are your own silent instructions.', shows: s.targets.map((x) => x.label), last_step: stp === total, where_you_are: 'step ' + stp + ' of ' + total + (s.model ? ' (model ' + s.model + ')' : ''), how_to_run: how, say_first: intro, rules_for_you: name === 'maint_start' ? it.rules : undefined, resume_note: resuming ? (fastFrom ? 'You are going back to the place the lesson was before the questions. Say one short phrase like "going on" and then continue from the first sentence of this step you had NOT said yet; do not read the part of the step you already said from the beginning.' : 'The lesson had not started: start it now from step 1.') : undefined };
    }
    if (name === 'maint_search') {   // the person asks about a part (any language): find where the lesson speaks about it, without changing the step
      const open = String(window.__ssMaintId || ''); let ids = open ? [open] : [];
      if (!ids.length) { const lj = await fetch('/api/maint/find?list=1&job=' + encodeURIComponent(jobOf()), { cache: 'no-store' }).then((x) => x.json()).catch(() => null); ids = ((lj && lj.items) || []).map((x) => x.id); }   // no lesson open: look in every maintenance item of this project
      if (!ids.length) return { ok: false, error: 'No maintenance item is open for this project.' };
      const fold = (t) => String(t || '').toLowerCase().replace(/[\u06F0-\u06F9]/g, (c) => String(c.charCodeAt(0) - 0x06F0)).replace(/[\u0660-\u0669]/g, (c) => String(c.charCodeAt(0) - 0x0660)).replace(/[\u064B-\u065F\u200c]/g, '');
      const q = fold(args && args.query), toks = (q.match(/[a-z\u00e0-\u024f\u0600-\u06ff\u0400-\u04ff\u4e00-\u9fff]{2,}|\d+/g) || []).filter((w) => !/^(the|where|what|is|are|show|me|how|can|you|and|of|to|a|in|on|که|کجاست|کجا|را|رو|و|از|به|این|آن|دا|el|dónde|está|muestra)$/.test(w));
      if (!toks.length) return { ok: false, error: 'Say the part name or number' };
      const runItem = (j) => {
      const fqHit = [];   // the Fast question table first: part name or any synonym (any language)
      (j.item.fq || []).forEach((r) => {
        const terms = [r.name].concat(String(r.syn || '').split(/[,\u060C;\n]/)).map((x) => fold(x).trim()).filter((x) => x.length >= 2);
        if (terms.some((tm) => q.includes(tm) || (q.length >= 3 && tm.includes(q)))) { const si = j.item.steps.findIndex((x) => [x.say, ...Object.values(x.sayBy || {})].some((tx) => new RegExp('EL\\s*' + r.el + '(?!\\d)', 'i').test(String(tx || '')))); fqHit.push({ step: si >= 0 ? si + 1 : undefined, model: (si >= 0 && j.item.steps[si].model) || r.m || undefined, score: 1, text: r.name, elements: [r.el], from_fast_question_table: true, saved_view_opens_automatically: (r.on || []).length > 0 }); }
      });
      const found = [], vsteps = j.item.steps.map((x) => ({ texts: [x.say, ...Object.values(x.sayBy || {})] }));
      j.item.steps.forEach((st, k) => {
        const texts = Object.values(st.sayBy || {}).concat([st.say]).filter(Boolean);
        let best = null;
        texts.forEach((tx) => {
          const raw = String(tx), parts = raw.split(/(?<=[.!?\u061F\u06D4])\s+/);
          parts.forEach((pt, pi) => {
            const f = fold(pt.replace(/\(+\s*(?:AN|EL)\s*\d+\s*\)+/gi, ' ')), hit = toks.filter((w) => (/^\d+$/.test(w) ? new RegExp('(?<!\\d)' + w + '(?!\\d)').test(f) : f.includes(w))).length, sc = hit / toks.length;
            const near = raw.slice(Math.max(0, raw.indexOf(pt)), raw.indexOf(pt) + pt.length + 160), hasEl = /EL\s*\d{5,9}/i.test(near) ? 0.01 : 0;
            if (hit && sc >= 0.6 && (!best || sc + hasEl > best.sc)) best = { sc: sc + hasEl, pt, near };
          });
        });
        if (best) { const els = [...new Set((best.near.match(/EL\s*(\d{5,9})/gi) || []).map((m) => m.replace(/\D/g, '')))]; found.push({ step: k + 1, model: st.model || undefined, has_saved_view: els.some((e) => !!lastViewOf(vsteps, e)) || undefined, score: +Math.min(1, best.sc).toFixed(2), text: sayEls(best.pt).replace(/\[zoom:\d+\]/g, '').trim().slice(0, 240), elements: els.slice(0, 3) }); }
      });
      found.sort((a, b) => b.score - a.score || a.step - b.step);
      const matches = fqHit.concat(found.filter((f) => !fqHit.some((h) => h.step === f.step))).slice(0, 4);
      return matches;
    };
      let best = null;
      for (const iid of ids) { const j = await fetch('/api/maint/play?id=' + encodeURIComponent(iid), { cache: 'no-store' }).then((x) => x.json()).catch(() => null); if (!j || !j.item) continue; const m = runItem(j); if (m.length && (!best || m[0].score > best.m[0].score)) best = { iid, j, m }; }
      if (!best) return { ok: true, matches: [], rule: 'That part is not in any lesson. Say so in one short sentence. Do not start the lesson.' };
      // FAST QUESTION mode: remember where the lesson was (0 = not started) the first time; it stays until the person says continue
      const cur0 = open ? (parseInt(window.__ssMaintStep, 10) || 1) : 0;
      if (!window.__ssFast) window.__ssFast = { from: cur0, id: best.iid };
      const fromStep = window.__ssFast.from;
      if (!open) { window.dispatchEvent(new CustomEvent('ss-maint-open', { detail: { id: best.iid, step: best.m[0].step || 1 } })); await new Promise((rs) => setTimeout(rs, 2500)); }
      return { ok: true, fast_question_mode: true, lesson_started: fromStep > 0, resume_from_step: fromStep || undefined, current_step: fromStep || 1, matches: best.m, rule: 'FAST QUESTION: show ONLY the part asked, never go through other parts or steps and never start or continue the lesson from the beginning. Do not read these snippets aloud word for word and never say element numbers. The FIRST element of the first match is the part asked about. If its model is not the model of the window now, call maint_goto with that match step first (this does not lose your place), then maint_zoom with the element; a saved camera view for the part is opened automatically. Explain it in one or two short sentences from the match text. Then STOP and wait. If the person asks about another part, call maint_search again (stay in fast mode). Leave fast mode ONLY when the person says continue (any language): then call maint_goto with step resume. Until then do not continue the lesson.' };
    }
    if (name === 'maint_zoom') { const el = String((args && args.element) || '').replace(/\D/g, ''); if (!el) return { ok: false, error: 'No element number' }; await new Promise((rs) => { const t = setTimeout(rs, 70000), on = (ev) => { if (String(ev.detail && ev.detail.element) === el) { clearTimeout(t); window.removeEventListener('ss-maint-zoom-done', on); rs(); } }; window.addEventListener('ss-maint-zoom-done', on); window.dispatchEvent(new CustomEvent('ss-maint-zoom', { detail: { element: el } })); });   // the answer comes only when the camera has ARRIVED (voice and camera stay together)
      await new Promise((rs) => setTimeout(rs, 2000)); return { ok: true, zoomed: el, note: window.__ssFast ? 'The camera has arrived and is on this part. Fast question mode: explain it in one or two short sentences, then STOP and wait for the person.' : 'The camera stayed on this element for 2 seconds. Now go on with the next words.' }; }
    if (name === 'maint_close') { window.__ssFast = null; window.dispatchEvent(new Event('ss-maint-close')); return { ok: true }; }
    if (name === 'open_icon') { const it = runOpener(args && args.key); return it ? { ok: true, opened: it.name } : { ok: false, error: 'not set up yet' }; }
    if (name === 'press_pencil' || name === 'press_magnifier') {
      const b = document.querySelector(name === 'press_pencil' ? 'button[aria-label^="New issue for"]' : 'button[aria-label^="Issue search"]');
      if (!b) return { ok: false, error: 'The element popup is not showing. The person must touch the part in the 3D model first (the element number appears with the two icons).' };
      b.click(); return { ok: true, pressed: name === 'press_pencil' ? 'pencil (new issue)' : 'magnifier (seen before)', element: String(window.__ssPopId || '') };
    }
    if (name === 'fill_card') {
      // the draft lives in the text chat as a card; "Transfer to card" (or a confirmed save) moves it to the New issue card
      if (!r.draft) r.draft = { no: await nextCard(), status: 'Open', priority: '', element: String(window.__ssLastCopy || ''), text: '' };
      if (args && typeof args.text === 'string') r.draft.text = args.text.slice(0, 3000);
      if (args && (args.priority === 'critical' || args.priority === 'noncritical')) r.draft.priority = args.priority;
      if (args && /^\d+$/.test(String(args.element || ''))) r.draft.element = String(args.element);
      showDraft();
      // also write it into the open New issue card itself, at once (before: it stayed in the chat draft until "Transfer to card" or a save)
      try { const fd = {}; if (args && typeof args.text === 'string') fd.text = r.draft.text; if (args && (args.priority === 'critical' || args.priority === 'noncritical')) fd.priority = r.draft.priority; if (args && /^\d+$/.test(String(args.element || ''))) fd.element = r.draft.element; if (Object.keys(fd).length) window.dispatchEvent(new CustomEvent('ss-ai-fill', { detail: fd })); } catch (e) { /* ignore */ }
      return { ok: true, card_no: r.draft.no, status: r.draft.status, priority: r.draft.priority || 'not set yet', element: r.draft.element || 'not set yet', text_set: !!r.draft.text };
    }
    if (name === 'save_issue' || name === 'manager_register') {
      // The manager (code) watches the final save. If the card cannot save it, or the person says it did not get registered, the manager registers it itself and checks it is really there.
      const last = [...r.msgs].reverse().find((m) => m.draft);
      let d = r.draft || (last && last.draft) || null;
      if (!d || !d.text) return { ok: false, error: 'The draft has no text yet' };
      const job = jobOf();
      if (!job) return { ok: false, error: 'Open the project first' };
      if (d.saved && d.savedEl && (await verifyIssue(job, d.savedEl, d.text))) return { ok: true, element: d.savedEl, note: 'Already saved and checked. Tick Registered at the top of the card to send it to Inspection.' };
      const x = await managerSave(job, d);
      if (x.ok) { r.draft = null; markSaved(x.element, d.no); return { ok: true, element: x.element, by: x.by, note: 'Saved and checked. Tick Registered at the top of the card to send it to Inspection.' }; }
      setErr(x.error || 'Could not save');
      return x;
    }
    const q = name === 'do_it' ? 'go and build it: ' + String((args && args.summary) || '') : String((args && args.question) || '');
    try {
      const res = await fetch('/api/guide', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ lang: r.lang, onJob: document.body.hasAttribute('data-ms-job'), tab: document.body.getAttribute('data-ms-tab') || '', path: location.pathname, old: !!(args && args.old_issues), messages: [{ role: 'user', content: q.slice(0, 500) }] }) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) return { result: j.error || 'Could not do that' };
      if (j.tab) { try { window.dispatchEvent(new CustomEvent('ss-set-tab', { detail: j.tab })); } catch (e) { /* ignore */ } }
      if (j.issue) { try { window.dispatchEvent(new CustomEvent('ss-ai-fill', { detail: j.issue })); } catch (e) { /* ignore */ } }
      const ch = Array.isArray(j.choices) ? j.choices : [];
      if (j.open || ch.length) { setPick(-1); setMsgs((m) => [...m, { role: 'assistant', content: j.reply || '', open: j.open || null, choices: ch }]); }
      return { result: j.reply || '', options_shown_on_screen: ch.length > 0, open_button_shown: !!j.open, issue_filled: !!j.issue };
    } catch (e) { return { result: 'No connection' }; }
  };
  const startRt = async (stm, au) => {
    const r = R.current;
    const sres = await fetch('/api/guide/realtime', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ lang: r.lang, path: location.pathname }) });
    const sj = await sres.json().catch(() => ({}));
    if (!sres.ok || !sj.secret) throw new Error(sj.error || 'Live voice not available');
    const pc = new RTCPeerConnection();
    pc.ontrack = (e) => { try { au.removeAttribute('src'); au.srcObject = e.streams[0]; const p = au.play(); if (p && p.catch) p.catch(() => {}); } catch (x) { /* ignore */ } };
    stm.getTracks().forEach((t) => pc.addTrack(t, stm));
    const dc = pc.createDataChannel('oai-events');
    r.rt = { pc, dc, stm, au };
    dc.onopen = async () => { if (R.current.msgs.length) { try { let srv = null; try { const q = await fetch('/api/guide/chatlog?sid=' + encodeURIComponent(getSid()), { cache: 'no-store' }); if (q.ok) { const j = await q.json(); if (j && Array.isArray(j.lines)) srv = j.lines; } } catch (x) { srv = null; } const b = resumeBrief(srv); dc.send(JSON.stringify({ type: 'conversation.item.create', item: { type: 'message', role: 'system', content: [{ type: 'input_text', text: b.text }] } })); dc.send(JSON.stringify({ type: 'response.create', response: { instructions: RESUME_SAY } })); } catch (x) { /* ignore */ } return; } if (!R.current.msgs.length && !window.__ssNoIntro) { dc.send(JSON.stringify({ type: 'response.create', response: { instructions: 'Say this introduction now, word for word: ' + sj.intro + (sj.project ? ' Then, in one short sentence, tell the person that they are now in the project ' + sj.project + ' and ask if they want to go to another project of theirs.' : '') } })); } };
    r.respOn = false; r.needResp = false; r.pend = 0;
    dc.onmessage = async (e) => {
      let m; try { m = JSON.parse(e.data); } catch (x) { return; }
      if (m.type === 'response.created') r.respOn = true;
      else if (m.type === 'response.done') { r.respOn = false; if (r.needResp && !r.pend) { r.needResp = false; try { dc.send(JSON.stringify({ type: 'response.create' })); } catch (x) { /* ignore */ } } }
      { const T = r.tm || (r.tm = {}), now = Date.now();
        if (m.type === 'input_audio_buffer.speech_stopped') { T.stop = now; T.tools = 0; T.n = 0; T.first = 0; }
        else if (m.type === 'response.output_audio.delta' || m.type === 'response.audio.delta') { if (T.stop && !T.first) { T.first = now; setLat('\u23f1 ' + ((now - T.stop) / 1000).toFixed(1) + ' s from your last word to her voice' + (T.n ? ' \u00b7 ' + T.n + ' tool' + (T.n > 1 ? 's' : '') + ' (' + (T.tools / 1000).toFixed(1) + ' s)' : '')); } } }
      if (m.type === 'conversation.item.input_audio_transcription.completed' && m.transcript && String(m.transcript).trim()) { const tt = String(m.transcript); } if (m.type === 'conversation.item.input_audio_transcription.completed' && m.transcript && String(m.transcript).trim()) setMsgs((p) => [...p, { role: 'user', content: String(m.transcript).trim() }]);
      else if ((m.type === 'response.output_audio_transcript.done' || m.type === 'response.audio_transcript.done') && m.transcript) setMsgs((p) => [...p, { role: 'assistant', content: String(m.transcript) }]);
      else if (m.type === 'response.function_call_arguments.done') {
        let a = {}; try { a = JSON.parse(m.arguments || '{}'); } catch (x) { a = {}; }
        const t0 = Date.now();
        r.pend = (r.pend || 0) + 1;
        const out = await rtTool(m.name, a);
        { const T = r.tm || (r.tm = {}); T.tools = (T.tools || 0) + (Date.now() - t0); T.n = (T.n || 0) + 1; }
        try {
          dc.send(JSON.stringify({ type: 'conversation.item.create', item: { type: 'function_call_output', call_id: m.call_id, output: JSON.stringify(out) } }));
        } catch (x) { /* ignore */ }
        // ONE answer only: several tools in the same turn never start several voices; the answer starts once, after the current one has ended and every tool is back
        r.pend = Math.max(0, (r.pend || 1) - 1);
        if (!r.pend) { if (r.respOn) r.needResp = true; else { try { dc.send(JSON.stringify({ type: 'response.create' })); } catch (x) { /* ignore */ } } }
      }
    };
    { let last = ''; const push = () => { try { if (dc.readyState !== 'open') return; const now = liveState(); if (now === last) return; last = now; dc.send(JSON.stringify({ type: 'conversation.item.create', item: { type: 'message', role: 'system', content: [{ type: 'input_text', text: 'LIVE STATE: ' + now }] } })); } catch (x) { /* ignore */ } }; r.rt.st = setInterval(push, 1200); }
    dc.onclose = () => { const cur = R.current; if (cur.rt && cur.rt.dc === dc && cur.voice) { cur.rt = null; cur.voice = false; setVoice(false); } };
    const offer = await pc.createOffer(); await pc.setLocalDescription(offer);
    const res = await fetch('https://api.openai.com/v1/realtime/calls', { method: 'POST', body: offer.sdp, headers: { Authorization: 'Bearer ' + sj.secret, 'Content-Type': 'application/sdp' } });
    if (!res.ok) throw new Error('Live voice could not connect (' + res.status + ')');
    await pc.setRemoteDescription({ type: 'answer', sdp: await res.text() });
  };
  useEffect(() => { const h = () => bumpN((n) => n + 1); window.addEventListener('ss-news-added', h); return () => window.removeEventListener('ss-news-added', h); }, []);
  const tvRef = useRef(null);
  const toggleVoice = () => {
    const r = R.current;
    if (r.voice) { r.voice = false; setVoice(false); stopHear(); stopRt(); stopSv(true); try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) { /* ignore */ } r.speaking = false; return; }
    if (r.on === false) return;
    setErr('');
    if (r.svOk && !r.noRt && window.RTCPeerConnection && navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      r.voice = true; setVoice(true); r.sv = false;
      const au = new Audio();
      try { au.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAESsAACJWAAACABAAZGF0YQAAAAA='; const pr = au.play(); if (pr && pr.catch) pr.catch(() => {}); } catch (e) { /* ignore */ }
      navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } })
        .then((stm) => startRt(stm, au).catch((e) => { try { stm.getTracks().forEach((t) => t.stop()); } catch (x) { /* ignore */ } throw e; }))
        .catch((e) => { stopRt(); if (!LIVE_ONLY) r.noRt = true; r.voice = false; setVoice(false); setErr(String((e && e.message) || 'Live voice failed') + (LIVE_ONLY ? '. Tap the wave to try again.' : '. Tap the wave again to use the classic voice.')); });
      return;
    }
    if (LIVE_ONLY) { setErr('Live voice is not available on this phone. You can write.'); return; }
    if (r.svOk && navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder) {
      // server voice: unlock the sound player and open the microphone inside this tap
      r.voice = true; setVoice(true); r.sv = true;
      try { const a = r.audio || (r.audio = new Audio()); a.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAESsAACJWAAACABAAZGF0YQAAAAA='; const pr = a.play(); if (pr && pr.catch) pr.catch(() => {}); } catch (e) { /* ignore */ }
      try { const AC = window.AudioContext || window.webkitAudioContext; r.ctx = new AC(); if (r.ctx.resume) r.ctx.resume(); } catch (e) { /* ignore */ }
      navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }).then((stm) => { r.stream = stm; if (r.voice) { if (!r.msgs.length && INTRO[r.lang]) { setMsgs([{ role: 'assistant', content: INTRO[r.lang] }]); svSpeak(INTRO[r.lang]); } else svListen(); } else stm.getTracks().forEach((t) => t.stop()); }).catch((e) => { r.voice = false; setVoice(false); r.sv = false; setErr('The phone did not give the microphone (' + (e && e.name ? e.name : 'blocked') + ').'); });
      return;
    }
    r.sv = false;
    if (!SR()) { setErr('This phone cannot listen in the browser. You can write.'); return; }
    r.voice = true; setVoice(true);
    try { const ss = window.speechSynthesis; if (ss) { ss.cancel(); ss.getVoices(); } } catch (e) { /* ignore */ }
    startHear();
  };
  useEffect(() => {
    setLang(pickLang());
    try {
      const sw = takeSwitch(pickLang());   // the project was just switched: carry the AI tab and the conversation over
      if (sw) { try { localStorage.setItem(chatKey(), JSON.stringify({ open: sw.open, msgs: sw.msgs })); } catch (e) { /* ignore */ } }
      const v = JSON.parse(localStorage.getItem(chatKey()) || 'null');
      if (v && Array.isArray(v.msgs)) { R.current.logged = v.msgs.slice(-20).length; const d0 = [...v.msgs].reverse().find((m) => m.draft); if (d0) R.current.dlog = JSON.stringify(d0.draft); setMsgs(v.msgs.slice(-20)); }
      if (v && v.open) { R.current.open = true; setOpen(true); fetch('/api/guide', { cache: 'no-store' }).then((x) => (x.ok ? x.json() : null)).then((j) => { if (j) { setSt(j); R.current.on = j.on; R.current.svOk = !!j.voice; } }).catch(() => {}); }
    } catch (e) { /* ignore */ }
    const f = () => {
      const r = R.current;
      if (r.open) { close(); return; }
      r.open = true; setOpen(true); setSize('norm');
      try { const ss = window.speechSynthesis; if (ss) { ss.cancel(); ss.getVoices(); } } catch (e) { /* ignore */ }
      fetch('/api/guide', { cache: 'no-store' }).then((x) => (x.ok ? x.json() : null)).then((j) => { if (j) { setSt(j); R.current.on = j.on; R.current.svOk = !!j.voice; if (j.on === false) { stopHear(); stopSv(true); R.current.voice = false; setVoice(false); } else if (R.current.auto) { R.current.auto = false; if (tvRef.current && !R.current.voice) tvRef.current(); } } }).catch(() => {});
    };
    window.addEventListener('ss-guide', f);
    const dv = () => { const r = R.current; if (r.voice) { if (tvRef.current) tvRef.current(); return; } r.auto = true; if (!r.open) f(); else { r.auto = false; if (tvRef.current) tvRef.current(); } };   // two quick taps on the Sina button switch the voice talk on or off; the chat page is not shown
    window.addEventListener('ss-sina-voice', dv);
    return () => { window.removeEventListener('ss-guide', f); window.removeEventListener('ss-sina-voice', dv); stopHear(); stopRt(); stopSv(true); };
  }, []);
  useEffect(() => { try { localStorage.setItem(chatKey(), JSON.stringify({ open, msgs: msgs.slice(-20) })); } catch (e) { /* ignore */ } }, [open, msgs]);
  const [bot, setBot] = useState(0);
  useEffect(() => {
    if (!open) return undefined;
    const m = () => { const b = document.querySelector('.ms-bot'); if (b && getComputedStyle(b).display !== 'none') { const t = b.getBoundingClientRect().top; setBot(Math.max(0, Math.round(window.innerHeight - t + 6))); } else setBot(0); };
    m(); const t1 = setTimeout(m, 80), t2 = setTimeout(m, 400);
    window.addEventListener('resize', m);
    return () => { clearTimeout(t1); clearTimeout(t2); window.removeEventListener('resize', m); };
  }, [open]);
  useEffect(() => { document.body.classList.toggle('ss-guide-open', open); document.body.classList.toggle('ss-guide-live', open && voice); return () => { document.body.classList.remove('ss-guide-open'); document.body.classList.remove('ss-guide-live'); }; }, [open, voice]);
  // lets the AI sphere (AI tab) show whether Sina is listening or talking: body[data-sina] = 'listen' | 'speak' | none
  useEffect(() => {
    if (!open) { delete document.body.dataset.sina; return undefined; }
    const t = setInterval(() => { const r = R.current, v = r.speaking ? 'speak' : (r.hearing || r.mr) ? 'listen' : ''; if (v) { if (document.body.dataset.sina !== v) document.body.dataset.sina = v; } else if (document.body.dataset.sina) delete document.body.dataset.sina; }, 150);
    return () => { clearInterval(t); delete document.body.dataset.sina; };
  }, [open]);
  useEffect(() => { if (end.current) end.current.scrollIntoView({ block: 'end' }); }, [msgs, busy, open]);
  if (!open) return null;
  const flip = async () => {
    const r = await fetch('/api/guide', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ toggle: !(st && st.on) }) });
    const j = await r.json().catch(() => ({}));
    if (r.ok) { setSt((s) => ({ ...s, on: j.on })); R.current.on = j.on; if (!j.on) { stopHear(); stopSv(true); R.current.voice = false; setVoice(false); } } else setErr(j.error || 'Could not change');
  };
  const chLang = (l) => { setLang(l); R.current.lang = l; setMsgs([]); R.current.msgs = []; setErr(''); try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) { /* ignore */ } R.current.speaking = false; if (R.current.sv) { stopSv(false); if (R.current.voice) setTimeout(svListen, 250); } try { localStorage.setItem('sina-lang', l); } catch (e) { /* ignore */ } stopHear(); if (R.current.voice && !R.current.sv) setTimeout(startHear, 200); };
  tvRef.current = toggleVoice;
  return (
    <div className="sina-wrap" style={{ position: 'fixed', left: 0, right: 0, bottom: bot ? bot : 'calc(var(--ms-sm, 44px) + 28px + env(safe-area-inset-bottom))', zIndex: 2000, pointerEvents: 'none' }}>
      <div className="sina-box" data-size={size} style={{ pointerEvents: 'auto', width: '100%', maxWidth: 'none', background: '#fff', borderRadius: 0, display: 'flex', flexDirection: 'column', height: size === 'min' ? 'auto' : size === 'max' ? '40vh' : '30vh', minHeight: size === 'min' ? 0 : size === 'max' ? 260 : 190, border: '1px solid #e5e2d8', borderLeft: 0, borderRight: 0, boxShadow: '0 -6px 24px rgba(20,20,19,.14)', margin: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', padding: '10px 14px', borderBottom: '1px solid #efece3', gap: 8 }}>
          <b style={{ fontSize: 15 }}>Sina</b>
          <span style={{ fontSize: 12, color: hear ? '#1e7a46' : '#8a877b' }}>{hear ? 'listening…' : ''}</span>
          <span style={{ flex: 1 }} />
          <select value={lang} onChange={(e) => chLang(e.target.value)} aria-label="Language" style={{ fontSize: 12, border: '1px solid #e5e2d8', borderRadius: 8, padding: '3px 4px', background: '#fff' }}>
            <option value="en">EN</option><option value="fa">FA</option><option value="es">ES</option><option value="zh">ZH</option>
          </select>
          <button type="button" onClick={clearChat} disabled={!msgs.length} style={{ fontSize: 12, border: '1px solid #e5e2d8', background: '#fff', borderRadius: 8, padding: '4px 9px', cursor: msgs.length ? 'pointer' : 'default', opacity: msgs.length ? 1 : 0.5 }}>Clear</button>
          {st && st.admin && <button type="button" onClick={flip} style={{ fontSize: 12, border: '1px solid #e5e2d8', background: '#fff', borderRadius: 8, padding: '4px 9px', cursor: 'pointer' }}>{st.on ? 'Turn off' : 'Turn on'}</button>}
          <button type="button" onClick={() => setSize(size === 'min' ? 'norm' : 'min')} aria-label="Minimize" title="Minimize" style={{ border: 0, background: 'none', width: 28, height: 28, cursor: 'pointer', color: '#6b675c', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M2 11h10" /></svg></button>
          <button type="button" onClick={() => setSize(size === 'norm' ? 'max' : 'norm')} aria-label={size === 'max' ? 'Restore' : 'Maximize'} title={size === 'max' ? 'Restore' : 'Maximize'} style={{ border: 0, background: 'none', width: 28, height: 28, cursor: 'pointer', color: '#6b675c', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{size === 'max' ? <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><rect x="2.5" y="4.5" width="7" height="7" rx="1" /><path d="M4.5 4.5V3a1 1 0 0 1 1-1H11a1 1 0 0 1 1 1v5.5a1 1 0 0 1-1 1H9.5" /></svg> : <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><rect x="2.5" y="2.5" width="9" height="9" rx="1" /></svg>}</button>
          <button type="button" onClick={close} aria-label="Close" style={{ border: 0, background: 'none', fontSize: 22, lineHeight: 1, cursor: 'pointer', color: '#6b675c' }}>{'×'}</button>
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: '12px 14px', display: size === 'min' ? 'none' : undefined }}>
          {st && st.on === false && <div style={{ fontSize: 13.5, color: '#6b675c' }}>Sina is switched off.{st.admin ? ' Tap "Turn on" above to use it (it uses tokens).' : ' An admin can turn it on.'}</div>}
          {st && st.on && !msgs.length && <div style={{ fontSize: 13.5, color: '#6b675c' }}>Speak or write, for example: I want to log an issue in Mechanical Room.</div>}
          {msgs.map((m, i) => m.draft ? (
            <div key={i} style={{ border: '1.5px solid #7F5AF0', borderRadius: 12, padding: '9px 11px', marginBottom: 8, background: '#fff', maxWidth: '94%' }}>
              <div style={{ fontSize: 11, fontWeight: 500, marginBottom: 4, background: 'linear-gradient(90deg,#7F5AF0,#3B82F6)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent', width: 'fit-content' }}>Sina AI · new issue</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 6 }}>
                <b style={{ fontSize: 14 }}>{m.draft.no || 'ISS-new'}</b>
                <span style={{ fontSize: 11.5, fontWeight: 700, color: '#c0392b' }}>{(m.draft.status || 'Open').toUpperCase()}</span>
                <span style={{ fontSize: 11, color: '#8a8576' }}>{m.draft.saved ? 'Saved' : 'Step ' + stepNo(m.draft) + ' of 9'}</span>
                <span style={{ fontSize: 11.5, fontWeight: 700, color: m.draft.priority === 'critical' ? '#fff' : '#141413', background: m.draft.priority === 'critical' ? '#c0392b' : m.draft.priority ? '#e0b422' : '#eee', borderRadius: 10, padding: '2px 9px' }}>{m.draft.priority === 'critical' ? 'CRITICAL' : m.draft.priority ? 'NON-CRITICAL' : 'importance: asking'}</span>
              </div>
              <div style={{ fontSize: 13, marginBottom: 4 }}><span style={{ color: '#8a877b' }}>Element </span>{m.draft.element || <i style={{ color: '#8a877b' }}>not set yet (tap the part, then Copy)</i>}</div>
              <div style={{ fontSize: 13.5, whiteSpace: 'pre-wrap', background: '#fbeedb', borderRadius: 8, padding: '6px 8px', minHeight: 24 }}>{m.draft.text || <i style={{ color: '#8a877b' }}>issue text: not written yet</i>}</div>
              {i === msgs.length - 1 || msgs.slice(i + 1).every((x) => !x.draft) ? <button type="button" onClick={() => { R.current.draft = R.current.draft || { ...m.draft }; toCard(); }} disabled={!m.draft.text} style={{ marginTop: 8, width: '100%', border: 0, borderRadius: 9, padding: '8px 10px', background: m.draft.text ? 'linear-gradient(135deg,#7F5AF0,#3B82F6)' : '#d9d6cb', color: '#fff', fontSize: 14, cursor: m.draft.text ? 'pointer' : 'default' }}>Transfer to card</button> : null}
            </div>
          ) : (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: m.role === 'user' ? 'flex-end' : 'flex-start', marginBottom: 8 }}>
              {m.role === 'user' ? <div style={{ fontSize: 11, fontWeight: 500, color: '#6b675c', textAlign: 'right', marginBottom: 2 }}>{(st && st.name) || 'You'}</div> : <div style={{ fontSize: 11, fontWeight: 500, marginBottom: 2, background: 'linear-gradient(90deg,#7F5AF0,#3B82F6)', WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent', width: 'fit-content' }}>Sina AI</div>}
              <div style={{ maxWidth: '85%', background: m.role === 'user' ? '#f4f3ee' : '#fff', border: m.role === 'user' ? '0' : '1.5px solid #7F5AF0', borderRadius: 12, padding: '8px 11px', fontSize: 14, whiteSpace: 'pre-wrap' }}>
                {elLinks(m.content, 'cm' + i)}
                {m.open && <a href={'/j/' + encodeURIComponent(m.open)} onClick={(e) => { e.preventDefault(); markSwitch(encodeURIComponent(m.open)); window.location.assign('/j/' + encodeURIComponent(m.open)); }} style={{ display: 'block', marginTop: 8, textAlign: 'center', background: '#D97757', color: '#fff', borderRadius: 8, padding: '7px 10px', textDecoration: 'none', fontSize: 13.5 }}>Open {m.open}</a>}
                {m.choices && m.choices.length > 0 && i === msgs.length - 1 && !busy && (
                  <div style={{ marginTop: 8 }}>
                    {m.choices.map((c, k) => (
                      <button key={k} type="button" onClick={() => setPick(k)} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, width: '100%', textAlign: 'left', border: '1.5px solid ' + (pick === k ? '#7F5AF0' : '#e5e2d8'), background: pick === k ? '#F0EBFF' : '#fff', color: pick === k ? '#4B2FB5' : 'inherit', borderRadius: 10, padding: '7px 9px', marginBottom: 6, cursor: 'pointer', fontSize: 14 }}>
                        <span style={{ flex: 'none', width: 18, height: 18, borderRadius: 5, border: '1.5px solid ' + (pick === k ? '#7F5AF0' : '#b9b5a8'), background: pick === k ? '#7F5AF0' : '#fff', color: '#fff', fontSize: 12, lineHeight: '15px', textAlign: 'center' }}>{pick === k ? '\u2713' : ''}</span>
                        <span><b style={{ fontWeight: 600 }}>{c.label}</b>{c.note ? <span style={{ display: 'block', fontSize: 12.5, opacity: 0.75 }}>{c.note}</span> : null}</span>
                      </button>
                    ))}
                    <button type="button" onClick={() => { const c = m.choices[pick]; if (c) send(c.label + (c.note ? ' (' + c.note + ')' : '')); }} style={{ width: '100%', border: 0, borderRadius: 9, padding: '8px 10px', background: pick >= 0 ? 'linear-gradient(135deg,#7F5AF0,#3B82F6)' : '#d9d6cb', color: '#fff', fontSize: 14, cursor: 'pointer' }}>Enter {'\u21b5'}</button>
                  </div>
                )}
              </div>
            </div>
          ))}
          {busy && <div style={{ fontSize: 13, color: '#8a877b' }}>Thinking{'…'}</div>}
          {err && <div style={{ fontSize: 13, color: '#b3261e' }}>{err}</div>}
          {st && st.admin && voice && lat && <div style={{ fontSize: 12, color: '#8a867a' }}>{lat}</div>}
          <div ref={end} />
        </div>
        {(!st || st.on) && (
          <div className="sina-in" style={{ display: size === 'min' ? 'none' : 'flex', alignItems: 'center', gap: 8, margin: '8px 10px 10px', background: '#f4f3ee', borderRadius: 22, padding: '5px 6px 5px 10px' }}>
            <button type="button" aria-label="Add file" onClick={() => setErr('Files and photos are coming soon.')} style={{ border: 0, background: 'none', fontSize: 24, lineHeight: 1, cursor: 'pointer', color: '#6b675c', padding: 0 }}>+</button>
            <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { const lm = msgs[msgs.length - 1]; if (!text.trim() && pick >= 0 && lm && lm.choices && lm.choices[pick]) send(lm.choices[pick].label + (lm.choices[pick].note ? ' (' + lm.choices[pick].note + ')' : '')); else send(text); } }} placeholder="Write to Sina" maxLength={500} style={{ flex: 1, minWidth: 0, border: 0, background: 'transparent', outline: 'none', padding: '6px 2px', fontSize: 16 }} />
            {text.trim() ? (
              <button type="button" aria-label="Send" onClick={() => send(text)} disabled={busy} style={{ width: 34, height: 34, border: 0, borderRadius: '50%', background: 'linear-gradient(135deg,#7F5AF0,#3B82F6)', color: '#fff', fontSize: 18, cursor: 'pointer', flex: 'none' }}>{'\u2191'}</button>
            ) : (
              <button type="button" aria-label={voice ? 'Stop voice' : 'Start voice'} onClick={toggleVoice} className={voice ? 'sina-wave on' : 'sina-wave'} style={{ width: 34, height: 34, border: 0, borderRadius: '50%', background: 'linear-gradient(135deg,#7F5AF0,#3B82F6)', cursor: 'pointer', flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2, padding: 0 }}><b /><b /><b /><b /></button>
            )}
          </div>
        )}
        {size !== 'min' && (
          <div style={{ margin: '0 10px 10px' }}>
            <button type="button" onClick={() => setLib(!lib)} style={{ width: '100%', display: 'flex', justifyContent: 'space-between', border: '1px solid #e5e2d8', background: '#fff', borderRadius: 10, padding: '7px 10px', fontSize: 13, cursor: 'pointer' }}><span>Library</span><span>{lib ? '▴' : '▾'}</span></button>
            {lib && (
              <div style={{ maxHeight: 180, overflowY: 'auto', border: '1px solid #e5e2d8', borderTop: 0, borderRadius: '0 0 10px 10px', padding: '2px 10px', fontSize: 12.5 }}>
                {LIB.map((it) => (
                  <div key={it.key} style={{ padding: '6px 0', borderBottom: '1px solid #f0eee6' }}>
                    <b style={{ fontWeight: 600 }}>{it.name}</b>{!it.ready && <span style={{ color: '#8a877b' }}> · soon</span>}
                    <div style={{ color: '#6b675c' }}>{it.words.join(' · ')}</div>
                  </div>
                ))}
              </div>
            )}
            <button type="button" onClick={() => setPh(!ph)} style={{ width: '100%', marginTop: 8, display: 'flex', justifyContent: 'space-between', border: '1px solid #e5e2d8', background: '#fff', borderRadius: 10, padding: '7px 10px', fontSize: 13, cursor: 'pointer' }}><span>Phrases</span><span>{ph ? '▴' : '▾'}</span></button>
            {ph && (
              <div style={{ maxHeight: 220, overflowY: 'auto', border: '1px solid #e5e2d8', borderTop: 0, borderRadius: '0 0 10px 10px', padding: '2px 10px', fontSize: 12.5 }}>
                {VOICE_KEYS.map((k) => { const p = phrasesOf(k); return (
                  <div key={k} style={{ padding: '6px 0', borderBottom: '1px solid #f0eee6' }}>
                    <b style={{ fontWeight: 600 }}>{nameOf(k)}</b> <span style={{ color: '#8a877b' }}>· {p.fa.length + p.en.length}</span>
                    <div style={{ color: '#6b675c' }}>{p.fa.join(' | ')}</div><div style={{ color: '#6b675c' }}>{p.en.join(' | ')}</div>
                  </div>
                ); })}
                <div style={{ padding: '6px 0' }}>
                  <b style={{ fontWeight: 600 }}>News</b>
                  {Object.keys(NEWS).map((k) => <div key={k} style={{ color: '#6b675c' }}>{k}: {NEWS[k].fa.join(' | ')} / {NEWS[k].en.join(' | ')}</div>)}
                </div>
              </div>
            )}
            <button type="button" onClick={() => setNw(!nw)} style={{ width: '100%', marginTop: 8, display: 'flex', justifyContent: 'space-between', border: '1px solid #e5e2d8', background: '#fff', borderRadius: 10, padding: '7px 10px', fontSize: 13, cursor: 'pointer' }}><span>News</span><span>{getNews(jobOf()).length} {nw ? '▴' : '▾'}</span></button>
            {nw && (
              <div style={{ maxHeight: 200, overflowY: 'auto', border: '1px solid #e5e2d8', borderTop: 0, borderRadius: '0 0 10px 10px', padding: '2px 10px', fontSize: 12.5 }}>
                <div style={{ color: '#8a877b', padding: '6px 0' }}>Kept 24 hours, then erased.</div>
                {getNews(jobOf()).length === 0 ? <div style={{ color: '#6b675c', padding: '4px 0 8px' }}>No news yet.</div> : getNews(jobOf()).slice().reverse().map((x) => (
                  <div key={x.id} style={{ padding: '6px 0', borderBottom: '1px solid #f0eee6' }}>{x.text}<span style={{ color: '#8a877b' }}> · {hoursLeft(x)}h left</span></div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
