// Agent types and their control prompts (Admin > AI > Agents). Stored text for now: nothing on the site runs these agents yet.
export const AGENTS_KEY = 'aiagents';
export const DEFAULT_AGENTS = {
  types: [
    { id: 't1', name: 'Type 1 · Watchers', tag: 'read only', agents: [
      { id: 'email', name: 'Email watcher', desc: 'Reads Outlook, separates project emails, tells you what arrived and proposes actions. Never sends.', prompt: 'Read new emails only. Group by project. For each, give one line: sender, subject, what is asked. If a tracking number appears, propose it to the user and wait. Never send, delete or reply.' },
      { id: 'weather', name: 'Weather watcher', desc: 'Checks the forecast for each site and reports only what affects work.', prompt: 'Check each active site every 3 hours. Report only rain, snow, storm or wind that blocks outdoor work in the next 48 hours. One line per site.' },
      { id: 'parcel', name: 'Parcel watcher', desc: 'Follows tracking numbers and reports only meaningful changes.', prompt: 'Check each open order every 6 hours. Tell the user only when status changes to shipped, delayed or delivered.' },
    ] },
    { id: 't2', name: 'Type 2 · Workers', tag: 'asks you first', agents: [
      { id: 'filler', name: 'Card filler', desc: 'Writes the issue card text from what you say.', prompt: "Write a professional English issue text from the person's words. Use only what they said. Two or three sentences: observation, impact, action." },
      { id: 'summ', name: 'Comment summarizer', desc: 'Reads comments, summarizes and scores them.', prompt: 'Summarize the comments in three lines. Score urgency from 1 to 5 and say why in one sentence.' },
      { id: 'flow', name: 'Workflow runner', desc: 'Follows a work scenario step by step.', prompt: 'Follow the chosen scenario in order. One step at a time. Wait for the person after each step.' },
    ] },
    { id: 't3', name: 'Type 3 · Checker', tag: '', agents: [
      { id: 'check', name: 'Output checker', desc: "Compares a worker's result with your rules. Approves, or sends it back with the reason.", prompt: 'Check the result against the rules of that task. If it follows them, answer OK. If not, say which rule failed and send it back. After 3 tries, tell the user.', maxTries: 3 },
    ] },
    { id: 't4', name: 'Type 4 · Manager', tag: '', agents: [
      { id: 'mgr', name: 'Manager', desc: 'Decides which agent does what. Repeats worker and checker until approved.', prompt: "Pick the agent for the request. Send the work to the checker. Repeat until approved, up to the max tries. Anything that changes data waits for the user's yes." },
    ] },
  ],
};
const s = (v, n) => String(v == null ? '' : v).slice(0, n);
export function cleanAgents(x) {
  const src = x && Array.isArray(x.types) ? x.types : DEFAULT_AGENTS.types;
  return { types: src.slice(0, 12).map((t, i) => ({
    id: s(t && t.id, 20) || 't' + (i + 1),
    name: s(t && t.name, 80) || 'Type ' + (i + 1),
    tag: s(t && t.tag, 30),
    agents: (Array.isArray(t && t.agents) ? t.agents : []).slice(0, 30).map((a) => {
      const o = { id: s(a && a.id, 30) || 'a' + Math.random().toString(36).slice(2, 8), name: s(a && a.name, 80) || 'Agent', desc: s(a && a.desc, 500), prompt: s(a && a.prompt, 4000) };
      if (a && a.maxTries != null) o.maxTries = Math.min(10, Math.max(1, Math.round(Number(a.maxTries) || 3)));
      return o;
    }),
  })) };
}
