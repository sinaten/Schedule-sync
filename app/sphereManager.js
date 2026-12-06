// Manager: a plain lookup table, no AI. Sina hands every incoming text to the manager first; the manager checks which agent's job it is
// and gives that agent the original text. If no agent claims it, it goes back to Sina, who answers as usual.
// A new agent = one new row in AGENTS.
import { matchOpen, runOpener } from './sphereOpener';
import { phraseFor } from './sphereVoice';

const AGENTS = [
  {   // Opener agent: only opens sphere windows
    name: 'opener',
    claims: (text) => !!matchOpen(text),
    run: (text, lang) => {
      const m = matchOpen(text); if (!m) return null;
      if (!m.ready) return { text: m.name + ' · not set up yet' };
      const it = runOpener(m.key); if (!it) return null; const ph = phraseFor(m.key, lang); return { text: ph ? ph + ' · ✓ ' + it.name : '✓ ' + it.name };
    },
  },
];

export function manage(text, lang) {
  if (typeof document === 'undefined' || !document.body.classList.contains('ms-sphere')) return null;
  for (const a of AGENTS) { if (a.claims(text)) return a.run(text, lang); }
  return null;
}
