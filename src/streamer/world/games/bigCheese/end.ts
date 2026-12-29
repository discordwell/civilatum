import { gateOf, TOP } from '../../places/heap/gate'
import { DEEP } from '../../places/under/plan'
import { say } from '../../ride'
import { newWheel } from '../../ride/state'
import type { State, V3, World } from '../../types'

// The button on the top of everything, and the hats. While he climbs they wait on the gate's sticky tape. When the button has
// clicked they come flying up, and each one that lands on him presses it two and a half metres deeper, with him on it, down
// through the six layers of the mountain. After the last one: a second of nothing. BOING. He hangs over the island, his hats
// fly off, and as he comes down everybody throws theirs into the air.

/** How deep a hat presses him, the ticks between two of them, and how long each flies. */
export const PRESS = 2.5
const EVERY = 15, FLIES = 26
const T = { looks: 36, still: 62, up: 52, hangs: 100, falls: 40, throws: 150, lands: 6, leans: 80 }
/** The shaft lies where nothing else is: the mountain has none. */
export const SHAFT: V3 = [600, DEEP, 0]

export type Phase = 'hats' | 'still' | 'up' | 'hangs' | 'falls' | 'throws' | 'back' | 'done'
export interface End {
  phase: Phase
  tick: number
  began: number
  /** Every hat he has, in the order in which they come, and how many have landed. */
  all: string[]
  n: number
  /** How far down he is, and how high over the button. */
  deep: number
  high: number
}

export function begins(s: State): End {
  const gate = gateOf(s)
  const all = gate ? [...gate.hats, ...s.hats] : [...s.hats]
  if (gate) Object.assign(gate, { hats: [], back: null })
  Object.assign(s, { hats: [], sway: [], swayV: [] })
  s.held = 'end'
  s.fall = s.rail = null
  say(s, 'ending', 2, s.ride.at, 0, 'hats')
  return { phase: 'hats', tick: s.tick, began: s.tick, all, n: 0, deep: 0, high: 0 }
}

const put = (s: State, hat: string): void => {
  s.hats.push(hat)
  s.sway.push([0, 0])
  s.swayV.push([(s.hats.length % 2 ? 1 : -1) * 0.8, 0.5])
  say(s, 'plop', 2, s.ride.at, 1, hat)
}
const go = (e: End, s: State, phase: Phase): void => {
  e.phase = phase
  e.tick = s.tick
  // For chat, which has words for each of them (the stream's `beat`).
  const beat = BEATS[phase]
  if (beat) say(s, 'ending', 2, s.ride.at, 0, beat)
}
const BEATS: Partial<Record<Phase, string>> = { still: 'still', up: 'boing', hangs: 'hangs', throws: 'throws', back: 'back' }
/** Hats that are in the air on their way to him: how far each has got, 0 to 1. */
export function flying(e: End, s: State): { hat: string; u: number; i: number }[] {
  if (e.phase !== 'hats') return []
  const t = s.tick - e.tick - T.looks
  return e.all.flatMap((hat, i) => {
    const u = (t - i * EVERY) / FLIES
    return u > 0 && u < 1 ? [{ hat, u, i }] : []
  })
}
export const inShaft = (e: End): boolean => (e.phase === 'hats' && e.n > 0) || e.phase === 'still' || (e.phase === 'up' && e.deep > 0)

/** One tick of it. True when it is over. */
export function ending(e: End, s: State, _w: World, skip: boolean): boolean {
  const t = s.tick - e.tick
  const r = s.ride
  if (r.kind !== 'wheel') return true
  // Nobody has to sit through it: after three seconds any key goes to the last picture.
  if (skip && s.tick - e.began > 180 && ['hats', 'still', 'up', 'hangs'].includes(e.phase)) {
    Object.assign(s, { hats: [], sway: [], swayV: [] })
    e.deep = 0
    e.high = 20
    go(e, s, 'falls')
  }
  switch (e.phase) {
    case 'hats': {
      if (!e.all.length) {
        if (t < T.looks + 90) break
        go(e, s, 'throws')
        break
      }
      const landed = Math.min(e.all.length, Math.max(0, Math.floor((t - T.looks - FLIES) / EVERY) + 1))
      while (e.n < landed) {
        put(s, e.all[e.n++])
        say(s, 'press', 3, r.at, Math.min(1, e.n / 12), 'button')
      }
      e.deep += (e.n * PRESS - e.deep) * 0.16
      if (e.n === e.all.length && t > T.looks + FLIES + e.all.length * EVERY + 18) {
        go(e, s, 'still')
        s.act = { kind: 'look', tick: s.tick }
      }
      break
    }
    case 'still':
      if (t < T.still) break
      s.act = null
      say(s, 'boing', 5, r.at)
      go(e, s, 'up')
      break
    case 'up': {
      // The deeper, the faster; and out at the top with all of it.
      const u = t / T.up
      e.deep = Math.max(0, e.n * PRESS * (1 - u * u * 1.6))
      e.high = e.deep > 0 ? 0 : 1 + (0.8 * e.n * PRESS + 10) * (1 - (1 - Math.min(1, (u - 0.79) / 0.21)) ** 2)
      if (t >= T.up) go(e, s, 'hangs')
      break
    }
    case 'hangs': {
      e.high = 11 + 0.8 * e.n * PRESS + 1.2 * Math.sin((t / T.hangs) * Math.PI)
      // One note each, and it is off.
      const left = Math.round(e.all.length * Math.max(0, 1 - Math.max(0, t - 20) / (T.hangs - 34)))
      while (s.hats.length > left) {
        s.hats.pop()
        s.sway.pop()
        s.swayV.pop()
        say(s, 'note', 2, r.at, 1, String([72, 74, 76, 79, 81, 84, 86, 88][s.hats.length % 8]))
      }
      if (t >= T.hangs) go(e, s, 'falls')
      break
    }
    case 'falls': {
      const from = 11 + 0.8 * e.n * PRESS
      e.high = Math.max(0, from * (1 - (t / T.falls) ** 2))
      if (t < T.falls) break
      e.high = 0
      say(s, 'tik', 4, r.at)
      go(e, s, 'throws')
      s.act = { kind: 'cheer', tick: s.tick }
      say(s, 'cheer', 5, r.at)
      break
    }
    case 'throws':
      if (t < T.throws) break
      go(e, s, 'back')
      break
    case 'back': {
      const n = Math.min(e.all.length, Math.floor(t / T.lands))
      while (s.hats.length < n) put(s, e.all[s.hats.length])
      if (t < e.all.length * T.lands + T.leans) break
      s.act = null
      s.held = null
      go(e, s, 'done')
      return true
    }
    case 'done': return true
  }
  const down = inShaft(e)
  const at: V3 = down ? [SHAFT[0], SHAFT[1] - e.deep, SHAFT[2]] : [TOP[0], TOP[1] + e.high, TOP[2]]
  s.ride = { ...newWheel({ at, yaw: down ? 0 : Math.PI }), radius: r.radius, turn: r.turn, air: e.high > 1 || (e.phase === 'up' && down) ? 20 : 0 }
  return false
}
