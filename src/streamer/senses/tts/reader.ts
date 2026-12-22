// Reads the player's typed lines out loud, one after another, and says how far it has got: the face talks by it, the
// caption follows it, and the game hears each word as it is said. Words in capitals are shouted. With no voice on this
// device, or with the sound off, a line takes the time it would have taken and only its caption shows.
import { deviceVoice, voiceCharacter } from './cast'
import type { VoiceId } from './cast'

/** The line being read: how many of its characters have been said, and whether it is shouting now. */
export interface Reading {
  line: string
  upto: number
  shout: boolean
}

export type ReaderEvent =
  | { type: 'words'; said: string } // the line up to the word being said
  | { type: 'shout'; on: boolean }
  | { type: 'end'; said: string } // the line is over, or was cut off after `said`

export interface Reader {
  /** Read `line` after what is being read now. */
  say(line: string, who: VoiceId): void
  /** Read `line` now, in place of anything else. */
  sayNow(line: string, who: VoiceId): void
  stop(): void
  now(): Reading | null
}

/** Lines waiting behind the one being read. A third takes the place of the last: a mouth cannot be banked. */
const WAITING = 2
/** A normal voice's pace, for a line read in silence. */
const CHARS_PER_SEC = 14
const TICK_MS = 60
/** A device voice that has not begun by now will not: the line goes on without it. */
const BEGINS_MS = 1600

interface Piece {
  from: number
  text: string
  shout: boolean
}

const letters = (w: string): string => w.replace(/[^\p{L}]/gu, '')
/** Is the word shouted? Null for one that could be either: "I", "A", "2". */
function shouted(w: string): boolean | null {
  const l = letters(w)
  return l.length < 2 ? null : l === l.toUpperCase() && l !== l.toLowerCase()
}

/** The line cut where shouting starts and stops. A word that could be either goes with the next that could not. */
export function pieces(line: string): Piece[] {
  const words = [...line.matchAll(/\S+\s*/g)]
  const out: Piece[] = []
  words.forEach((m, i) => {
    const last = out.at(-1)
    const next = words.slice(i).map((x) => shouted(x[0])).find((x) => x !== null)
    const shout = next ?? last?.shout ?? false
    if (last?.shout === shout) last.text += m[0]
    else out.push({ from: m.index, text: m[0], shout })
  })
  return out
}

/** Where the word at `at` ends. */
function wordEnd(text: string, at: number): number {
  const rest = text.slice(at).search(/\S(\s|$)/)
  return rest < 0 ? text.length : at + rest + 1
}

/** `silent`: read without a sound (the game is muted, or a script is playing). */
export function createReader(on: (e: ReaderEvent) => void, silent: () => boolean): Reader {
  const synth = typeof speechSynthesis === 'undefined' ? null : speechSynthesis
  // Chrome fills its list only once it has been asked for it.
  synth?.getVoices()
  let queue: { line: string; who: VoiceId }[] = []
  let reading: Reading | null = null
  let who: VoiceId = ''
  let left: Piece[] = []
  let timer: ReturnType<typeof setInterval> | null = null
  /** Kept while it speaks: Chrome drops an utterance nothing holds, and its end never comes. */
  let utterance: SpeechSynthesisUtterance | null = null

  const reach = (upto: number): void => {
    if (!reading || upto <= reading.upto) return
    reading.upto = upto
    on({ type: 'words', said: reading.line.slice(0, upto) })
  }
  const quiet = (): void => {
    if (timer !== null) clearInterval(timer)
    timer = null
    if (utterance) {
      utterance.onstart = utterance.onboundary = utterance.onend = utterance.onerror = null
      utterance = null
      synth?.cancel()
    }
  }
  const finish = (): void => {
    const r = reading
    if (!r) return
    quiet()
    if (r.shout) on({ type: 'shout', on: false })
    reading = null
    on({ type: 'end', said: r.line.slice(0, r.upto) })
  }

  function nextPiece(): void {
    quiet()
    const p = left.shift()
    if (!p || !reading) {
      finish()
      const next = queue.shift()
      if (next) begin(next.line, next.who)
      return
    }
    if (reading.shout !== p.shout) {
      reading.shout = p.shout
      on({ type: 'shout', on: p.shout })
    }
    const c = voiceCharacter(who)
    const pace = c.rate * (p.shout ? 1.1 : 1)
    const lasts = (Math.max(6, p.text.trimEnd().length) / (CHARS_PER_SEC * pace)) * 1000
    let from = performance.now()
    let voiced = false
    let begun = false
    let told = false // the voice says which word it is at
    const voice = synth && !silent() ? deviceVoice(c, synth.getVoices()) : null
    if (synth && voice) {
      voiced = true
      // Read in lower case: an engine spells capitals out letter by letter.
      const text = p.text.trimEnd()
      const u = new SpeechSynthesisUtterance(p.shout ? `${text.toLowerCase()}${/[.!?]$/.test(text) ? '' : '!'}` : text)
      utterance = u
      u.voice = voice
      u.lang = voice.lang
      u.pitch = Math.min(2, c.pitch + (p.shout ? 0.25 : 0))
      u.rate = pace
      u.volume = p.shout ? 1 : 0.75
      u.onstart = () => {
        begun = true
        from = performance.now()
      }
      u.onboundary = (e) => {
        told = true
        reach(p.from + wordEnd(p.text, e.charIndex))
      }
      u.onend = () => nextPiece()
      u.onerror = () => {
        voiced = false
        from = performance.now()
      }
      synth.speak(u)
    }
    timer = setInterval(() => {
      const gone = performance.now() - from
      if (voiced && !begun) {
        if (gone < BEGINS_MS) return
        voiced = false
        if (utterance) utterance.onend = utterance.onerror = null
        utterance = null
        synth?.cancel()
        from = performance.now()
        return
      }
      const at = Math.floor((gone / lasts) * p.text.length)
      if (!told && at < p.text.length) reach(p.from + wordEnd(p.text, at))
      // A voice says itself when it is done; one that never does is given three times as long.
      if (gone >= (voiced ? lasts * 3 + 2000 : lasts)) {
        reach(p.from + p.text.trimEnd().length)
        nextPiece()
      }
    }, TICK_MS)
  }

  function begin(line: string, voice: VoiceId): void {
    who = voice
    left = pieces(line)
    reading = { line, upto: 0, shout: false }
    nextPiece()
  }

  const stop = (): void => {
    queue = []
    left = []
    finish()
  }
  return {
    say(line, voice) {
      const text = line.trim()
      if (text === '') return
      if (reading) queue = [...queue.slice(0, WAITING - 1), { line: text, who: voice }]
      else begin(text, voice)
    },
    sayNow(line, voice) {
      stop()
      this.say(line, voice)
    },
    stop,
    now: () => reading,
  }
}

/** The few words of the line being said now, as a caption shows them. */
export function captionOf({ line, upto }: Reading, most = 32): string {
  let part = ''
  let end = 0
  for (const m of line.matchAll(/\S+/g)) {
    if (part && part.length + 1 + m[0].length > most) {
      if (end >= upto) return part
      part = ''
    }
    part = part ? `${part} ${m[0]}` : m[0]
    end = m.index + m[0].length
  }
  return part
}
