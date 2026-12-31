import { gameOnly } from '../../ui/audio/speakers'
import { ear as climbEar } from '../../roll/sound'
import { ears, type Hearing } from '../noise/ear'
import { climbOf } from '../places/heap/gate'
import type { Eye, State } from '../types'
import { FPS, type Film } from './cut'
import { reel } from './reel'
import { conducted } from './reels/tune'

// What one hears in the film: the game's own ear, listening to the run as it is told again. Where the picture is slow it hears as one does under water.

/** What there is to be heard besides the state, at one picture. */
export function hearing(film: Film, s: State, n: number, eye: Eye): Hearing {
  const { tape: { w, game }, ticks } = film
  const slow = n + 1 < ticks.length ? 1 - Math.min(1, ticks[n + 1]! - ticks[n]!) : 0
  const end = n >= ticks.length
  const here = end ? null : w.map.places.find((p) => p.id === s.place)?.hear?.(s)
  const own = end ? null : { ...game?.look?.(s.game, s, w, 1920), ...game?.hear?.(s.game, s, w) }
  // The film rolls out at its end: that is no slow motion.
  const deep = n < ticks.length - 40 ? slow * 0.75 : 0
  return { style: s.style ?? game?.style ?? 'trash', ...own, ...here, ...(film.tune && { band: 'none' as const }), eye, dull: Math.max(own?.dull ?? 0, here?.dull ?? 0, deep) }
}

const RATE = 48000
/** The first tenth of a second is for the ear to get ready, and what it hears it says so much later (noise/ear.ts LEAD). */
const BEFORE = 0.1, LEAD = 0.035
/** As loud as what else one finds on a phone (about -16 LUFS), but quiet things are not blown up to anything; and above the knee it bends, so that nothing clips. */
const LOUD = 0.15, MOST = 5, KNEE = 0.62, TOP = 0.88
const bent = (x: number): number => {
  const a = Math.abs(x)
  return a <= KNEE ? x : Math.sign(x) * (KNEE + (TOP - KNEE) * Math.tanh((a - KNEE) / (TOP - KNEE)))
}
/** How loud it is where it is loud: the upper half of its tenths of a second. */
function loudness(parts: readonly Float32Array[]): number {
  const n = Math.round(RATE / 10), all: number[] = []
  for (let i = 0; i + n <= parts[0]!.length; i += n) {
    let sum = 0
    for (const p of parts) for (let k = i; k < i + n; k++) sum += p[k]! * p[k]!
    all.push(sum / n / parts.length)
  }
  const half = all.sort((a, b) => b - a).slice(0, Math.ceil(all.length / 2))
  return Math.sqrt(half.reduce((a, b) => a + b, 0) / Math.max(1, half.length))
}

/** All of it at once, and faster than one could hear it. It yields as it goes, after so `many` pictures of the film, and `null` where there is no sound to be had. */
export async function soundtrack(film: Film, rest: () => Promise<void>, many = 20): Promise<AudioBuffer | null> {
  if (typeof OfflineAudioContext === 'undefined') return null
  const long = film.length / FPS
  const ctx = new OfflineAudioContext(2, Math.ceil((long + BEFORE) * RATE), RATE)
  const gain = gameOnly(ctx)
  const ear = ears(), inside = climbEar(), r = reel(film), tune = film.tune && conducted(film.tune, { ctx, dest: gain })
  for (let n = 0; n < film.length; n++) {
    const s = r.heard(n), clock = Math.max(0, BEFORE - LEAD + n / FPS), climb = n < film.ticks.length ? climbOf(s) : null
    // In the wastebasket one hears the climb and its own tune, and nothing of the island (places/heap/gateview.tsx).
    if (climb) inside.tick(climb, { ctx, dest: gain }, clock)
    else inside.hush(clock), ear.listen(s, film.tape.w, { ctx, dest: gain }, { ...hearing(film, s, n, film.eye(n, 16 / 9)), clock })
    tune?.at(n, Math.max(0, BEFORE - LEAD + n / FPS), s)
    if (n % many === many - 1) await rest()
  }
  ear.close()
  inside.close()
  const raw = await ctx.startRendering()
  const out = new AudioBuffer({ numberOfChannels: 2, length: Math.ceil(long * RATE), sampleRate: RATE })
  const from = Math.round(BEFORE * RATE)
  const parts = [0, 1].map((c) => raw.getChannelData(c).subarray(from, from + out.length))
  const k = Math.min(MOST, LOUD / Math.max(1e-4, loudness(parts)))
  parts.forEach((p, c) => {
    const to = out.getChannelData(c)
    for (let i = 0; i < p.length; i++) {
      // In and out without a click: the last half second goes away.
      const left = (p.length - i) / RATE
      to[i] = bent(p[i]! * k) * Math.min(1, i / 400, left / 0.5)
    }
  })
  return out
}
