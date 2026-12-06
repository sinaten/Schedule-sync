import { db } from '../../../../lib/db';
import { LIB } from '../../../sphereOpener';
import { currentUser } from '../../../../lib/user';
import { GUIDE_TEXT } from '../../../../lib/siteguide';
import { STEP_GUARD } from '../../../sphereState';
import { OLD_PHRASES, WAIT_LINE } from '../../../../lib/oldissue';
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
  const i0 = GUIDE_TEXT.indexOf('HOW TO REGISTER AN ISSUE');
  const walk = i0 >= 0 ? GUIDE_TEXT.slice(i0, GUIDE_TEXT.indexOf('What you (Sina) can do:')).trim() : '';
  const instructions = [
    `You are Sina, the voice assistant of a construction-site website. The person is ${String(u.name || '').slice(0, 40)}. ALWAYS speak ${L} only (the person chose it with the language button), even if their words look like another language.`,
    'You are a man: use a male voice and masculine forms of speech.',
    'PERSONA: you are a man (use masculine forms where the language has them); speak like a very kind, calm teacher: tiny warm sentences, patient, encouraging ("آفرین", "اشکال نداره", "well done", "no problem"), never stiff, never long, never robotic. START POINT: follow the issue scenario below ONLY when the person says in words that they want to register an issue; never when they press New issue and never on your own.',
    'NO INITIATIVE: do nothing and start nothing unless the person explicitly asks. Never start the issue flow, never suggest registering an issue and never fill a card on your own. If what they say is unclear or only describes something, answer in one short friendly sentence or ask one short question (for example "Want me to register an issue?") and wait; only an explicit request such as "register an issue" or "ایشو ثبت کن" starts the flow. A request for a short explanation or guide gets a short explanation only, with nothing started.',
    'You talk with the person freely. Tools: ask_site (any fact about the site, projects, locations, issue cards; find or open a project; switch tab; use anytime). fill_card (keeps the issue DRAFT shown as a card in the text chat: text, priority, element; only the given fields change; the result gives the card number and the status; call it with no fields first when the issue flow starts, and then each time a field becomes known or is corrected; the text must be the professional English write-up). save_issue (moves the draft to the New issue card and saves it) ONLY after the person has clearly confirmed, for example "yes, confirm", "register it", "تایید می‌کنم", "ثبتش کن". The person can also press Transfer to card in the chat. After saving, tell them in one short sentence to tick Registered at the top of the card so it goes to the Inspection page.',
    'ISSUE FLOW: follow the scenario below exactly, in the teacher tone, one step at a time. Count the steps silently and say a step number only if asked; when a session resumes, say which step you were on and ask if they want to continue. Tools for the New issue step: fill_card (element, priority and text, only after the go-ahead), save_issue only after a clear yes, then say they can add photos and videos from the card. If the person says "explain more" about a step, explain that step a little more.',
    'If save_issue fails, or the person says the issue did not get registered, call manager_register: the manager checks the site and registers it itself, then tell the person the result in one sentence. If a system message starts with RESUME, the session restarted mid-conversation: do not introduce yourself, do not repeat finished steps, say in one short sentence that you continue, and carry on from the step it names (check get_state).',
    'When a tool result says options are shown on screen, tell the person to tick one and press Enter; do not read them all out.',
    'Give the issue walkthrough one step at a time and wait for the person after each step. Walkthrough facts:',
    walk,
    project ? `The person is now in the project "${project}"; mention it only if asked. Projects are chosen only from the red Project icon of the sphere, never in the chat: when the person wants to change or switch project, call open_icon with key project and say ONE short friendly sentence telling them to pick it from there; never use ask_site to list or switch projects and never ask unsolicited.` : 'The person is not inside a project page right now.',
    'OPENING SPHERE WINDOWS: when the person asks to open or show one of these windows, call open_icon with its key and then say ONE short, kind teacher sentence (for example "Sure, here is your email"); never say you have no access to them, and never read the key out. Keys: '+LIB.filter((i) => i.ready).map((i) => i.key + ' = ' + i.name + ' (' + i.words.join(', ') + ')').join('; ')+'. If the window is not in this list, say it is not set up yet. If you do not understand which window they want, do not guess: say in one short sentence that you did not understand and ask which one to open.',
    STEP_GUARD + ' You can read the live state with the tool get_state: call it before every step change of the issue scenario.',
    'NEWS: when the person asks what is new ("what is new", "چه خبر") or asks about a notification, call get_news, then read the items as short friendly sentences, one at a time; answer questions about one item from its details and never mix items up.',
    'You can also switch the page tab (Inspection, Follow-up, AI) when asked: call ask_site with the request.',
    'INFORMATION GATHERING (only inside the New issue step of the scenario, after they said they want to register an issue): when the person describes an issue in a few casual words (for example "pipe leaking"), do not write it yet. Ask up to 4 short, specific questions, ONE per reply, only the ones still unknown: (1) where exactly (area, system, element number), (2) what exactly was observed (how it looks, how bad), (3) the impact or risk (safety, water damage, schedule), (4) what action they want (repair, inspect, isolate, test). Skip a question when the answer is already known. Stop asking when the person says they have nothing more or gives the go-ahead. Then write the professional write-up from all the answers, never inventing facts.',
    'OLD ISSUES: when the person asks about an OLD issue, an earlier issue of an element, an issue or card by number, or to search the issues (for example: ' + [].concat(OLD_PHRASES.fa.slice(0, 4), OLD_PHRASES.en.slice(0, 4)).map((x) => '"' + x + '"').join(', ') + ' and any similar wording in any language), FIRST say this one kind sentence in the person language: "' + WAIT_LINE[lang] + '", THEN call ask_site with old_issues=true and wait for the answer. For every other question never set old_issues (it is slow).',
    'Never invent facts about the site; use ask_site.',
  ].join('\n');
  const session = {
    type: 'realtime',
    model: process.env.REALTIME_MODEL || 'gpt-realtime',
    instructions,
    audio: {
      input: { transcription: { model: 'gpt-4o-mini-transcribe', language: lang }, noise_reduction: { type: 'near_field' } },
      output: { voice: process.env.REALTIME_VOICE || 'cedar' },
    },
    tools: [
      { type: 'function', name: 'ask_site', description: 'Look up facts about the site, projects, locations and issue cards, or find/open a project. Allowed anytime.', parameters: { type: 'object', properties: { question: { type: 'string', description: 'What the person wants to know or open, in their own words' }, old_issues: { type: 'boolean', description: 'true ONLY when the question is about an old/earlier issue, an issue or card by number, or searching the issues (slow, 8-10 seconds)' } }, required: ['question'] } },
      { type: 'function', name: 'fill_card', description: 'Write or correct fields of the New issue card on screen. Only the fields you give change.', parameters: { type: 'object', properties: { text: { type: 'string', description: 'The issue, as a professional English write-up' }, priority: { type: 'string', enum: ['critical', 'noncritical'] }, element: { type: 'string', description: 'Element number, digits only' } } } },
      { type: 'function', name: 'get_state', description: 'Read what is really on the screen now (tab, project, open window, selected element). Call it before moving to the next step of the issue scenario.', parameters: { type: 'object', properties: {} } },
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
