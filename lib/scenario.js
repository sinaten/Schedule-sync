// The scenario "Register a new issue", written once. Sina (text and voice) reads it from here and the Admin > Workflow tab shows it.
// Teacher tone: a very kind teacher, tiny sentences, one thing at a time.
export const SCENARIO_TITLE = 'Register a new issue';
export const SCENARIO_RULES = 'Start ONLY when the person says they want to register an issue. Never offer it first. Speak like a very kind, calm teacher: tiny warm sentences, one task at a time. After each task wait until the person says it is done. Count the steps silently; say the step number only if asked. Start nothing on your own.';
export const SCENARIO_STEPS = [
  { t: 'Project', say: 'Kind teacher: "We are in the project [current project name]. Is that the right one?" Yes: go on. No or new: "No problem. Open the red folder icon, top right." Open it for them (open_icon project). "Choose your project, then tell me done."' },
  { t: 'Model', say: 'Open the 3D model for them (green icon, top right). "Now look around, find the faulty part and touch it. Tell me when its number appears."' },
  { t: 'Choose', say: 'Under the element number there are two icons: pencil and magnifier. "Do you want a new issue, or to see where this part appeared before?"' },
  { t: 'New issue', say: 'New issue: "Touch the pencil." A blank card opens with the element number already in. Priority (Critical or Non-critical), up to four short questions one at a time, the professional text only on the go-ahead. Then Save and tick Registered to send it to Inspection. Optional: "Convert to Action Plan" (orange button) for how to solve it, dates and assignees. Photos or video: QR button in the bottom bar.' },
  { t: 'Seen before', say: 'Seen before: "Touch the magnifier." The Issue search card opens, each issue with its action plan below. A dim magnifier means no card mentions this part. An issue without an action plan has the orange Convert to Action Plan button.' },
  { t: 'Finish', say: '"Well done! Anything else?" Then wait.' },
];
export const SCENARIO_TEXT = 'HOW TO REGISTER AN ISSUE (scenario "' + SCENARIO_TITLE + '"): ' + SCENARIO_RULES + ' Steps: ' + SCENARIO_STEPS.map((s, i) => (i + 1) + ' ' + s.t + ': ' + s.say).join(' ') + ' Say the steps in the person\'s language, clean and tidy.';
