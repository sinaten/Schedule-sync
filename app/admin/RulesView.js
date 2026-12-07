'use client';
import { useState } from 'react';
import { RULES_VIEW } from '../../lib/rulesview';
import { LIB } from '../sphereOpener';
import { phrasesOf, NEWS } from '../sphereVoice';
import { LINE } from '../sphereSwitch';
import { STEP_GUARD } from '../sphereState';
import { OLD_PHRASES, WAIT_LINE, PENCIL_WORDS, MAGNIFIER_WORDS, ICON_EXPLAIN, ICON_ASK, AGREE_ASK, AGREE_WORDS } from '../../lib/words';
import { SYNC_ITEMS, TTS_STYLE } from '../../lib/syncvoice';
import { buildVoiceInstructions } from '../../lib/voiceprompt';
import { SYSTEM } from '../../lib/guideagent';

// Admin > AI > Workflow > Scenarios: everything Sina says and follows, collected in one place to READ. Nothing here changes how Sina works; the real files stay where they are.
function Sub({ title, tag, children }) {
  const [o, setO] = useState(false);
  return (
    <div style={{ border: '1px solid var(--line)', borderRadius: 8, marginTop: 8 }}>
      <button type="button" aria-expanded={o} onClick={() => setO(!o)} style={{ display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: '9px 12px', border: 0, background: 'transparent', font: 'inherit', fontWeight: 600, color: 'var(--ink)', cursor: 'pointer', textAlign: 'left' }}>
        <span>{title}{tag && <span style={{ marginLeft: 8, fontWeight: 400, fontSize: 12, color: 'var(--mut)' }}>{tag}</span>}</span>
        <span aria-hidden="true" style={{ marginLeft: 'auto', width: 7, height: 7, borderRight: '2px solid var(--mut)', borderBottom: '2px solid var(--mut)', transform: o ? 'rotate(45deg)' : 'rotate(-45deg)' }} />
      </button>
      {o && <div style={{ padding: '0 12px 10px', fontSize: 13, lineHeight: 1.55 }}>{children}</div>}
    </div>
  );
}
const List = ({ items }) => <ol style={{ margin: '6px 0 0', paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 6 }}>{items.map((x, i) => <li key={i} style={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>{x}</li>)}</ol>;
const Note = ({ children }) => <div className="muted" style={{ fontSize: 13, marginBottom: 4 }}>{children}</div>;
const Chip = ({ children }) => <span style={{ display: 'inline-block', border: '1px solid var(--line)', borderRadius: 12, padding: '1px 9px', margin: '2px 4px 2px 0', fontSize: 12 }}>{children}</span>;

export default function RulesView() {
  // voice, text and spoken-voice instructions are built live from the real code, so this page never shows an old copy
  const V = { ...RULES_VIEW, voice: buildVoiceInstructions({ name: '(the person)', lang: 'en', project: '(project)' }).split('\n').filter(Boolean), text: SYSTEM('(the person)', '(role)', [], null).split('\n').filter(Boolean), tts: { ...RULES_VIEW.tts, instructions: TTS_STYLE } };
  const keys = LIB.map((i) => i.key);
  const newsKeys = Object.keys(NEWS);
  return (
    <>
      <Sub title="Sync Voice" tag="the ONE place where tone is written">
        <Note>File: lib/syncvoice.js. Live voice, the text agent (Claude), the scenario and the spoken voice all read these lines from here. Change one there and all of them follow; never write tone anywhere else.</Note>
        <List items={SYNC_ITEMS.map(([k, v]) => k + ': ' + v)} />
      </Sub>
      <Sub title="Tone and personality" tag="voice + text">
        <Note>Lines that set how Sina talks. File: lib/guideagent.js (text), app/api/guide/realtime/route.js (voice).</Note>
        <List items={V.voice.filter((x) => /PERSONA|Speak|man:|teacher|NO INITIATIVE|language/i.test(x)).concat(V.text.filter((x) => /PERSONA|BE BRIEF|NO INITIATIVE/i.test(x)))} />
      </Sub>
      <Sub title="Voice: all instructions" tag="live voice, in order">
        <Note>File: app/api/guide/realtime/route.js. Read when a voice session starts, so turn the voice off and on after a change.</Note>
        <List items={V.voice} />
        <div style={{ marginTop: 8, fontWeight: 600 }}>Session settings</div>
        <List items={Object.entries(V.session).map(([k, v]) => k + ': ' + v)} />
        <div style={{ marginTop: 8, fontWeight: 600 }}>Tools the voice can call</div>
        <List items={V.tools} />
        <div style={{ marginTop: 8, fontWeight: 600 }}>First greeting</div>
        <List items={V.intro} />
      </Sub>
      <Sub title="Text chat: all instructions" tag="typed chat">
        <Note>File: lib/guideagent.js. Read on every typed message.</Note>
        <List items={V.text} />
      </Sub>
      <Sub title="Spoken voice of the text chat" tag="reads typed answers aloud">
        <Note>File: app/api/guide/speak/route.js</Note>
        <List items={['model: ' + V.tts.model, 'voice: ' + V.tts.voice, 'delivery instruction: ' + V.tts.instructions]} />
      </Sub>
      <Sub title="Step guard" tag="rule">
        <Note>File: app/sphereState.js. Sina goes to the next step only when the screen proves the step is done.</Note>
        <List items={[STEP_GUARD]} />
      </Sub>
      <Sub title="Words" tag="one file: lib/words.js">
        <Note>Every word and phrase Sina understands (Persian, English, Spanish, Chinese). Read only; the icon list, the old-issue detector and both agents read from this one file.</Note>
        <div style={{ fontWeight: 600, margin: '8px 0 4px' }}>Words that open a sphere window</div>
        {LIB.map((i) => <div key={i.key} style={{ marginBottom: 6 }}><b>{i.name}</b>{!i.ready && ' (not set up yet)'}<div>{i.words.map((w) => <Chip key={w}>{w}</Chip>)}</div></div>)}
        <div style={{ fontWeight: 600, margin: '12px 0 4px' }}>Pencil (new issue) and magnifier (seen before): Sina presses them herself</div>
        <div style={{ marginBottom: 6 }}><b>Pencil</b><div>{PENCIL_WORDS.map((w) => <Chip key={w}>{w}</Chip>)}</div></div>
        <div style={{ marginBottom: 6 }}><b>Magnifier</b><div>{MAGNIFIER_WORDS.map((w) => <Chip key={w}>{w}</Chip>)}</div></div>
        <div style={{ fontWeight: 600, margin: '12px 0 4px' }}>Scenario sentences, in every language</div>
        <List items={[].concat(Object.entries(ICON_EXPLAIN).map(([l, w]) => 'Explain icons (' + l + '): ' + w), Object.entries(ICON_ASK).map(([l, w]) => 'Which one (' + l + '): ' + w), Object.entries(AGREE_ASK).map(([l, w]) => 'Do you agree (' + l + '): ' + w))} />
        <div style={{ fontWeight: 600, margin: '12px 0 4px' }}>The person agrees with these words</div>
        {Object.entries(AGREE_WORDS).map(([l, a]) => <div key={l} style={{ marginBottom: 6 }}><b>{l}</b><div>{a.map((w) => <Chip key={w}>{w}</Chip>)}</div></div>)}
        <div style={{ fontWeight: 600, margin: '12px 0 4px' }}>Old issues and search (slow: about 10 seconds, reads the last 400 issues)</div>
        {Object.entries(OLD_PHRASES).map(([l, a]) => <div key={l} style={{ marginBottom: 6 }}><b>{l}</b><div>{a.map((w) => <Chip key={w}>{w}</Chip>)}</div></div>)}
        <div style={{ marginTop: 8, fontWeight: 600 }}>Waiting sentence</div>
        <List items={Object.entries(WAIT_LINE).map(([l, w]) => l + ': ' + w)} />
      </Sub>
      <Sub title="Warm sentences per icon" tag="one at a time">
        <Note>File: app/sphereVoice.js. When an icon opens, Sina says one of these.</Note>
        {keys.map((k) => { const p = phrasesOf(k); const n = (p.fa || []).length + (p.en || []).length; return n ? <div key={k} style={{ marginBottom: 6 }}><b>{k}</b><div>{(p.fa || []).concat(p.en || []).map((w, i) => <Chip key={i}>{w}</Chip>)}</div></div> : null; })}
      </Sub>
      <Sub title="News sentences" tag="24 h memory">
        <Note>File: app/sphereVoice.js. Said when a card's number goes up.</Note>
        {newsKeys.map((k) => <div key={k} style={{ marginBottom: 6 }}><b>{k}</b><div>{['fa', 'en'].flatMap((l) => (NEWS[k][l] || [])).map((w, i) => <Chip key={i}>{w}</Chip>)}</div></div>)}
      </Sub>
      <Sub title="Fixed sentences" tag="written in code, no AI">
        <Note>These come straight from the code, so they do not follow the tone above until they are rewritten.</Note>
        <List items={[
          'Opening an icon (app/sphereManager.js): "<warm sentence> · ✓ <name>"',
          'Icon not set up (app/sphereManager.js): "<name> · not set up yet"',
          'Open command with no known icon (app/sphereManager.js): "متوجه نشدم، کدوم رو باز کنم؟" / "I didn\'t get that, which one should I open?"',
          'After a project switch (app/sphereSwitch.js):\n' + Object.entries(LINE).map(([l, f]) => l + ': ' + f('<project>')).join('\n'),
          'Planner (app/sphereRules.js): parcel status changed, "Email from <sender> about card <card>"',
        ]} />
      </Sub>
      <Sub title="Planner rules" tag="rules">
        <Note>File: app/sphereRules.js. Checked every minute inside the sphere.</Note>
        <List items={['Rule 1: a parcel status of your own order changes, the Parcel tracking card goes to the orbit with a bell (not opened).', 'Rule 2: a new email on a card, the Email card goes to the orbit with a bell.']} />
      </Sub>
      <Sub title="Where each lives" tag="file map">
        <List items={[
          'Voice instructions and tools: app/api/guide/realtime/route.js',
          'Text instructions: lib/guideagent.js',
          'Site guide read by both: lib/siteguide.js, with the scenario from lib/scenario.js',
          'Step guard: app/sphereState.js',
          'Words, warm and news sentences, fixed sentences: app/sphereOpener.js, sphereVoice.js, sphereManager.js, sphereSwitch.js, sphereRules.js',
          'Spoken voice of the text chat: app/api/guide/speak/route.js',
        ]} />
      </Sub>
    </>
  );
}
