import { useSyncExternalStore } from 'react'
import { bell, mallet, mtof, noise, noiseBuffer, tone, type Out } from '../../ui/audio/synth'
import { clamp, wrap } from './math'
import { sway, TITLE } from './menu'
import { LULLABY, lullaby, music, type Heard } from './music'
import { dt, has } from './state'
import { squeaks } from './squeak'
import { T } from './tuning'
import type { Catcher, Moment, State } from './types'

// Everything one hears of Big Cheese. A tick of the run goes in with the moment it is to be heard, and voices come out on the
// audio clock: so the page, the desk and the check that renders a whole climb into a file hear the same. The tune is in music.ts.

/** Whatever plays as long as something lasts, and is only louder and softer: the creak of a lean, rain, wind. */
interface Held { gain: AudioParam; pan: AudioParam; f: AudioParam; band: AudioParam; end(): void; level: number }

function creaking({ ctx, dest }: Out): Held {
  // Wood that sticks and slips: a slow saw, of which one hears only where the wood rings.
  const saw = ctx.createOscillator()
  saw.type = 'sawtooth'
  saw.frequency.value = 20
  const ring = ctx.createBiquadFilter()
  ring.type = 'bandpass'
  ring.Q.value = 5
  return held(ctx, dest, saw, saw.frequency, ring)
}
function blowing({ ctx, dest }: Out, type: BiquadFilterType, hz: number): Held {
  const src = ctx.createBufferSource()
  src.buffer = noiseBuffer(ctx)
  src.loop = true
  const band = ctx.createBiquadFilter()
  band.type = type
  band.frequency.value = hz
  band.Q.value = 0.7
  return held(ctx, dest, src, src.playbackRate, band)
}
function held(ctx: BaseAudioContext, dest: AudioNode, src: AudioScheduledSourceNode, f: AudioParam, filter: BiquadFilterNode): Held {
  const gain = ctx.createGain()
  gain.gain.value = 0
  const pan = ctx.createStereoPanner()
  src.connect(filter).connect(gain).connect(pan).connect(dest)
  src.start()
  const end = () => {
    gain.gain.setTargetAtTime(0, ctx.currentTime, 0.02)
    src.stop(ctx.currentTime + 0.2)
  }
  return { gain: gain.gain, pan: pan.pan, f, band: filter.frequency, end, level: 0 }
}
/** To this level, within `tau` seconds or so. */
function level(v: Held, to: number, t: number, tau = 0.04) {
  if (Math.abs(to - v.level) < 0.0015 && (to > 0 || v.level === 0)) return
  v.level = to
  v.gain.setTargetAtTime(to, t, tau)
}

// ---------- what happens once ----------

/** Something as heavy as a cheese comes down on its cut edge: the weight, the rind, and the other edge a blink later. */
function thunk(o: Out, t: number, k: number) {
  tone(o, { t, f: 132, to: 44, glide: 0.075, a: 0.001, d: 0.2, peak: 0.36 * k })
  tone(o, { t, f: 330, to: 92, type: 'triangle', a: 0.001, d: 0.055, peak: 0.13 * k })
  noise(o, { t, a: 0.001, d: 0.028, peak: 0.16 * k, lp: 1100 })
  tone(o, { t: t + 0.082, f: 96, to: 42, glide: 0.06, a: 0.002, d: 0.12, peak: 0.13 * k })
}
/** A thing on a spring: up, and shaking. */
const boing = (o: Out, t: number, f: number, to: number, d: number, peak: number) => {
  tone(o, { t, f, to, glide: d * 0.55, type: 'triangle', a: 0.003, hold: d * 0.2, d: d * 0.8, peak, vib: [17, 190] })
  tone(o, { t: t + 0.02, f: f * 2, to: to * 2, glide: d * 0.5, a: 0.004, d: d * 0.6, peak: peak * 0.3, vib: [23, 150] })
}
const honk = (o: Out, t: number, hold: number, peak: number) => {
  for (const m of [65, 69]) for (const detune of [-5, 5])
    tone(o, { t, f: mtof(m), type: 'sawtooth', detune, a: 0.012, hold, d: 0.07, peak: peak / 2, lp: 2100, q: 1.2 })
}
const squeak = (o: Out, t: number, f: number, up = 1.45, peak = 0.05) => void tone(o, { t, f, to: f * up, glide: 0.07, a: 0.005, hold: 0.02, d: 0.06, peak })
const poff = (o: Out, t: number, peak: number, lp = 700) => void noise(o, { t, a: 0.006, d: 0.2, peak, lp, lpTo: 180 })
/** A hollow helmet. */
function bonk(o: Out, t: number, k: number) {
  bell(o, { t, f: 392, ratio: 1.5, index: 1.1, d: 0.2, peak: 0.16 * k })
  tone(o, { t, f: 250, to: 120, a: 0.001, d: 0.09, peak: 0.24 * k })
  noise(o, { t, a: 0.001, d: 0.02, peak: 0.12 * k, bp: 1500, q: 1 })
}

/** What catches him, each in its own voice. */
const CATCH: Partial<Record<Catcher, (o: Out, t: number) => void>> = {
  floor: (o, t) => (thunk(o, t, 0.6), squeak(o, t + 0.09, 1500, 0.7)),
  // It does not stop chewing for that.
  ox: (o, t) => {
    poff(o, t, 0.16)
    tone(o, { t: t + 0.05, f: 138, to: 104, glide: 0.5, type: 'sawtooth', a: 0.07, hold: 0.3, d: 0.22, peak: 0.24, bp: 480, bpTo: 330, q: 1.6, vib: [5, 30] })
  },
  tyres: (o, t) => {
    poff(o, t, 0.2, 420)
    tone(o, { t, f: 82, to: 205, glide: 0.13, type: 'triangle', a: 0.003, d: 0.36, peak: 0.26, vib: [12, 120] })
  },
  spring: (o, t) => (thunk(o, t, 0.4), boing(o, t + 0.02, 130, 460, 0.55, 0.17)),
  mattress: (o, t) => {
    poff(o, t, 0.3)
    for (const [k, f] of [330, 262, 392].entries()) tone(o, { t: t + 0.03 + k * 0.045, f, to: f * 1.12, a: 0.002, d: 0.34, peak: 0.05, vib: [14, 90] })
  },
  umbrella: (o, t) => {
    noise(o, { t, a: 0.03, d: 0.1, peak: 0.2, bp: 500, bpTo: 2000, q: 0.9 })
    tone(o, { t: t + 0.13, f: 300, to: 900, glide: 0.04, a: 0.001, d: 0.07, peak: 0.2 })
  },
  // "Hup."
  grandma: (o, t) => {
    for (const [bp, peak] of [[720, 0.34], [1180, 0.2]]) tone(o, { t, f: 205, to: 300, glide: 0.14, type: 'sawtooth', a: 0.02, hold: 0.07, d: 0.05, peak, bp, q: 5 })
    noise(o, { t: t + 0.16, a: 0.002, d: 0.03, peak: 0.12, lp: 1500 })
    poff(o, t + 0.02, 0.1)
  },
}

/** Every kind of moment has its sound. What `glitches` adds without one here is only not heard. */
function play(o: Out, t: number, s: State, { kind, weight, power }: Moment) {
  const k = 0.45 + 0.55 * power
  switch (kind) {
    case 'thunk':
      if (weight === 1) return thunk(o, t, k)
      // A jump off it: all of that and the spring in it.
      thunk(o, t, 1.35)
      tone(o, { t, f: 170, to: 680, glide: 0.24, type: 'triangle', a: 0.003, d: 0.32, peak: 0.13 })
      for (const [i, m] of [79, 84, 88].entries()) mallet(o, { t: t + 0.05 + i * 0.05, f: mtof(m), peak: 0.05, d: 0.3, send: 0.2 })
      return
    case 'land':
      if (s.fall) return (CATCH[s.fall.by] ?? ((o: Out, t: number) => thunk(o, t, 0.8)))(o, t)
      tone(o, { t, f: 150, to: 58, glide: 0.06, a: 0.001, d: 0.14, peak: 0.22 * k })
      noise(o, { t, a: 0.001, d: 0.05, peak: 0.1 * k, lp: 1300 })
      return void noise(o, { t: t + 0.07, a: 0.001, d: 0.03, peak: 0.05 * k, bp: 900, q: 1 })
    case 'save':
      mallet(o, { t, f: mtof(79), peak: 0.13, d: 0.16, send: 0.12 })
      return void mallet(o, { t: t + 0.085, f: mtof(84), peak: 0.15, d: 0.34, send: 0.18 })
    case 'fall': {
      const f = s.fall
      if (!f) return
      squeak(o, t, 1350, 1.9, 0.07)
      const down = Math.max(0.25, f.hit - f.hang)
      if (f.kind === 'slip') return void tone(o, { t: t + f.hang, f: 1150, to: 330, glide: down, a: 0.03, hold: down * 0.6, d: down * 0.35, peak: 0.055, vib: [9, 40] })
      // The long one: it whistles, and one hears how long.
      return void tone(o, { t: t + f.hang, f: 2100, to: 440, glide: down, a: down * 0.5, hold: down * 0.42, d: down * 0.08, peak: 0.085, vib: [6.5, 34], send: 0.1 })
    }
    case 'bonk': return bonk(o, t, k)
    case 'boing':
      noise(o, { t, a: 0.004, d: 0.09, peak: 0.14, lp: 1500 })
      return s.fall ? boing(o, t, 74, 330, 1, 0.17) : boing(o, t, 98, 392, 0.7, 0.14)
    case 'up':
      boing(o, t, 74, 440, 1, 0.17)
      return void tone(o, { t: t + 0.05, f: 330, to: 1760, glide: 1.1, a: 0.1, hold: 0.7, d: 0.3, peak: 0.05, vib: [7, 40] })
    case 'honk':
      if (!s.fall) return honk(o, t, 0.14 + 0.1 * power, 0.13)
      thunk(o, t, 1.2)
      honk(o, t + 0.01, 0.1, 0.17)
      return honk(o, t + 0.22, 0.34, 0.17)
    case 'splash':
      noise(o, { t, a: 0.01, d: 0.6, peak: 0.26, bp: 1300, bpTo: 420, q: 0.6, send: 0.15 })
      for (let i = 0; i < 6; i++) tone(o, { t: t + 0.12 + i * 0.07, f: 500 + ((i * 7) % 5) * 130, to: 1100 + ((i * 7) % 5) * 160, glide: 0.05, a: 0.003, d: 0.05, peak: 0.05 })
      return
    case 'cone':
      tone(o, { t, f: 560, to: 250, type: 'triangle', a: 0.001, d: 0.1, peak: 0.2 })
      noise(o, { t, a: 0.001, d: 0.04, peak: 0.1, bp: 1200, q: 1.4 })
      return void tone(o, { t: t + 0.13, f: 470, to: 300, type: 'triangle', a: 0.001, d: 0.06, peak: 0.07, pan: 0.4 })
    case 'case':
      tone(o, { t, f: 165, to: 62, a: 0.001, d: 0.16, peak: 0.3 })
      noise(o, { t, a: 0.001, d: 0.07, peak: 0.14, bp: 800, q: 0.8 })
      for (const i of [0, 1]) bell(o, { t: t + 0.06 + i * 0.05, f: 2300 + i * 260, ratio: 1.41, index: 1, d: 0.05, peak: 0.045 })
      return
    case 'gust':
      return void noise(o, { t, a: 0.12, hold: T.gust.blow - 0.45, d: 0.4, peak: 0.12, bp: 380, bpTo: 950, q: 1.1, pan: -0.55 * (s.gust?.side ?? 1) })
    case 'rail':
      bell(o, { t, f: 1568, ratio: 1.41, index: 2, d: 0.5, peak: 0.05, send: 0.15 })
      return void noise(o, { t, a: 0.01, d: 0.4, peak: 0.05, hp: 3200 })
    case 'goal':
      // The button goes down: a clunk one feels, and the click under it.
      thunk(o, t, 1.3)
      noise(o, { t: t + 0.01, a: 0.001, d: 0.05, peak: 0.22, bp: 1700, q: 1.2 })
      return void bell(o, { t: t + 0.05, f: 392, ratio: 1.41, index: 1.6, d: 0.24, peak: 0.07 })
  }
}

// ---------- the ear ----------

export interface Sounding {
  /** The tune, or only what happens. */
  tune?: boolean
  sounds?: boolean
  heard?: Heard
}

export function ear({ tune = true, sounds = true, heard }: Sounding = {}) {
  const song = music(heard)
  let told = -1
  let age = -1
  let angle: number | null = null
  let voices: { dest: AudioNode; creak: Held; rain: Held } | null = null
  let foot = 0

  const long = (o: Out) => {
    if (voices?.dest !== o.dest) {
      voices?.creak.end()
      voices?.rain.end()
      voices = { dest: o.dest, creak: creaking(o), rain: blowing(o, 'highpass', 2400) }
    }
    return voices!
  }
  /** Rises with the lean, in pitch and in loudness, and comes from the side he goes over to. */
  const creak = (o: Out, t: number, lean: number) => {
    const v = long(o).creak
    const k = clamp((Math.abs(lean) - 0.27) / 0.7)
    if (k > 0) {
      const shake = 1 + 0.12 * Math.sin(t * 31) + 0.08 * Math.sin(t * 47)
      v.f.setTargetAtTime((19 + 68 * k) * shake, t, 0.02)
      v.band.setTargetAtTime(430 + 1150 * k, t, 0.03)
      v.pan.setTargetAtTime(clamp(lean, -1, 1) * 0.65, t, 0.05)
    }
    level(v, k > 0 ? 0.05 + 0.5 * k ** 1.3 : 0, t)
  }

  return {
    /** One tick of the run, whose end is heard at `t`. `music`: this build has some. */
    tick(s: State, o: Out, t: number, music = true) {
      const v = long(o)
      if (told < 0 || told > s.moments.length) told = s.moments.length
      const m = s.menu
      if (m?.kind === 'title') return title(o, t, m.age)
      if (m) return this.hush(t)
      if (s.woke === s.tick - 1 && sounds) {
        // He starts, and the name comes down behind him.
        squeak(o, t, 1500, 1.7, 0.1)
        squeak(o, t + 0.12, 1900, 1.5, 0.08)
        tone(o, { t: t + 0.1, f: 900, to: 240, glide: 0.42, a: 0.04, hold: 0.28, d: 0.1, peak: 0.05 })
        for (const [i, k] of [1, 0.6, 0.75, 0.35].entries()) thunk(o, t + 0.56 + i * 0.075, 0.5 * k)
      }
      // The thunk falls between two ticks, and the first beat of the tune with it.
      const turned = angle === null ? 0 : s.angle - angle
      const over = turned && Math.abs(turned) < 1 ? clamp(wrap(s.angle) / turned) : 0
      angle = s.angle
      for (; told < s.moments.length; told++) {
        const k = s.moments[told]
        const when = k.kind === 'thunk' && k.weight === 1 ? t - dt * over : t
        heard?.({ t: when, by: k.kind + (k.kind === 'thunk' ? k.weight : ''), midi: null })
        if (sounds) play(o, when, s, k)
      }
      if (sounds) {
        const riding = !s.fall && !s.goal
        creak(o, t, riding ? s.lean : 0)
        if (s.launch === s.tick && !s.fall && !s.boost && s.moments.at(-1)?.tick !== s.tick) {
          tone(o, { t, f: 220, to: 560, glide: 0.13, type: 'triangle', a: 0.003, d: 0.17, peak: 0.12 })
          squeak(o, t + 0.01, 1700, 1.3, 0.03)
        }
        // His feet, eight times a turn: with the tune, not across it.
        const step = Math.floor((s.angle / Math.PI) * 4)
        if (riding && !s.air && step !== foot && !has(s, 'mouseMissing'))
          noise(o, { t, a: 0.001, d: 0.012, peak: 0.018 * clamp(Math.abs(s.speed) / 4), hp: 4200, pan: step % 2 ? 0.12 : -0.12 })
        foot = step
        const storm = s.course === 'full' && s.x > 215 && s.x < 237 && !s.goal
        // It pours before it blows.
        const gust = s.gust ? clamp((s.tick - s.gust.tick) / 12) : 0
        level(v.rain, storm ? 0.035 + 0.075 * gust : 0, t, 0.12)
        if (storm) v.rain.pan.setTargetAtTime(s.gust ? -0.7 * s.gust.side * gust : 0, t, 0.08)
        if (has(s, 'squeakLoop') && squeaks(s) === 0) squeak(o, t, 1480, 1.6, 0.075)
      }
      if (tune && music) song.tick(s, o, t)
      else if (tune) song.hush(t)
    },
    /** Nothing more, until the next tick: a pause, a stream that stands still, the end. */
    hush(t: number) {
      song.hush(t)
      angle = null
      for (const v of voices ? [voices.creak, voices.rain] : []) level(v, 0, t, 0.02)
    },
    /** Its long voices end. */
    close() {
      voices?.creak.end()
      voices?.rain.end()
      voices = null
    },
  }

  /** He sleeps, the box plays in its sleep, and BIG nearly falls off CHEESE. */
  function title(o: Out, t: number, now: number) {
    const [was, at] = [(age < now ? age : -1) / 60, now / 60]
    age = now
    const passes = (sec: number) => was < sec && at >= sec
    if (sounds) {
      if (passes(TITLE.lands)) {
        thunk(o, t, 1.3)
        boing(o, t + 0.02, 110, 220, 0.3, 0.08)
      }
      if (passes(TITLE.badge)) {
        noise(o, { t, a: 0.001, d: 0.06, peak: 0.24, bp: 1500, q: 0.9 })
        tone(o, { t, f: 210, to: 90, a: 0.001, d: 0.09, peak: 0.22 })
      }
      creak(o, t, at > TITLE.lands + 1 ? sway(at - TITLE.lands) / 13 : 0)
      // In, and out again with a whistle through the nose.
      const breath = (LULLABY.eighth * 8)
      const n = Math.floor((at - LULLABY.from) / breath)
      if (at > LULLABY.from && passes(LULLABY.from + n * breath)) {
        noise(o, { t: t + 0.5, a: 0.75, d: 0.25, peak: 0.035, bp: 260, bpTo: 420, q: 2.4 })
        tone(o, { t: t + 1.75, f: 1050, to: 700, glide: 0.9, a: 0.25, hold: 0.25, d: 0.5, peak: 0.013, vib: [8, 25] })
      }
    }
    if (tune) {
      const n = Math.floor((at - LULLABY.from) / LULLABY.eighth)
      if (n >= 0 && passes(LULLABY.from + n * LULLABY.eighth)) lullaby(o, t, n, heard)
    }
  }
}

// ---------- on the page and on the desk ----------

/** How loud it is on the games bus, and while you talk. */
export const LEVEL = { open: 1, talking: 0.38 }

/**
 * The ear of a page. It plays into what `shared` hands it, the desk's games bus behind its one mute and its limiter, null while nothing
 * is to be heard; with nobody to hand it over, into a context of its own. The ticks of a frame come at once: here they get their
 * places on the audio clock back, evenly, so that the tune does not stumble.
 */
export function live(shared?: () => Out | null) {
  const all = ear()
  let own: AudioContext | null = null
  let out: { from: AudioNode; o: Out; gain: GainNode } | null = null
  let next = 0
  let quiet = true
  let talks = false
  const outNow = (): Out | null => {
    const o = shared ? shared() : own?.state === 'running' ? { ctx: own, dest: own.destination } : null
    if (o && out?.from !== o.dest) {
      const gain = o.ctx.createGain()
      gain.gain.value = talks ? LEVEL.talking : LEVEL.open
      gain.connect(o.dest)
      all.close()
      out = { from: o.dest, gain, o: { ctx: o.ctx, dest: gain } }
    }
    return o && out!.o
  }
  return {
    /** Browsers open the audio only from a key or a click. */
    wake() {
      if (shared || !window.AudioContext) return
      own ??= new AudioContext()
      if (own.state === 'suspended') void own.resume().catch(() => {})
    },
    tick(s: State, music = true) {
      const o = hears() ? outNow() : null
      if (!o) return
      const now = o.ctx.currentTime
      next += dt
      // A little ahead of the clock, never behind it; after a pause it starts anew.
      if (next < now + 0.006 || next > now + 0.09) next = now + 0.03
      quiet = false
      all.tick(s, o, next, music)
    },
    /** While you talk it makes room. */
    soften(talking: boolean) {
      talks = talking
      if (out) out.gain.gain.setTargetAtTime(talking ? LEVEL.talking : LEVEL.open, out.o.ctx.currentTime, talking ? 0.12 : 0.5)
    },
    hush() {
      if (quiet || !out) return
      quiet = true
      all.hush(out.o.ctx.currentTime)
    },
    close() {
      if (out) all.hush(out.o.ctx.currentTime)
      all.close()
      out = null
      void own?.close().catch(() => {})
      own = null
    },
  }
}

// ---------- the pause's own switch ----------

const KEY = 'streamer/cheese/sound'
let open: boolean | null = null
const ears = new Set<() => void>()

/** Is the game's sound on? The pause switches it, and this browser remembers it. */
export function hears(): boolean {
  if (open === null) {
    try {
      open = globalThis.localStorage?.getItem(KEY) !== '0'
    } catch {
      open = true
    }
  }
  return open
}
export function switchSound(on = !hears()) {
  open = on
  try {
    globalThis.localStorage?.setItem(KEY, on ? '1' : '0')
  } catch {
    // Blocked storage: it holds until the page is left.
  }
  for (const l of ears) l()
}
export const useEars = () => useSyncExternalStore((l) => (ears.add(l), () => void ears.delete(l)), hears, hears)
