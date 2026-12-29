// What the player types, said out loud: the line at the bottom of chat (desk/SayRow.tsx) read by the voice they
// chose. The game takes it as it takes recognized speech: each word goes to the sim as heard while it is said, so a
// name is called out, a question answered and "let's go" is a reaction, and words in capitals are a yell. The talk
// itself is the Say line's own (stream/say and stream/sayEnter), which chat has always heard as talking.
//
// Nothing typed leaves this browser: the voices are the device's own (senses/tts/cast.ts).
import { captionOf, createReader } from '../../senses/tts/reader'
import type { Reader } from '../../senses/tts/reader'
import { isMuted } from '../audio/engine'
import { act, getState, onEvents } from '../store'
import { birdHeard } from '../stuff/bird'
import { birdTalks, hushBird } from '../stuff/birdVoice'
import { heardAction } from './map'
import { fakeChoice } from './fakes'
import { you } from './you'

/** Whether the line being read now is the player's, for the sim to hear. */
let forGame = false
/** When the last line that is not ended, by the page's clock. */
let sampledAt = -Infinity
let reader: Reader | null = null

/** A browser a script drives stays quiet: the device's voices do not go through the sound --mute-audio turns off. */
const scripted = (): boolean =>
  fakeChoice().voice !== null || (typeof navigator !== 'undefined' && navigator.webdriver === true)

const theReader = (): Reader =>
  (reader ??= createReader(
    (e) => {
      if (!forGame && e.type === 'end') sampledAt = performance.now()
      if (!forGame || getState().clock.phase !== 'live') return
      if (e.type === 'shout') {
        // A microphone that is on reports its own yells.
        if (getState().senses.config.mic === 'off')
          act({ type: 'stream/voice', speaking: false, level: e.on ? 1 : 0, yell: e.on })
        return
      }
      const a = heardAction(e.said, e.type === 'end')
      if (a) act({ ...a, typed: true })
    },
    () => isMuted() || scripted(),
  ))

/** Say a line on stream, after any still being said. */
export function sayTyped(line: string): void {
  const r = theReader()
  hushBird()
  birdHeard(line)
  if (!forGame) r.stop()
  forGame = true
  r.say(line, you().voice)
}

/** Let the chosen voice, or `who`, be heard saying `line`; the game hears none of it. */
export function sample(line: string, who = you().voice): void {
  const r = theReader()
  hushBird()
  r.stop()
  forGame = false
  r.sayNow(line, who)
}

export const hush = (): void => reader?.stop()

/** Recognized words come this long after they were said. */
const LATE_MS = 1300
/** A microphone hears a line that is not for the game, or the parrot, or just did, from the speakers. */
export const overheard = (): boolean => birdTalks() || (!forGame && speaking() !== null) || performance.now() - sampledAt < LATE_MS

/** What is being said now, for the face and the captions: null while nothing is. */
export function speaking(): { caption: string; line: string; upto: number; shout: boolean } | null {
  const now = reader?.now()
  return now ? { ...now, caption: captionOf(now) } : null
}

/** How the face talks while a typed line is read. */
export function typedVoice(): { talk: number; yell: boolean } {
  const now = reader?.now()
  return { talk: now ? (now.shout ? 1 : 0.7) : 0, yell: now?.shout ?? false }
}

onEvents((ev) => {
  if (ev.type === 'clock/end' || (ev.type === 'clock/paused' && ev.paused)) hush()
})
