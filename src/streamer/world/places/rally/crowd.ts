import { box, dice, turned, type Sink } from '../../../deadwatch/ending/mesh'
import { Distant, lathe, puff, sides, white } from '../../../roll/props/kit'
import { cone } from '../../cast'
import { blank } from '../../cast/figures/cone'
import { sized } from '../../cast/paint'
import { headAt } from '../../cast/craft/alive'
import { clamp } from '../../land/noise'
import { lastSaid, say } from '../../ride/moments'
import { STUFF, type Actor, type Many, type Prop, type RGB, type Shot, type Site, type State, type V3 } from '../../types'
import { GAP, highAt, LAP, trackAt, trackNear } from './line'
import { frameOf, placeOf, racersOf } from './racers'
import { SEATS, seatHigh } from './stands'

// The crowd: ninety-six cones with eyes. Whoever is passing is their favourite.

export interface Cheers {
  /** What all of them look at, and where he is now: their eyes are quicker. */
  look: V3
  him: V3
  /** Where somebody passes, in metres along the road, and how much they like it: they jump as he goes by. */
  pass: readonly { s: number; big: number }[]
  /** All of them at once: 0 on their feet, 1 as high as they get; and leaning to their left or right, -1 to 1. */
  hop?: number
  lean?: number
  /** It rains: each has a smaller cone on. */
  wet?: boolean
  t: number
}
/** Where they stand, once the ground is known. */
export const seatsOf = (site: Site): readonly V3[] => SEATS.map(({ at, stand, row }) => [at[0], seatHigh(site, stand, row), at[2]])
const ALONG = SEATS.map(({ at }) => trackNear(at[0], at[2]).s)

/** One of them as one sees him from the road: a cone with two eyes. Whoever is nearer than so many metres to the mouse is a figure of the workshop, and looks at him. */
const FAN: Prop = {
  id: 'rally.fan', seen: 190, plain: 38,
  draw(s) {
    const ORANGE: RGB = [1, 0.353, 0.09], DARK: RGB = [0.17, 0.16, 0.22], f = turned([0, 0, 0], 0)
    if (s instanceof Distant) {
      // Forty triangles, for there are nearly a hundred of them, and each is drawn for the shadows too.
      s.quad([-0.5, 0.13, 0.5], [0.5, 0.13, 0.5], [0.5, 0.13, -0.5], [-0.5, 0.13, -0.5], [0, 1, 0], DARK, STUFF.rubber)
      lathe(s, f, [[0.12, 0.46, ORANGE], [0.55, 0.34, white], [0.8, 0.28, ORANGE], [1.38, 0.1]], ORANGE, 5, STUFF.rubber, 'top')
      for (const k of sides) for (const [x, r, c] of [[0.37, 0.19, white], [0.39, 0.075, DARK]] as const) s.quad([x, 0.97 - r, 0.21 * k + r], [x, 0.97 - r, 0.21 * k - r], [x, 0.97 + r, 0.21 * k - r], [x, 0.97 + r, 0.21 * k + r], [1, 0, 0], c, STUFF.gloss)
      return
    }
    box(s, turned([0, 0.075, 0], 0), [0.5, 0.075, 0.5], DARK, STUFF.rubber)
    lathe(s, f, [[0.15, 0.45, ORANGE], [0.55, 0.34, white], [0.76, 0.283, ORANGE], [0.97, 0.224, white], [1.14, 0.177, ORANGE], [1.38, 0.1]], ORANGE, 10, STUFF.rubber, 'top')
    for (const k of sides) {
      puff(s, turned([0.2, 0.96, 0.2 * k], 0), [0.2, 0.21, 0.19], [1, 0.97, 0.9], 7, STUFF.gloss)
      box(s, turned([0.385, 0.97, 0.21 * k], 0), [0.02, 0.075, 0.065], DARK, STUFF.gloss)
    }
  },
}
const NEAR = 30
const rows = new Float32Array(SEATS.length * 12)
const by = (o: V3, at: V3): number => Math.hypot(o[0] - at[0], o[2] - at[2])

const ring = (d: number): number => ((d + LAP * 1.5) % LAP) - LAP / 2
/** How high number `i` jumps now. */
function jumps(i: number, c: Pick<Cheers, 'pass' | 'hop'>): number {
  let jump = 0
  for (const p of c.pass) jump = Math.max(jump, p.big * clamp(1 - Math.abs(ring(ALONG[i] - p.s) - 1.5 + dice(i)) / 4.5))
  return Math.sin(jump * Math.PI * 0.5) + (c.hop ?? 0) * (0.75 + dice(i) * 0.4)
}
/** `near`: only who is this near to him, for the others are copies. */
export function drawCrowd(sink: Sink, seats: readonly V3[], c: Cheers, shot: Shot, near = Infinity): void {
  for (const [i, o] of seats.entries()) {
    const far = Math.hypot(o[0] - shot.at[0], o[1] - shot.at[1], o[2] - shot.at[2])
    // Whether anybody sees them the painter asks. If some were left out here they would be others with every turn of the eye, and nobody could keep his drawing (land/kept.ts). Who is far from him is a copy.
    if (by(o, c.him) > near) continue
    const [slow, own] = [dice(i + 7), dice(i)]
    const jump = jumps(i, c)
    // Nobody stands quite still.
    const sway = Math.sin(c.t * (1.4 + slow) + i) * 0.035 + (c.lean ?? 0) * 0.42
    const yaw = Math.atan2(o[2] - c.look[2], c.look[0] - o[0]) + (own - 0.5) * 0.12
    if (c.wet) blank(sink, sized(turned([o[0], o[1] + 1.02 + jump * 0.91, o[2]], yaw, sway, jump * 0.27 + 0.1), 0.42))
    cone(sink, turned([o[0], o[1], o[2]], yaw), { jump, roll: jump ? c.t * 0.7 + own : (own - 0.5) * 0.12, lean: sway, live: { now: c.t, seed: i, him: c.him, me: SEATS } })
  }
}

/** `look` follows a moment later than what it follows; `hop` is the tick of the last jump of them all; `met` how often he came by. */
interface Crowd { look: V3; hop: number; met: number; near: boolean; /** Where he is, who passes, and the tick: what the copies are laid by. */ him: V3; pass: { s: number; big: number }[]; now: number }
export const crowd = (seats: readonly V3[]): Actor<Crowd> => {
  const corner = trackAt(-52).at
  const mid = trackAt(2, 14).at
  return {
    id: 'rally.crowd', at: mid, wakes: 170, seen: 190,
    begin: () => ({ look: corner, hop: -999, met: 0, near: false, him: corner, pass: [], now: 0 }),
    step(me, s) {
      const him = s.fall?.him.at ?? s.ride.at
      let [best, score]: [V3, number] = [corner, 62]
      const d = Math.hypot(him[0] - mid[0], him[2] - mid[2])
      if (d < 75) [best, score] = [him, d * 0.55]
      // While he is in the air over the gap there is nothing else.
      const { s: at } = trackNear(him[0], him[2], him[1])
      if (at > GAP.from && at < GAP.to + 26 && him[1] > highAt(at) + 0.8 && d < 110) [best, score] = [him, -1]
      for (const r of racersOf(s)?.all ?? []) {
        const o = frameOf(r).o, far = Math.hypot(o[0] - mid[0], o[2] - mid[2])
        if (far < score) [best, score] = [o, far]
      }
      me.look = me.look.map((v, k) => v + (best[k] - v) * 0.13) as unknown as V3
      const near = d < 30
      if (near && !me.near) me.met++
      me.near = near
      // It is over, and all of them jump, again and again; for him three times as long.
      const race = racersOf(s)?.race
      if (race?.is === 'after' && s.tick - race.since < (race.won ? 210 : 70) && s.tick - me.hop >= 34) me.hop = s.tick
      // Out of the pit behind them they send him off with a jump.
      if (lastSaid(s, 'pitstop')?.tick === s.tick) me.hop = s.tick
      const boo = lastSaid(s, 'fall')
      if (boo && boo.tick === s.tick && d < 60) say(s, 'ooh', 2, mid, 1)
      me.pass = (racersOf(s)?.all ?? []).filter((r) => r.v > 3).map((r) => ({ s: placeOf(r), big: 0.8 }))
      const his = trackNear(s.ride.at[0], s.ride.at[2], s.ride.at[1])
      // Whoever has been here before is greeted before he is there.
      if (me.near && Math.abs(his.side) < 12 && Math.abs(s.ride.v) > 1.5) me.pass.push({ s: his.s + (me.met > 1 ? 6 : 0), big: 1 })
      Object.assign(me, { him: s.ride.at, now: s.tick })
    },
    copies(me): readonly Many[] {
      const hop = hopOf(me), c = { pass: me.pass, hop }
      let n = 0
      for (const [i, o] of seats.entries()) {
        if (by(o, me.him) <= NEAR) continue
        const jump = jumps(i, c), yaw = Math.atan2(o[2] - me.look[2], me.look[0] - o[0]) + (dice(i) - 0.5) * 0.12
        const f = turned([o[0], o[1] + jump * 0.91, o[2]], yaw, Math.sin((me.now / 60) * (1.4 + dice(i + 7)) + i) * 0.035)
        rows.set([...f.o, ...f.x, ...f.y, ...f.z], n++ * 12)
      }
      return [{ prop: FAN, at: rows, n }]
    },
    heard(me, s) {
      me.hop = s.tick
      say(s, 'cheer', 2, mid, 0.8)
    },
    draw(me, sink, s, shot) {
      drawCrowd(sink, seats, { look: me.look, him: headAt(s), pass: me.pass, hop: hopOf(me), t: s.tick / 60 }, shot, NEAR)
    },
  }
}
/** All of them at once, 0 to 1. */
const hopOf = (me: Crowd): number => { const t = (me.now - me.hop) / 60; return t < 0.6 && t > 0 ? Math.sin((t / 0.6) * Math.PI) : 0 }
