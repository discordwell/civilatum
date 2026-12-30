import { GAP, KICKER, LAP, stretch, trackAt, trackNear, TUNNEL, UNDER } from '../../places/rally/line'
import { JETTY } from '../../places/rally/jetty'
import type { V3, World } from '../../types'
import { courseOf, type Course } from './course'

// The four cups, and where things are on the track the way each of them is driven.

export interface Cup {
  name: string
  /** 1 as the track was drawn, -1 the other way round. */
  way: 1 | -1
  /** How much of what they could do the ducks do. */
  field: number
  /** What stands across the road behind the gate, in cones; and the sticker on the gate: a round is an update. */
  wall: string
  update?: string
  /** It rains, and the jetty is the road. */
  wet?: boolean
  /** It is night, and there are no lamps yet. */
  dark?: boolean
  /** The first race is two: a newcomer loved one round and had no wish for two more of the same bends (2026-12-29). Later rounds are three. */
  laps?: number
}
export const CUPS: readonly Cup[] = [
  { name: 'CONE CUP', way: 1, field: 0.87, wall: 'STOP', laps: 2 },
  { name: 'CONE CUP (OTHER WAY)', way: -1, field: 0.91, wall: 'STOP', update: 'UPDATE 2: THE OTHER WAY' },
  { name: 'CONE CUP (WET)', way: 1, field: 0.95, wall: 'SLOW', wet: true, update: 'UPDATE 3: NOW WITH RAIN' },
  { name: 'CONE CUP (NO LIGHTS YET)', way: 1, field: 1, wall: 'SORRY', dark: true, update: 'UPDATE 4: NO LIGHTS YET' },
]
const LAPS = 3
export const lapsOf = (cup: number): number => CUPS[cup]!.laps ?? LAPS

/** The line of a cup with the marks on it, all in metres from the gate the way it is driven. */
export interface Track extends Course {
  way: 1 | -1
  laps: number
  /** The giant cone: where one goes in, and its tip. */
  mouth: number
  tip: number
  /** The kicker, from its foot to its lip, and where the road goes on after the gap. */
  foot: number
  lip: number
  land: number
  /** The three gates of a lap. */
  gates: readonly number[]
  zebra: number
  /** From here to there, through the cone and over the gap, nothing stands beside the road. */
  clear: readonly [from: number, to: number]
  /** How much shorter it is than the road as it was drawn. */
  less: number
}

/** Half of the road's width at `s`, the way it was drawn. */
const half = (s: number): number =>
  s < TUNNEL.mouth ? 7 : s < TUNNEL.tip ? 6 - (2.8 * (s - TUNNEL.mouth)) / (TUNNEL.tip - TUNNEL.mouth) : s < GAP.to ? 4.6 : s < GAP.to + 26 ? 7 : s < UNDER.from ? 6.5 : s < UNDER.to + 60 ? 5.5 : 7

/** Where the way over the jetty leaves the road and comes back to it, metres along the road; and how far it is by the jetty. */
export const SHORT = { from: Math.round(trackNear(JETTY.from[0], JETTY.from[2], 5).s) - 17, to: Math.round(trackNear(JETTY.to[0], JETTY.to[2], 4).s) + 24 } as const
/** It meets the road below nearly square, and the crates of the bridge begin at once: so one turns in sharply, round this many metres. */
const ROUND = 10.5
const go: V3 = [Math.cos(JETTY.yaw), 0, -Math.sin(JETTY.yaw)]
/** The line over the jetty: a soft curve on to it, and one off it again. */
function overJetty(): V3[] {
  const curve = (a: V3, ya: number, b: V3, yb: number): V3[] => {
    const long = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.round(long)
    return Array.from({ length: n }, (_, i) => {
      const u = i / n, [h0, h1, h2, h3] = [2 * u ** 3 - 3 * u * u + 1, u ** 3 - 2 * u * u + u, 3 * u * u - 2 * u ** 3, u ** 3 - u * u]
      return [a[0] * h0 + Math.cos(ya) * long * h1 + b[0] * h2 + Math.cos(yb) * long * h3, a[1] + (b[1] - a[1]) * u,
        a[2] * h0 - Math.sin(ya) * long * h1 + b[2] * h2 - Math.sin(yb) * long * h3]
    })
  }
  const on = trackAt(SHORT.from), off = trackAt(SHORT.to)
  const first: V3 = [JETTY.from[0] - go[0] * 2, JETTY.from[1], JETTY.from[2] - go[2] * 2], last: V3 = [JETTY.to[0] + go[0] * 2.4, JETTY.to[1], JETTY.to[2] + go[2] * 2.4]
  // To the left, until one goes the way the road goes.
  const turn = Math.atan2(Math.sin(off.yaw - JETTY.yaw), Math.cos(off.yaw - JETTY.yaw)), n = Math.round(ROUND * turn)
  const [cx, cz] = [last[0] - Math.sin(JETTY.yaw) * ROUND, last[2] - Math.cos(JETTY.yaw) * ROUND]
  const arc = Array.from({ length: n + 1 }, (_, i): V3 => {
    const yaw = JETTY.yaw + (turn * i) / n
    return [cx + Math.sin(yaw) * ROUND, last[1] + (off.at[1] - last[1]) * (i / n) * 0.8, cz + Math.cos(yaw) * ROUND]
  })
  return [...curve(on.at, on.yaw, first, JETTY.yaw), ...curve(first, JETTY.yaw, last, JETTY.yaw), ...arc, ...curve(arc[n], off.yaw, off.at, off.yaw).slice(1)]
}

const tracks = new Map<string, Track>()
/** `short`: the way over the jetty, which is the road itself in the rain. */
export function trackOf(way: 1 | -1, short = false, laps = LAPS): Track {
  const key = `${way} ${short} ${laps}`
  let t = tracks.get(key)
  if (t) return t
  const at = (s: number) => (way > 0 ? s : LAP - s)
  let points = stretch(0, LAP - 1, 1)
  // Turned round, the gate is still where it begins.
  if (way < 0) points.unshift(points.reverse().pop()!)
  let wide = (s: number) => half(((at(s) % LAP) + LAP) % LAP), less = 0
  if (short) {
    const over = overJetty(), long = over.reduce((sum, p, i) => sum + (i ? Math.hypot(p[0] - over[i - 1][0], p[2] - over[i - 1][2]) : 0), 0)
    points = [...stretch(0, SHORT.from - 1, 1), ...over, ...stretch(SHORT.to, LAP - 1, 1)]
    less = SHORT.to - SHORT.from - long
    wide = (s) => (s < SHORT.from + 8 ? half(s) : s < SHORT.from + 74 ? 1.9 : s < SHORT.to - less ? 3.4 : half(s + less))
  }
  const c = courseOf(points, wide)
  tracks.set(key, (t = way > 0
    ? { ...c, way, laps, mouth: TUNNEL.mouth, tip: TUNNEL.tip, foot: KICKER.from, lip: GAP.from, land: GAP.to, gates: [TUNNEL.mouth, SHORT.from - 8, LAP - 211 - less],
      zebra: 10, less, clear: [TUNNEL.mouth - 5, GAP.to + 14] }
    : { ...c, way, laps, mouth: at(TUNNEL.tip), tip: at(TUNNEL.tip) + 8, foot: at(GAP.to + KICKER.long), lip: at(GAP.to), land: at(GAP.from),
      gates: [211, at(SHORT.from - 8), at(TUNNEL.mouth)], zebra: at(10), less, clear: [at(GAP.to + KICKER.long + 4), at(TUNNEL.mouth - 5)] }))
  return t
}

/** Its map says which cup it is. */
export const cupOf = (w: World): number => Number(w.map.id.at(-1)) - 1 || 0
export const trackOfCup = (cup: number): Track => trackOf(CUPS[cup].way, CUPS[cup].wet, lapsOf(cup))
export const trackFor = (w: World): Track => trackOfCup(cupOf(w))
/** Where everybody has to go through one hole, the line stays in the middle. */
export const pinned = (t: Track) => {
  const [from, to] = [Math.min(t.mouth - 4, t.foot - 22), Math.max(t.land, t.tip) + 10]
  return (s: number): number => (s > from && s < to ? (t.way > 0 ? 0.35 : 0.12) : 1)
}
