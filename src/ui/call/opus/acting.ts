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

/** Whether the last bar of her second meeting has gone up: until then nobody's face says how it ends. */
function settled(script: CallScript, c: CallView): boolean {
  if (script.about !== 'review' || c.stage === 'close') return true
  return c.index === script.terms ? !c.talking && !c.held : c.index > script.terms!
}

/** Patrice, `said` letters into the line. `moving`: something on her slide is, and she looks at it until it stops. */
export function actPatrice(script: CallScript, c: CallView, moving: boolean): Acting {
  const beat = beatOf(script, c)
  const known = settled(script, c)
  const bad = script.about === 'third' || (known && script.passed === false)
  const good = known && script.passed === true
  const mood: Mood = bad ? 'grave' : beat === 'greet' || beat === 'close' || good ? 'warm' : 'flat'
  const firstSentence = !/[.?!] /.test(c.said)
  const you: Acting = { gaze: 'you', mood, hands: 'folded' }
  // Somebody else's words, in quotes: 'acknowledged', 'automated assistant'. An apostrophe has a letter before it.
  if (c.talking && /(^|\s)'[^']*$/.test(c.said)) return { ...you, hands: 'quotes' }
  // The goals: "So, three things", on her fingers, and then the columns as she names them.
  if (beat === 'goals' && c.talking && script.lines[c.index - 1]?.slide !== 'goals')
    return firstSentence ? { ...you, hands: fingers(script.goals.length) } : { ...you, gaze: 'slide' }
  if (moving && beat !== 'title' && beat !== 'questions') return { ...you, gaze: 'slide' }
  switch (beat) {
    case 'title': {
      // "I made some slides", at the end of it: she has a look at them herself.
      const lastSentence = !firstSentence && !/[.?!] /.test(c.line.text.slice(c.said.length))
      return { ...you, gaze: c.talking && lastSentence ? 'slide' : 'you' }
    }
    case 'chart':
      // What a bar means, she says to you, over her glasses.
      return { ...you, gaze: c.line.at === null || (c.talking && firstSentence && c.said.length < 24) ? 'you' : 'over' }
    case 'boss':
      // Harriet's one line: Patrice looks at her slide for it, or with nothing up, at the form.
      return { ...you, gaze: c.line.slide ? 'slide' : 'form' }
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

/**
 * You, on camera. listening; caught: she has seen the bed; typing: a question going into the chat; watching: today's
 * bar; relieved, or sunk: where it stopped.
 */
export type YouDo = 'listening' | 'caught' | 'typing' | 'watching' | 'relieved' | 'sunk'
export function youDo(script: CallScript, c: CallView): YouDo {
  if (c.stage === 'questions' && !c.talking) return 'typing'
  if (/\bbed\b/.test(c.said)) return 'caught'
  if (script.about === 'third') return c.stage !== 'joining' && c.index > 0 ? 'sunk' : 'listening'
  if (script.about !== 'review' || c.stage === 'joining' || c.index < script.terms!) return 'listening'
  if (!settled(script, c)) return 'watching'
  return script.passed ? 'relieved' : 'sunk'
}
