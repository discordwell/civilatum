// How a person on a call acts what she says, worked out from the words themselves, so a changed line is still acted:
// the mouth follows the letters being said, the eyes and the hands follow the sentence.
import type { CallScript, SlideName } from '../script'
import type { CallView } from '../useCall'

export type Viseme = 'rest' | 'shut' | 'small' | 'wide' | 'open' | 'round' | 'bite'
/** Where she looks: at you, down at the form, across at her slide, or at you over her glasses. */
export type Gaze = 'you' | 'form' | 'slide' | 'over'
export type Mood = 'flat' | 'warm' | 'grave'
/** What her hands do: folded, air quotes, that many fingers up, or writing you down. */
export type Hands = 'folded' | 'quotes' | 'writing' | 1 | 2 | 3
export interface Acting {
  gaze: Gaze
  mood: Mood
  hands: Hands
}

/** One mouth shape for every four letters: at talking pace that is about eleven a second, as fast as an eye follows. */
const SHAPE_CHARS = 4
const SHAPES: readonly (readonly [RegExp, Viseme])[] = [
  [/[mbp]/i, 'shut'],
  [/[fv]/i, 'bite'],
  [/[ouw]/i, 'round'],
  [/a/i, 'open'],
  [/[eiy]/i, 'wide'],
]

/** The mouth once `said` of `text` is out. Between sentences it closes. */
export function visemeOf(text: string, said: string, talking: boolean): Viseme {
  if (!talking || !said || /[.,?!]$/.test(said)) return 'rest'
  const at = Math.floor((said.length - 1) / SHAPE_CHARS) * SHAPE_CHARS
  for (const c of text.slice(at, at + SHAPE_CHARS)) for (const [letters, shape] of SHAPES) if (letters.test(c)) return shape
  return 'small'
}

/** What a line is for: her last ones by their place in the call, the rest by the slide they are said over. */
export type Beat = 'greet' | 'boss' | 'questions' | 'close' | SlideName

export function beatOf(script: CallScript, c: CallView): Beat {
  if (c.stage === 'close') return 'close'
  if (c.line.who === 'boss') return 'boss'
  if (c.stage === 'questions' || (script.questions.length > 0 && c.index === script.lines.length - 1)) return 'questions'
  return c.line.slide ?? 'greet'
}

/** Patrice, `said` letters into the line. */
export function actPatrice(script: CallScript, c: CallView): Acting {
  const beat = beatOf(script, c)
  const bad = script.passed === false || script.about === 'third'
  const mood: Mood = bad ? 'grave' : beat === 'greet' || beat === 'close' || (beat === 'results' && script.passed) ? 'warm' : 'flat'
  const firstSentence = !/[.?!] /.test(c.said)
  // Somebody else's words, in quotes: 'acknowledged', 'automated assistant'. An apostrophe has a letter before it.
  const quoting = c.talking && /(^|\s)'[^']*$/.test(c.said)
  if (quoting) return { gaze: 'you', mood, hands: 'quotes' }
  const you: Acting = { gaze: 'you', mood, hands: 'folded' }
  switch (beat) {
    case 'title':
      return { ...you, gaze: firstSentence ? 'you' : 'slide' }
    case 'chart':
      return { ...you, gaze: c.held ? 'slide' : c.line.text.length < 40 || !firstSentence ? 'over' : 'slide' }
    case 'pie':
    case 'results':
      return { ...you, gaze: firstSentence && c.talking ? 'slide' : 'you' }
    case 'goals':
      return { ...you, hands: c.line.at === null && firstSentence && c.said.length < 24 ? fingers(script.goals.length) : 'folded' }
    case 'boss':
      return { ...you, gaze: 'slide' }
    case 'questions':
      return { ...you, gaze: c.talking ? 'you' : 'over' }
    case 'close':
      // "I'll put you down as" ... and then the word itself, which gets the air quotes.
      return c.talking && !firstSentence && !/\s'/.test(c.said) && /put you down/.test(c.line.text) ? { gaze: 'form', mood, hands: 'writing' } : you
    default:
      return you
  }
}
const fingers = (n: number): Hands => (n >= 3 ? 3 : n === 2 ? 2 : 1)
