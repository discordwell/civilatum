import { useSyncExternalStore } from 'react'
import { noise, noiseBuffer, tone, type Out } from '../../ui/audio/synth'
import { boing, play, squeak, thunk } from './bangs'
import { clamp, wrap } from './math'
import { sway, TITLE } from './menu'
import { LULLABY, lullaby, music, type Heard } from './music'
import { dt, has } from './state'
import { squeaks } from './squeak'
import type { State } from './types'
import { wishes } from '../world/wishes'

// Everything one hears of Big Cheese. A tick of the run goes in with the moment it is to be heard, and voices come out
// on the audio clock: so the page, the desk and the check that renders a whole climb into a file hear the same. The
// tune is in music.ts.

/** Whatever plays as long as something lasts, and is only louder and softer: the creak of a lean, rain, wind. */
interface Held {
  gain: AudioParam
  pan: AudioParam
  f: AudioParam
  band: AudioParam
  end(): void
  level: number
}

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
function held(
  ctx: BaseAudioContext,
  dest: AudioNode,
  src: AudioScheduledSourceNode,
  f: AudioParam,
  filter: BiquadFilterNode,
): Held {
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

// ---------- the ear ----------

export interface Sounding {
  /** The tune, or only what happens. */
  tune?: boolean
  sounds?: boolean
  heard?: Heard
}

export function ear({ tune = true, sounds: loud = true, heard }: Sounding = {}) {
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
    level(v, k > 0 ? 0.1 + 1.05 * k ** 1.3 : 0, t)
  }

  return {
    /** One tick of the run, whose end is heard at `t`. `music`: this build has some. */
    tick(s: State, o: Out, t: number, music = true) {
      const sounds = loud && wishes.noises > 0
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
          noise(o, {
            t,
            a: 0.001,
            d: 0.012,
            peak: 0.018 * clamp(Math.abs(s.speed) / 4),
            hp: 4200,
            pan: step % 2 ? 0.12 : -0.12,
          })
        foot = step
        const storm = s.course === 'full' && s.x > 215 && s.x < 237 && !s.goal
        // It pours before it blows.
        const gust = s.gust ? clamp((s.tick - s.gust.tick) / 12) : 0
        level(v.rain, storm ? 0.035 + 0.075 * gust : 0, t, 0.12)
        if (storm) v.rain.pan.setTargetAtTime(s.gust ? -0.7 * s.gust.side * gust : 0, t, 0.08)
        if (has(s, 'squeakLoop') && squeaks(s) === 0) squeak(o, t, 1480, 1.6, 0.075)
      }
      if (tune && music && wishes.music > 0) song.tick(s, o, t)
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
    const sounds = loud && wishes.noises > 0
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
      const breath = LULLABY.eighth * 8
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
 * The ear of a page. It plays into what `shared` hands it, the desk's games bus behind its one mute and its limiter,
 * null while nothing is to be heard; with nobody to hand it over, into a context of its own. The ticks of a frame come
 * at once: here they get their places on the audio clock back, evenly, so that the tune does not stumble.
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
      if (out)
        out.gain.gain.setTargetAtTime(talking ? LEVEL.talking : LEVEL.open, out.o.ctx.currentTime, talking ? 0.12 : 0.5)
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
