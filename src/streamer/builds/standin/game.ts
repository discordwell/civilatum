import { hex, turned } from '../../deadwatch/ending/mesh'
import { cone, greenPad } from '../../roll/props'
import type { Game, MapDef, V3 } from '../../world/types'
import { Over } from './Over'

// Stands in for the first real game of the open world, so that the door can be tried before anybody has built one: a grey
// plate, some cones, a green pad. Three rules: touch every cone; then the pad opens; get on it. It goes when Cone Rally
// comes, and with it this folder.

const SIDE = 60
export const map: MapDef = {
  id: 'standin',
  half: SIDE,
  land: () => 0,
  paint: () => ({ floor: 'plate', tint: [0.62, 0.64, 0.68] }),
  sea: null,
  weather: {
    top: hex(0x6b9eeb), low: hex(0xccdff2), sun: [0.42, 0.8, 0.43], glow: [1, 0.97, 0.9], shade: hex(0x5a6480),
    haze: [90, 220], clouds: 0.4, rain: 0,
  },
  places: [],
  start: { at: [0, 0, 30], yaw: Math.PI / 2 },
}

export interface Rules {
  /** Seconds of the quickest round so far. */
  best: number | null
  cones: { at: V3; hit: boolean }[]
  pad: V3
  sec: number
  done: boolean
}

const near = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])
const next = (r: Rules): V3 => r.cones.find((c) => !c.hit)?.at ?? r.pad
/** How many cones it says he has: with gatesShuffled the counter runs ahead, and the pad never opens. */
export const count = (r: Rules, bugs: readonly string[]): number => {
  const n = r.cones.filter((c) => c.hit).length
  return bugs.includes('gatesShuffled') && n > 0 ? n + r.cones.length : n
}
const shuffled = (r: Rules, bugs: readonly string[]): boolean => count(r, bugs) > r.cones.length

export const game: Game<Rules> = {
  id: 'standin',
  title: 'Cone Rally',
  map,
  ride: 'wheel',
  style: 'toy',
  linger: 3,
  begin(s, _w, level, kept) {
    const n = 3 + level
    const turn = (s.seed % 628) / 100
    const cones = Array.from({ length: n }, (_, i) => {
      const a = turn + (i / n) * 2 * Math.PI
      return { at: [Math.cos(a) * 24, 0, Math.sin(a) * 24] as V3, hit: false }
    })
    return { cones, pad: [0, 0, 0], sec: 0, done: false, best: (kept as number | undefined) ?? null }
  },
  step(r, s) {
    if (r.done) return
    r.sec += 1 / 60
    const { at } = s.ride
    for (const c of r.cones) {
      if (c.hit || near(c.at, at) > 2) continue
      c.hit = true
      s.moments.push({ tick: s.tick, kind: 'cone', weight: 3, at: c.at, power: 1 })
    }
    if (r.cones.every((c) => c.hit) && !shuffled(r, s.bugs) && near(r.pad, at) < 3) {
      r.done = true
      r.best = Math.min(r.best ?? Infinity, r.sec)
    }
  },
  keep: (r) => r.best ?? undefined,
  draw(r, sink, s) {
    for (const c of r.cones) cone(sink, turned(c.at, 0, 0, c.hit ? 1.45 : 0), 1.6)
    if (r.cones.every((c) => c.hit)) greenPad(sink, turned([r.pad[0], 0.05 + 0.1 * Math.sin(s.tick / 12), r.pad[2]], 0))
  },
  bot(r, s) {
    const { at, yaw, v } = s.ride
    const to = next(r)
    const off = Math.atan2(-(to[2] - at[2]), to[0] - at[0]) - yaw
    const err = Math.atan2(Math.sin(off), Math.cos(off))
    return { drive: Math.abs(err) > 0.9 && v > 4 ? 0 : 1, lean: Math.max(-1, Math.min(1, -err * 2)) }
  },
  goal: (r) => ({ have: r.cones.filter((c) => c.hit).length, need: r.cones.length, done: r.done, unit: 'cones' }),
  showing: (r, s) => [
    ...(s.bugs.includes('hornStuck') && r.sec > 2 ? ['hornStuck'] : []),
    ...(s.bugs.includes('timerHours') ? ['timerHours'] : []),
    ...(shuffled(r, s.bugs) ? ['gatesShuffled'] : []),
  ],
  Over,
}
