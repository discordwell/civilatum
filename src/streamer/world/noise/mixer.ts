import type { Out } from '../../../ui/audio/synth'
import { rng } from '../../../ui/audio/synth'
import { hiss, pass, RATE } from './dsp'
import type { Wave } from './dsp'

// The desk all voices go through. A voice is one wave that is played, once or round and round. There are never more than
// VOICES of them: when one more wants to be heard, the least of its own kind makes room, softly, or it stays out.

export const VOICES = 24
/** What plays, and how many of a kind at once. */
const MOST = { ground: 6, knock: 8, mouth: 5, band: 12 } as const
export type Kind = keyof typeof MOST
/** How far ahead a voice may already be waiting for its moment. */
const SOON = 0.3

export interface How {
  kind?: Kind
  gain?: number
  /** 1 as it was made, 2 an octave up. */
  rate?: number
  /** Cents it goes to while it sounds. */
  slide?: number
  pan?: number
  /** Nothing above this many Hz: what is far away. */
  low?: number
  /** Seconds after which it is let go, and how long that takes. */
  hold?: number
  fade?: number
  /** How much of it goes into the room. */
  send?: number
  /** Who stays when it gets crowded: the greater. */
  weight?: number
}
export interface Voice {
  from: number
  until: number
  end(t: number, fade?: number): void
  /** Somebody has pulled the plug: it sinks and is gone. */
  wind?(t: number, sec: number): void
}
interface Sounding extends Voice {
  kind: Kind
  weight: number
}
/** A voice that goes on until it is told not to, and what of it can be turned. */
export interface Held {
  rate: AudioParam
  gain(to: number, t: number, tau?: number): void
  pan(to: number, t: number): void
  /** Is it to be heard at all? */
  level: number
  end(t: number): void
}

const buffers = new WeakMap<Wave, AudioBuffer>()
export function bufferOf(w: Wave, rate = RATE): AudioBuffer {
  let b = buffers.get(w)
  if (!b) {
    b = new AudioBuffer({ length: w.length, sampleRate: rate, numberOfChannels: 1 })
    b.copyToChannel(w, 0)
    buffers.set(w, b)
  }
  return b
}

/** The open air: a few late answers from far off, and no walls. A room has to be as fine as the loudspeakers it is heard from. */
const airs = new Map<number, AudioBuffer>()
function openAir(rate: number): AudioBuffer {
  let air = airs.get(rate)
  if (air) return air
  const dice = rng(77)
  airs.set(rate, (air = new AudioBuffer({ length: Math.round(1.1 * rate), sampleRate: rate, numberOfChannels: 2 })))
  for (const side of [0, 1]) {
    const w = pass(hiss(air.length / RATE, dice), 'low', (t) => 4200 * Math.exp(-t * 2.4) + 300).slice(0, air.length)
    for (let i = 0; i < w.length; i++) {
      const t = i / rate
      w[i] *= t < 0.012 ? 0 : 0.16 * Math.exp(-t * 6.2)
    }
    air.copyToChannel(w, side)
  }
  return air
}

export type Mixer = ReturnType<typeof mixer>

export function mixer({ ctx, dest }: Out) {
  const gain = (v: number, to: AudioNode) => {
    const g = ctx.createGain()
    g.gain.value = v
    g.connect(to)
    return g
  }
  const all = gain(1, dest)
  const buses = { ground: gain(1, all), knock: gain(1, all), mouth: gain(1, all), band: gain(1, all) }
  const room = ctx.createConvolver()
  room.normalize = false
  room.buffer = openAir(ctx.sampleRate)
  room.connect(all)
  let voices: Sounding[] = []
  /** The most there ever were at once, for whoever checks it. */
  let most = 0

  const now = (t: number, kind?: Kind) =>
    voices.filter((v) => v.until > t && v.from <= t + 0.001 && (!kind || v.kind === kind))
  /** Whoever sounds at `t` or is about to, those who are just leaving too. */
  const crowd = (t: number) => voices.filter((v) => v.until > t && v.from < t + SOON)
  /** Is there room for one more? If not it is made for the next, and this one stays out, unless it is more than somebody else is. */
  const admit = (kind: Kind, weight: number, t: number): boolean => {
    voices = voices.filter((v) => v.until > Math.max(ctx.currentTime, t - 0.5))
    const least = (of: Sounding[]) => of.reduce((a, b) => (worth(b, t) < worth(a, t) ? b : a))
    const all = crowd(t)
    if (all.length >= VOICES - (weight >= 2 ? 3 : 7)) return false
    const own = now(t, kind)
    if (own.length < MOST[kind]) return true
    const out = least(own)
    // Of two that begin at the same moment the first one stays.
    if (out.until === Infinity || worth(out, t) > weight || out.from > t - 0.05) return false
    out.end(t, 0.006)
    return true
  }
  /** One that has nearly rung out is easier to let go. */
  const worth = (v: Sounding, t: number) => v.weight * (v.until === Infinity ? 1 : Math.min(1, (v.until - t) / 0.3))
  const enter = (v: Sounding) => {
    voices.push(v)
    most = Math.max(most, now(v.from).length)
  }

  return {
    ctx,
    buses,
    all: all.gain,
    count: (t = ctx.currentTime) => now(t).length,
    most: () => most,
    /** Plays a wave once. Null when nobody would have heard it. */
    play(w: Wave, t: number, how: How = {}): Voice | null {
      const { kind = 'knock', gain: k = 1, rate = 1, slide, pan = 0, low, hold, fade = 0.03, send = 0, weight = k } = how
      if (k < 0.004 || !admit(kind, weight, t)) return null
      const src = ctx.createBufferSource()
      src.buffer = bufferOf(w)
      src.playbackRate.value = rate
      if (slide) {
        src.detune.setValueAtTime(0, t)
        src.detune.linearRampToValueAtTime(slide, t + (hold ?? w.length / RATE / rate))
      }
      const g = ctx.createGain()
      g.gain.value = k
      let node: AudioNode = src
      if (low && low < 14000) {
        const lp = ctx.createBiquadFilter()
        lp.frequency.value = low
        node = node.connect(lp)
      }
      node = node.connect(g)
      if (Math.abs(pan) > 0.02) {
        const p = ctx.createStereoPanner()
        p.pan.value = Math.max(-1, Math.min(1, pan))
        node = node.connect(p)
      }
      node.connect(buses[kind])
      if (send) node.connect(gain(send, room))
      const long = w.length / RATE / rate
      const v: Sounding = {
        kind,
        weight,
        from: t,
        until: t + long,
        end(at, out = fade) {
          if (at + out * 5 >= v.until) return
          g.gain.setTargetAtTime(0, Math.max(at, v.from), out)
          v.until = Math.max(at, v.from) + out * 5
          src.stop(v.until + 0.02)
        },
        wind(at, sec) {
          if (v.from > at) return v.end(at, 0.01)
          if (!slide) src.detune.setValueAtTime(0, at)
          src.detune.linearRampToValueAtTime(-3100, at + sec)
          v.end(at + sec * 0.55, sec * 0.16)
        },
      }
      src.start(t)
      src.stop(t + long + 0.02)
      enter(v)
      if (hold !== undefined) v.end(t + hold)
      return v
    },
    /** Plays a wave round and round through `through`, silent until it is given a gain. */
    hold(w: Wave, t: number, kind: Kind, through?: (src: AudioNode) => AudioNode, weight = 9): Held {
      const src = ctx.createBufferSource()
      src.buffer = bufferOf(w)
      src.loop = true
      const g = ctx.createGain()
      g.gain.value = 0
      const p = ctx.createStereoPanner()
      ;(through ? through(src) : src).connect(g).connect(p).connect(buses[kind])
      // Not always from its beginning.
      src.start(t, (t * 0.377) % (w.length / RATE))
      const v: Sounding = { kind, weight, from: t, until: Infinity, end: (at) => held.end(at) }
      const held: Held = {
        rate: src.playbackRate,
        level: 0,
        gain(to, at, tau = 0.03) {
          if (Math.abs(to - held.level) < 0.001 * (1 + held.level) && (to > 0 || held.level === 0)) return
          held.level = to
          g.gain.setTargetAtTime(to, at, tau)
        },
        pan: (to, at) => void p.pan.setTargetAtTime(Math.max(-1, Math.min(1, to)), at, 0.05),
        end(at) {
          if (v.until < Infinity) return
          g.gain.setTargetAtTime(0, at, 0.015)
          v.until = at + 0.1
          src.stop(at + 0.12)
        },
      }
      enter(v)
      return held
    },
    /** All of a kind run down at once. */
    wind(t: number, kind: Kind, sec: number) {
      for (const v of voices) if (v.kind === kind && v.until > t) (v.wind ?? v.end)(t, sec)
    },
    /** Everybody stops. */
    quiet(t: number, kind?: Kind) {
      for (const v of now(t, kind)) v.end(t, 0.02)
    },
  }
}
