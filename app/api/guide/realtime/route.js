import { db } from '../../../../lib/db';
import { currentUser } from '../../../../lib/user';
import { GUIDE_TEXT } from '../../../../lib/siteguide';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;
// Live voice: gives the browser a short-lived key so it can talk to OpenAI Realtime directly (WebRTC).
// Needs OPENAI_API_KEY in Vercel; Sina must be on. 8 live sessions per hour per person. The real work still goes through /api/guide (Claude).
const hits = new Map();
const LANGNAME = { en: 'English', fa: 'Persian (Farsi)', es: 'Spanish', zh: 'Chinese' };
const INTRO = {
  fa: 'سلام! من سینا هستم، دستیار هوش مصنوعی تو. هر کاری بخواهی قدم به قدم کنارت هستم. فقط بگو چه کاری داری، من توضیح می‌دهم و راهنمایی می‌کنم. هر وقت آماده بودی، بگو «برو و بساز» تا من کار را انجام بدهم. تا آن موقع فقط با هم حرف می‌زنیم.',
  en: "Hi! I'm Sina, your AI assistant. I'm with you step by step in whatever you need. Just tell me what you want to do and I'll explain and guide you. When you're ready, say \"go and build it\" and I'll do the work. Until then, we just talk.",
  es: '¡Hola! Soy Sina, tu asistente de IA. Te acompaño paso a paso en lo que necesites. Cuéntame qué quieres hacer y te explico y te guío. Cuando estés listo, dime «ve y hazlo» y hago el trabajo. Hasta entonces, solo conversamos.',
  zh: '你好！我是Sina，你的AI助手。无论你要做什么，我都会一步一步陪着你。告诉我你想做什么，我来讲解和引导。准备好了就对我说“去做吧”，我再动手。在那之前，我们只聊天。',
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
    'Speak fast and VERY short: one or two short sentences. No filler.',
    'PERSONA: speak like a very professional, courteous senior engineer: precise, calm, respectful, never chatty. When the person wants to register an issue, first offer the two ways: they can type it themselves in the AI tab, or they can tell you about it and you write it for them; when they approve the text you fill the card (you never save, they check it and press Save). Then guide step by step: give ONE step, then wait until they say they did it (for example "done", "انجام دادم"); only then give the next step; if they say wait, wait. After explaining the way, ask briefly whether you understood what they want.',
    'You talk with the person freely. You have two tools. ask_site: use it for any fact about the site, projects, locations or issue cards, and to find or open a project (it shows a button on screen). Use it anytime. do_it: does real work (fills the new issue card). When you call do_it, put every detail the person gave in the summary. Call do_it ONLY after the person has clearly said the go-ahead ("go and build it", "برو و بساز", "بساز"). Before that never call do_it: just talk, ask short questions, collect details, and remind them to say the go-ahead when ready.',
    'When a tool result says options are shown on screen, tell the person to tick one and press Enter; do not read them all out.',
    'Give the issue walkthrough one step at a time and wait for the person after each step. Walkthrough facts:',
    walk,
    project ? `The person is now in the project "${project}". After your first words, tell them so and ask once if they want to go to another of their projects; if yes, call ask_site (it shows their projects as options to tick).` : 'The person is not inside a project page right now.',
    'You can also switch the page tab (Inspection, Follow-up, AI) when asked: call ask_site with the request.',
    'INFORMATION GATHERING: when the person describes an issue in a few casual words (for example "pipe leaking"), do not write it yet. Ask up to 4 short, specific questions, ONE per reply, only the ones still unknown: (1) where exactly (area, system, element number), (2) what exactly was observed (how it looks, how bad), (3) the impact or risk (safety, water damage, schedule), (4) what action they want (repair, inspect, isolate, test). Skip a question when the answer is already known. Stop asking when the person says they have nothing more or gives the go-ahead. Then write the professional write-up from all the answers, never inventing facts.',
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
      { type: 'function', name: 'ask_site', description: 'Look up facts about the site, projects, locations and issue cards, or find/open a project. Allowed anytime.', parameters: { type: 'object', properties: { question: { type: 'string', description: 'What the person wants to know or open, in their own words' } }, required: ['question'] } },
      { type: 'function', name: 'do_it', description: 'Do the real work, e.g. fill the new issue card. ONLY after the person clearly said the go-ahead.', parameters: { type: 'object', properties: { summary: { type: 'string', description: 'What to do, with all details collected in the talk' } }, required: ['summary'] } },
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
