'use client';

// Admin > AI > "Sina AI Maint": what the Maint AI is responsible for. Plain notes for now, to be developed later.
const CARD = { border: '1px solid #e6eaed', borderRadius: 10, background: '#fafbfc', padding: '10px 12px', marginBottom: 8 };
const H = { fontSize: 14, fontWeight: 600, color: '#16262e', margin: '0 0 3px' };
const P = { fontSize: 13, color: '#5d6f77', margin: 0, lineHeight: 1.5 };
const DUTIES = [
  ['1. Training', 'Opens the right step for the machine and stays beside the worker, step by step, like a coworker. The worker can talk to it, type, or send a photo or file.'],
  ['2. Troubleshooting', 'Takes a free sentence, photo or file, finds the problem and the machine model, and asks questions until the cause is found. It can ask for a photo of the nameplate to recognise the model, then opens the right steps for that model.'],
  ['3. Work log', 'Records the start and end of each step with the time, and builds the daily report at the end of the day.'],
  ['4. Report goes to Sina AI', 'Maint only builds the report and hands it to the Sina AI app. Sina AI files it in the Action Plan in Sina Field. Reports do not stay in Maint.'],
  ['5. Review mode and Work mode', 'Review mode is always open (for example, learning tomorrow\u2019s job from a hotel on a rainy day). Work mode stays locked until the JHA form, the permit and the weather are OK, and it always says why it is locked. In an emergency the lock can be opened with the supervisor\u2019s approval.'],
  ['6. Parts and tools check', 'Before the work starts, asks Sina Supply whether the parts for this repair are in stock, and says so right away if they are not.'],
  ['7. Hand-off from Sina Field', 'Sina Field checks the conditions (weather, people, permits, issue card, Action Plan). When all is OK it opens Maint on the same job, and Maint only focuses on the repair itself. Maint tells Sina AI if a job has no training for it yet.'],
  ['8. Coordination rule', 'Each app has its own AI agent with its own job and tools. Agents never talk to each other directly and never write data into another app. Every message goes through the Sina AI app, which coordinates them and keeps one place to see what moved between apps.'],
  ['9. Popup', 'A small popup beside the Sina AI logo, on the same page. Voice first. It can open the right page for the worker, and it has a typing row with photo and file upload.'],
];
export default function AiMaintDuties() {
  return (
    <div>
      <p style={{ ...P, marginBottom: 10 }}>Duties of the AI in Sina Maint. These are notes for later development; nothing here runs yet.</p>
      {DUTIES.map(([h, t]) => (<div key={h} style={CARD}><p style={H}>{h}</p><p style={P}>{t}</p></div>))}
    </div>
  );
}
