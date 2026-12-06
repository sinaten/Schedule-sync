// Manager: a plain lookup table, no AI. Sina hands every incoming text to the manager first; the manager checks which agent's job it is
// and gives that agent the original text. If no agent claims it, it goes back to Sina, who answers as usual.
// A new agent = one new row in AGENTS.
import { matchOpen, runOpener } from './sphereOpener';

const AGENTS = [
  {   // Opener agent: only opens sphere windows
    name: 'opener',
    claims: (text) => !!matchOpen(text),
    run: (text) => {
      const m = matchOpen(text); if (!m) return null;
      if (!m.ready) return { text: m.name + ' · not set up yet' };
      const it = runOpener(m.key); return it ? { text: '✓ ' + it.name } : null;
    },
  },
];

export function manage(text) {
  if (typeof document === 'undefined' || !document.body.classList.contains('ms-sphere')) return null;
  for (const a of AGENTS) { if (a.claims(text)) return a.run(text); }
  return null;
}
