// ONE place for the colours of the app deployments (SeeOffice, SeeField, ...). Edit here and every page follows, in light and in dark mode.
// layout.js turns this file into CSS. Nothing here touches the old full site (no APP_ID).

// Sina AI purple: bottom bar label + icon, and anywhere else that asks for it.
export const SINA = { light: '#6d3fd0', dark: '#a79bf0' };

// Text colours that old pages write straight into their elements. In dark mode each one is swapped for a light colour that reads on dark glass.
// [colour in the page, colour in dark mode]
const TXT = '#e8f4f2'; // main text on dark glass
const MUT = '#9bb6b3'; // quiet text on dark glass
const MUT2 = '#b5cfcc'; // slightly stronger quiet text
export const DARK_TEXT = [
  // near-black text
  ['#141413', TXT], ['#16262e', TXT], ['#3a3a38', TXT], ['#334155', TXT], ['#15262e', TXT], ['#1d2b2a', TXT], ['#12312f', TXT],
  // greys
  ['#45565e', MUT2], ['#455a64', MUT2], ['#546e7a', MUT2], ['#5d6f77', MUT2], ['#6b675c', MUT], ['#6b6757', MUT], ['#6b6759', MUT], ['#6b7b83', MUT], ['#6b7c85', MUT], ['#6b7a82', MUT],
  ['#7a8a92', MUT], ['#78909c', MUT], ['#8a979d', MUT], ['#8a8576', MUT], ['#8a877b', MUT], ['#9a9686', MUT], ['#b5bec3', MUT],
  // red, blue, green, amber: same meaning, lighter so they read on dark
  ['#c0392b', '#ff8f84'], ['#b00020', '#ff8f84'], ['#c62828', '#ff8f84'], ['#a32d2d', '#ff8f84'], ['#b3261e', '#ff8f84'], ['#a32117', '#ff8f84'], ['#b3402a', '#ff9a85'], ['#a33', '#ff8f84'],
  ['#1a6fd4', '#7fb8ff'], ['#0c447c', '#7fb8ff'], ['#5b6b8c', '#a9b8e0'],
  ['#2c7a47', '#7fd9a0'],
  ['#e8710a', '#ffb86b'], ['#a86400', '#ffb86b'], ['#8a4a0a', '#ffb86b'], ['#8a4b0f', '#ffb86b'],
];

const rgb = (h) => {
  let x = h.slice(1);
  if (x.length === 3) x = x.split('').map((c) => c + c).join('');
  return 'rgb(' + parseInt(x.slice(0, 2), 16) + ', ' + parseInt(x.slice(2, 4), 16) + ', ' + parseInt(x.slice(4, 6), 16) + ')';
};

// CSS for dark mode text. [style*="color:#xxx"] also matches background-color:#xxx on purpose: a dark button then gets light text, which is what it needs.
export const darkTextCss = () => DARK_TEXT.map(([c, to]) => {
  const sel = [`[style*="color:${c};"]`, `[style*="color: ${c};"]`, `[style$="color:${c}"]`, `[style$="color: ${c}"]`, `[style*="color: ${rgb(c)};"]`, `[style$="color: ${rgb(c)}"]`]
    .map((s) => `body.app-skin.app-dark ${s}`).join(',');
  return `${sel}{color:${to}!important}`;
}).join('\n');

// Colour helpers: every tinted grey of an app (bars, cards, table heads, dark background) is mixed from THAT app's own colour, so Sina Maint is titanium everywhere and Sina Matrix stays teal.
export const mixRgb = (hex, pct, base) => [1, 3, 5].map((i, k) => Math.round(base[k] + (parseInt(hex.slice(i, i + 2), 16) - base[k]) * pct / 100)).join(',');
export const hexMix = (hex, pct, base) => '#' + mixRgb(hex, pct, base).split(',').map((n) => (+n).toString(16).padStart(2, '0')).join('');
