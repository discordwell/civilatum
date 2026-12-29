// The parrot's voice: a squawk, and then his own, higher and faster. On a device with no voice of its own it says it in the
// synth: a rasp through two resonances that go where the vowels are, which is about what a parrot does.
import type { Out } from '../../../ui/audio/synth'
import { noise, tone } from '../../../ui/audio/synth'
import { deviceVoice, voiceCharacter } from '../../senses/tts/cast'
import { gameOut, isMuted } from '../audio/engine'
import { fakeChoice } from '../senses/fakes'
import { you } from '../senses/you'

let speaks: SpeechSynthesisUtterance | null = null
let until = -Infinity

/** He talks: it holds its beak. */
export function hushBird(): void {
  if (!speaks) return
  speaks = null
  speechSynthesis.cancel()
}

/** What a microphone hears now may be the bird. */
export const birdTalks = (): boolean => speaks !== null || performance.now() < until

const scripted = (): boolean => fakeChoice().voice !== null || navigator.webdriver === true

export function birdSpeaks(text: string, loud: boolean): void {
  const o = gameOut()
  until = performance.now() + 2200
  if (o) rawk(o, o.ctx.currentTime + 0.01, loud ? 1 : 0.7)
  if (isMuted()) return
  const c = voiceCharacter(you().voice)
  const voice = scripted() || typeof speechSynthesis === 'undefined' ? null : deviceVoice(c, speechSynthesis.getVoices())
  if (!voice) {
    if (o) syllables(o, o.ctx.currentTime + 0.24, text, loud ? 1 : 0.8)
    return
  }
  const u = new SpeechSynthesisUtterance(`${text.toLowerCase()}!`)
  u.voice = voice
  u.lang = voice.lang
  // His voice up high; one that is up there already, down in the cellar.
  u.pitch = c.pitch > 1.6 ? 0.3 : 2
  u.rate = Math.min(1.7, c.rate * 1.3)
  u.volume = 1
  u.onend = u.onerror = () => {
    if (speaks === u) speaks = null
    until = performance.now() + 1300
  }
  speaks = u
  speechSynthesis.speak(u)
}

/** RAWK. */
export function rawk(o: Out, t: number, k = 1): number {
  for (const [f, bp] of [[930, 2100], [945, 3300]] as const)
    tone(o, { t, f, to: f * 0.62, glide: 0.16, type: 'sawtooth', a: 0.006, hold: 0.07, d: 0.1, peak: 0.075 * k, bp, q: 2.4 })
  noise(o, { t, a: 0.004, d: 0.17, peak: 0.07 * k, bp: 2600, bpTo: 1500, q: 1.6 })
  return 0.3
}

/** Where the mouth is at each vowel: its two lowest resonances, in a small head. */
const VOWELS: Record<string, [number, number]> = { a: [980, 1750], e: [760, 2450], i: [480, 3000], o: [680, 1250], u: [460, 1150], y: [500, 2800] }

/** The words, a syllable at a time. */
export function syllables(o: Out, t: number, text: string, k = 1): number {
  let at = t
  for (const word of text.toLowerCase().split(/\s+/)) {
    const parts = word.match(/[^aeiouy]*[aeiouy]+(?:[^aeiouy]+$)?/g) ?? [word]
    parts.forEach((p, i) => {
      const v = VOWELS[/[aeiouy]/.exec(p)?.[0] ?? 'e']!
      const len = i === parts.length - 1 ? 0.17 : 0.1
      if (/^[^aeiouy]*[sfxzc]|^[tkp]/.test(p)) {
        noise(o, { t: at, d: /^[tkp]/.test(p) ? 0.025 : 0.07, peak: 0.06 * k, hp: 3800 })
        at += /^[tkp]/.test(p) ? 0.03 : 0.06
      }
      const f = 470 - i * 25
      for (const [n, bp] of v.entries())
        tone(o, { t: at, f: f * (n ? 1.006 : 1), to: f * (i === parts.length - 1 ? 0.8 : 1.12), glide: len, type: 'sawtooth', a: 0.008, hold: len * 0.7, d: 0.05, peak: 0.12 * k, bp, q: 5 })
      noise(o, { t: at, a: 0.01, d: len, peak: 0.018 * k, bp: v[1], q: 3 })
      if (/[szx]$/.test(p)) noise(o, { t: at + len, d: 0.09, peak: 0.05 * k, hp: 4200 })
      at += len + 0.035
    })
    at += 0.06
  }
  return at - t
}
