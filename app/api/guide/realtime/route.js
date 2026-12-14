import { db } from '../../../../lib/db';
import { LIB } from '../../../sphereOpener';
import { currentUser } from '../../../../lib/user';
import { INTRO } from '../../../../lib/syncvoice';
import { buildVoiceInstructions } from '../../../../lib/voiceprompt';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;
// Live voice: gives the browser a short-lived key so it can talk to OpenAI Realtime directly (WebRTC).
// Needs OPENAI_API_KEY in Vercel; Sina must be on. 8 live sessions per hour per person. The real work still goes through /api/guide (Claude).
const hits = new Map();
const LANGNAME = { en: 'English', fa: 'Persian (Farsi)', es: 'Spanish', zh: 'Chinese' };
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
      { type: 'function', name: 'press_pencil', description: 'Press the pencil (New issue) under the element number in the 3D model, exactly like the person would. Use it when the person wants to register a NEW issue for the touched part. The element number goes into the blank card by itself.', parameters: { type: 'object', properties: {} } },
      { type: 'function', name: 'press_magnifier', description: 'Press the magnifier (seen before) under the element number in the 3D model, exactly like the person would. Use it when the person wants to see earlier issues of the touched part.', parameters: { type: 'object', properties: {} } },
      { type: 'function', name: 'ask_site', description: 'Look up facts about the site, projects, locations and issue cards, or find/open a project. Allowed anytime.', parameters: { type: 'object', properties: { question: { type: 'string', description: 'What the person wants to know or open, in their own words' }, old_issues: { type: 'boolean', description: 'true ONLY when the question is about an old/earlier issue, an issue or card by number, or searching the issues (slow, 8-10 seconds)' } }, required: ['question'] } },
      { type: 'function', name: 'fill_card', description: 'Write or correct fields of the New issue card on screen. Only the fields you give change.', parameters: { type: 'object', properties: { text: { type: 'string', description: 'The issue, as a professional English write-up' }, priority: { type: 'string', enum: ['critical', 'noncritical'] }, element: { type: 'string', description: 'Element number, digits only' } } } },
      { type: 'function', name: 'get_state', description: 'Read what is really on the screen now (tab, project, open window, selected element). The latest LIVE STATE already arrives by itself as a system message; call this only if you are unsure.', parameters: { type: 'object', properties: {} } },
      { type: 'function', name: 'get_news', description: 'Get the notifications of the last 24 hours (emails, parcels and so on) with details. Call it when the person asks what is new or about one notification.', parameters: { type: 'object', properties: {} } },
      { type: 'function', name: 'open_icon', description: 'Open a window of the sphere on the screen (weather, email, parcels, model and so on). Use it whenever the person asks to open or show one.', parameters: { type: 'object', properties: { key: { type: 'string', enum: LIB.filter((i) => i.ready).map((i) => i.key) } }, required: ['key'] } },
      { type: 'function', name: 'read_action_plan', description: 'Read the ACTION PLAN text of an element of this project (the selected element, or the element number you give). It returns text_to_read and private_notes_for_you_only: the notes are written in the plan as (AI: ...) for you; they are YOUR private instructions.', parameters: { type: 'object', properties: { element: { type: 'string', description: 'Element number, digits only; leave empty for the selected element' } } } },
      { type: 'function', name: 'maint_find', description: 'Find a MAINTENANCE / repair training item (for example how to repair a circuit breaker) from what the person said, in any language. Call it when the person says they want to repair, fix or learn how to do something. It tells you if the item is open for the current project.', parameters: { type: 'object', properties: { question: { type: 'string', description: 'What the person wants to repair or learn, in their own words' } }, required: ['question'] } },
      { type: 'function', name: 'maint_assign', description: 'Tick a maintenance item for the CURRENT project, ONLY after the person agreed when it was not assigned yet.', parameters: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] } },
      { type: 'function', name: 'maint_start', description: 'Start a maintenance item: opens its window at step 1 (model, camera angle, photo or video) and returns the step text. Then say that step in the person\'s language, short, and WAIT. Follow rules_for_you.', parameters: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'] } },
      { type: 'function', name: 'maint_goto', description: 'Move the open maintenance window to another step. step is "next", "back", "repeat" (the SAME step again, when the person says they did not understand or asks to hear it again), "restart" (from the first step), "resume" (the person said continue after fast questions: back to where the lesson was before them), a number, or a relative number like "-2". count (optional) is how many steps for next/back, for example two steps back = back with count 2. Then say that step\'s text, short, and wait.', parameters: { type: 'object', properties: { step: { type: 'string' }, count: { type: 'integer' } }, required: ['step'] } },
      { type: 'function', name: 'maint_search', description: 'FAST QUESTION. Whenever the person asks to see, find or know about a part or element (in any language), at ANY time, even before any lesson was started or in the middle of one, call this with their words, for example {query: "chain"} or {query: "bolt 6"}. Never use maint_start for such a question. It looks in the Fast question table (name and synonyms) and in all steps, opens the window on that part only, and tells you how to show it. Stays in fast mode until the person says continue.', parameters: { type: 'object', properties: { query: { type: 'string', description: 'The part name and/or number the person asked about' } }, required: ['query'] } },
      { type: 'function', name: 'maint_zoom', description: 'Zoom the maintenance window on a Revit element; the camera stays on it for 2 seconds before the tool answers. Step text contains markers like [zoom:123456]. For EVERY marker, in order, call this tool with that number exactly when you reach that place in the text, and never skip one; never say the number or the marker aloud (say only the part name written next to it). element is the number.', parameters: { type: 'object', properties: { element: { type: 'string' } }, required: ['element'] } },
      { type: 'function', name: 'maint_close', description: 'Close the maintenance window.', parameters: { type: 'object', properties: {} } },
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
