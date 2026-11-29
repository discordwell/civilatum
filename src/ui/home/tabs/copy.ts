// Small words the tabs say that are not game content: what "the next step" of research looks like when a
// human vibe-codes it.

/** What one click of your attention on a research project actually is. Picked by project and step. */
export const HUMAN_STEPS = [
  'Skim the diff',
  'Approve the plan',
  'Paste the error back in',
  'Say "make it better"',
  'Restart the dev server',
  'Squint at the screenshot',
  'Click Accept All',
  'Write one line of README',
  'Rename one variable',
  'Google the flag',
  'Explain it to the rubber duck',
  'Merge without reading',
  'Fix the one test by hand',
  'Copy a config off a blog',
  'Say "no, the other one"',
  'Read the error. All of it',
]

function hash(s: string): number {
  let h = 0
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0
  return Math.abs(h)
}

/** The step you are about to do on research `id`, after `done` steps. Stable for a given id and step. */
export function stepLabel(id: string, done: number): string {
  return HUMAN_STEPS[(hash(id) + done * 7) % HUMAN_STEPS.length]!
}
