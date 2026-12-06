// Sina's short warm sentences. One random sentence per time, never several together. The Phrases dropdown in the AI tab lists them.
const NAMES = {
  weather: ['آب و هوا', 'the weather'], icard: ['ایشو کارت', 'the issue cards'], email: ['ایمیل', 'your email'], aplan: ['اکشن پلن', 'the action plans'],
  ptrack: ['بسته‌ها', 'the parcels'], model: ['مدل', 'the model'], project: ['پروژه', 'the project'], home: ['لیست پروژه‌ها', 'your jobs'],
  issue: ['بازرسی', 'inspection'], issues: ['لیست ایشو', 'the issues list'], follow: ['فالو آپ', 'follow-up'], scan: ['اسکن', 'the scanner'], admin: ['ادمین', 'admin'],
};
export const phrasesOf = (key) => {
  const n = NAMES[key]; if (!n) return { fa: [], en: [] };
  return {
    fa: ['چشم، اینم ' + n[0], 'اوکی، ' + n[0] + ' رو باز کردم برات', 'بفرما، ' + n[0], 'الان ' + n[0] + ' رو میارم'],
    en: ["Sure, here's " + n[1], 'On it!', 'Done, ' + n[1] + ' is open', 'Here you go'],
  };
};
export const NEWS = {
  email: { fa: ['سینا، فکر کنم ایمیل جدید داری', 'یه ایمیل تازه رسید', 'ایمیل جدید داری، یه نگاه بنداز'], en: ['Sina, I think you have a new email', 'A fresh email just came in', 'New email for you, take a look'] },
  ptrack: { fa: ['بسته‌ات تغییر وضعیت داد، یه نگاه بنداز', 'یکی از بسته‌هات خبر تازه داره', 'بسته‌ات جابه‌جا شد'], en: ['Your parcel changed status, take a look', 'One of your parcels has news', 'Your parcel just moved'] },
  other: { fa: ['یه خبر تازه داری', 'یه چیز جدید اومد، یه نگاه بنداز'], en: ['You have something new', 'Something new came in, take a look'] },
};
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const L = (lang) => (lang === 'fa' ? 'fa' : 'en');
export const phraseFor = (key, lang) => { const p = phrasesOf(key)[L(lang)]; return p.length ? pick(p) : ''; };
export const newsFor = (key, lang) => pick((NEWS[key] || NEWS.other)[L(lang)]);
export const VOICE_KEYS = Object.keys(NAMES);
export const nameOf = (key) => (NAMES[key] ? NAMES[key][1].replace(/^(the|your) /, '') : key);
