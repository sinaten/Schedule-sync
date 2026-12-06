import { db } from '../../../../lib/db';
import { LIB } from '../../../sphereOpener';
import { currentUser } from '../../../../lib/user';
import { buildVoiceInstructions } from '../../../../lib/voiceprompt';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;
// Live voice: gives the browser a short-lived key so it can talk to OpenAI Realtime directly (WebRTC).
// Needs OPENAI_API_KEY in Vercel; Sina must be on. 8 live sessions per hour per person. The real work still goes through /api/guide (Claude).
const hits = new Map();
const LANGNAME = { en: 'English', fa: 'Persian (Farsi)', es: 'Spanish', zh: 'Chinese' };
const INTRO = {
  fa: 'سلام! من سینا هستم، دستیار هوش مصنوعی تو. هر کاری بخواهی قدم به قدم کنارت هستم. فقط بگو چه کاری داری، من توضیح می‌دهم و راهنمایی می‌کنم. وقتی همه چیز آماده شد، از تو تأیید می‌گیرم و بعد ثبتش می‌کنم.',
  en: "Hi! I'm Sina, your AI assistant. I'm with you step by step in whatever you need. Just tell me what you want to do and I'll explain and guide you. When everything is ready I'll ask for your confirmation and then register it.",
  es: '¡Hola! Soy Sina, tu asistente de IA. Te acompaño paso a paso en lo que necesites. Cuéntame qué quieres hacer y te explico y te guío. Cuando todo esté listo, te pido confirmación y lo registro.',
  zh: '你好！我是Sina，你的AI助手。无论你要做什么，我都会一步一步陪着你。告诉我你想做什么，我来讲解和引导。一切准备好后，我会请你确认，然后帮你登记。',
};
export async function POST(req) {
  const u = await currentUser();
  if (!u) return Response.json({ error: 'Sign in' }, { status: 401 });
  const key = process.env.OPENAI_API_KEY;
  if (!key) return Response.json({ error: 'novoicekey' }, { status: 501 });
  const sql = await db();
  const [r] = await sql`select value from settings where key = 'guideagent'`;
  if (!(r && r.value && r.value.on === true)) return Response.json({ error: 'off' }, { status: 409 });
  const now = Date.now();
  const h = (hits.get(u.name) || []).filter((t) => now - t < 3600000);
  if (h.length >= 8) return Response.json({ error: 'Too many live sessions this hour.' }, { status: 429 });
  h.push(now); hits.set(u.name, h);
  const b = await req.json().catch(() => ({}));
  const lang = LANGNAME[b.lang] ? b.lang : 'en';
  const L = LANGNAME[lang];
  let project = ''; try { const m = /^\/j\/([^/]+)/.exec(String(b.path || '')); if (m) project = decodeURIComponent(m[1]).slice(0, 80); } catch (e) { project = ''; }
  const instructions = buildVoiceInstructions({ name: u.name, lang, project });
  const session = {
    type: 'realtime',
    model: process.env.REALTIME_MODEL || 'gpt-realtime',
    instructions,
    audio: {
      input: { transcription: { model: 'gpt-4o-mini-transcribe', language: lang }, noise_reduction: { type: 'near_field' }, turn_detection: { type: 'server_vad', threshold: 0.5, prefix_padding_ms: 300, silence_duration_ms: 450, create_response: true, interrupt_response: true } },
      output: { voice: process.env.REALTIME_VOICE || 'cedar' },
    },
    tools: [
      { type: 'function', name: 'ask_site', description: 'Look up facts about the site, projects, locations and issue cards, or find/open a project. Allowed anytime.', parameters: { type: 'object', properties: { question: { type: 'string', description: 'What the person wants to know or open, in their own words' }, old_issues: { type: 'boolean', description: 'true ONLY when the question is about an old/earlier issue, an issue or card by number, or searching the issues (slow, 8-10 seconds)' } }, required: ['question'] } },
      { type: 'function', name: 'fill_card', description: 'Write or correct fields of the New issue card on screen. Only the fields you give change.', parameters: { type: 'object', properties: { text: { type: 'string', description: 'The issue, as a professional English write-up' }, priority: { type: 'string', enum: ['critical', 'noncritical'] }, element: { type: 'string', description: 'Element number, digits only' } } } },
      { type: 'function', name: 'get_state', description: 'Read what is really on the screen now (tab, project, open window, selected element). The latest LIVE STATE already arrives by itself as a system message; call this only if you are unsure.', parameters: { type: 'object', properties: {} } },
      { type: 'function', name: 'get_news', description: 'Get the notifications of the last 24 hours (emails, parcels and so on) with details. Call it when the person asks what is new or about one notification.', parameters: { type: 'object', properties: {} } },
      { type: 'function', name: 'open_icon', description: 'Open a window of the sphere on the screen (weather, email, parcels, model and so on). Use it whenever the person asks to open or show one.', parameters: { type: 'object', properties: { key: { type: 'string', enum: LIB.filter((i) => i.ready).map((i) => i.key) } }, required: ['key'] } },
      { type: 'function', name: 'save_issue', description: 'Save the New issue card. ONLY after the person clearly confirmed.', parameters: { type: 'object', properties: {} } },
      { type: 'function', name: 'manager_register', description: 'Ask the manager to check that the issue is really registered, and to register it itself if it is not. Use it when the person says the issue was not saved or not registered, or when save_issue failed.', parameters: { type: 'object', properties: {} } },
    ],
  };
  let res;
  try { res = await fetch('https://api.openai.com/v1/realtime/client_secrets', { method: 'POST', headers: { authorization: 'Bearer ' + key, 'content-type': 'application/json' }, body: JSON.stringify({ session }) }); } catch (e) { return Response.json({ error: 'No connection to OpenAI' }, { status: 502 }); }
  if (!res.ok) return Response.json({ error: 'Live voice not available (' + res.status + ')' }, { status: 502 });
  const j = await res.json().catch(() => ({}));
  const secret = j && (j.value || (j.client_secret && j.client_secret.value));
  if (!secret) return Response.json({ error: 'Live voice not available' }, { status: 502 });
  return Response.json({ secret, intro: INTRO[lang], project });
}
