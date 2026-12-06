// What is really on the screen right now (read from the page, not from what the person says). Sina uses it as a STEP GUARD:
// the issue scenario goes to the next step only when this state proves the current step is done.
import { pkStatus, pkMemory } from './sphereKeeper';
export function liveState() {
  try {
    const s = (typeof window !== 'undefined' && window.__ssSph) || {};
    const tab = document.body.getAttribute('data-ms-tab') || 'none';
    const slug = (location.pathname.match(/^\/j\/([^/]+)/) || [])[1] || '';
    const pop = window.__ssPopId ? String(window.__ssPopId) : '';
    const open = s.open && s.body ? s.open : 'none';
    return 'tab=' + tab + '; project=' + (slug ? decodeURIComponent(slug) : 'none') + '; open window=' + open + '; model window open=' + (open === 'model' ? 'yes' : 'no') + '; selected element number=' + (pop || 'none') + '; New issue window open=' + (open === 'issue' ? 'yes' : 'no') + '; pagekeeper=' + pkStatus() + (pkMemory() ? '; pagekeeper memory: ' + pkMemory() : '');
  } catch (e) { return 'unknown'; }
}
export const STEP_GUARD = 'STEP GUARD (issue scenario): before you give the NEXT step, read the LIVE STATE and advance only if it PROVES the current step is done: Project step: the person confirmed the project and project= is that one. Model step: model window open=yes. Element step: selected element number is not none. Pencil step: New issue window open=yes. If the state does not show it, do NOT go on and do not repeat the old step word for word: in one tiny kind sentence say what is still missing and what to do next (for example "the model is not open yet, tap the green icon"). If the person says done but the state disagrees, trust the state and say it kindly. The person\'s words alone never skip a step. A step the person did not start is never announced. PAGEKEEPER: if pagekeeper says PAGE CLOSED, do not explain and do not fill anything; say one kind sentence that the page is closed and wait. When the page is open again, go on from the pagekeeper memory (the step and the filled fields), never from the beginning.';
