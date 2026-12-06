// Switch agent: when the project changes while the person is in the AI tab, the page is rebuilt. This agent carries the AI tab and the running conversation over,
// and (only when the issue scenario was running) lets Sina go on from the Model step instead of starting again.
const K = 'ss-switch';
const FLOW = /ثبت|ایشو|مشکل|issue|problem|register|incidencia|问题/i;
export const LINE = {
  fa: (n) => 'آفرین! پروژه‌ی «' + n + '» انتخاب شد. حالا مدل رو باز می‌کنیم: آیکون سبز، بالا سمت راست. بگرد، قطعه‌ی مشکل‌دار رو پیدا کن و روش بزن. وقتی شماره‌ش اومد بگو.',
  en: (n) => 'Well done! Project "' + n + '" is selected. Now let\'s open the model: the green icon, top right. Look around, find the faulty part and touch it. Tell me when its number appears.',
  es: (n) => '¡Muy bien! Proyecto "' + n + '" elegido. Ahora abrimos el modelo: el icono verde, arriba a la derecha. Busca la pieza con el problema y tócala. Dime cuando aparezca su número.',
  zh: (n) => '很好！已选择项目“' + n + '”。现在打开模型：右上角的绿色图标。找到有问题的部件并点一下，号码出现后告诉我。',
};
const chatKeyOf = () => { try { const m = location.pathname.match(/^\/j\/([^/]+)/); return 'sina-chat:' + (m ? m[1] : ''); } catch (e) { return 'sina-chat:'; } };
export function markSwitch(toSlug) {
  try {
    const to = decodeURIComponent(String(toSlug));
    const v = JSON.parse(localStorage.getItem(chatKeyOf()) || 'null');
    const msgs = v && Array.isArray(v.msgs) ? v.msgs.slice(-20) : [];
    const flow = msgs.some((x) => x.role === 'user' && FLOW.test(String(x.content || '')));
    if (document.body.getAttribute('data-ms-tab') === 'ai' || flow) {
      localStorage.setItem('ms-tab:' + to, 'ai');
      localStorage.setItem(K, JSON.stringify({ to, at: Date.now(), msgs, flow, open: !!(v && v.open) || flow }));
    }
  } catch (e) { /* ignore */ }
}
// called by the Sina panel when a project page loads: returns { msgs, open } to continue the conversation, or null
export function takeSwitch(lang) {
  try {
    const raw = localStorage.getItem(K); if (!raw) return null;
    const d = JSON.parse(raw); localStorage.removeItem(K);
    const m = location.pathname.match(/^\/j\/([^/]+)/);
    if (!d || !m || decodeURIComponent(m[1]) !== d.to || Date.now() - d.at > 120000) return null;
    const msgs = (d.msgs || []).slice();
    if (d.flow) msgs.push({ role: 'assistant', content: (LINE[lang] || LINE.en)(d.to) });
    return { msgs, open: !!d.open };
  } catch (e) { return null; }
}
