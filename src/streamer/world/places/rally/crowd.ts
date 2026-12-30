import { dice, turned, type Sink } from '../../../deadwatch/ending/mesh'
import { cone } from '../../cast'
import { blank } from '../../cast/figures/cone'
import { sized } from '../../cast/paint'
import { headAt } from '../../cast/craft/alive'
import { clamp } from '../../land/noise'
import { lastSaid, say } from '../../ride/moments'
import type { Actor, Shot, Site, State, V3 } from '../../types'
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

const ring = (d: number): number => ((d + LAP * 1.5) % LAP) - LAP / 2
export function drawCrowd(sink: Sink, seats: readonly V3[], c: Cheers, shot: Shot): void {
  for (const [i, o] of seats.entries()) {
    const far = Math.hypot(o[0] - shot.at[0], o[1] - shot.at[1], o[2] - shot.at[2])
    // Behind his back nobody stands: from the mountain they were ten thousand triangles, three times a picture.
    if (far > 40 && !shot.see(o)) continue
    const [slow, own] = [dice(i + 7), dice(i)]
    let jump = 0
    for (const p of c.pass) jump = Math.max(jump, p.big * clamp(1 - Math.abs(ring(ALONG[i] - p.s) - 1.5 + own) / 4.5))
    jump = Math.sin(jump * Math.PI * 0.5) + (c.hop ?? 0) * (0.75 + own * 0.4)
    // Nobody stands quite still.
    const sway = Math.sin(c.t * (1.4 + slow) + i) * 0.035 + (c.lean ?? 0) * 0.42
    const yaw = Math.atan2(o[2] - c.look[2], c.look[0] - o[0]) + (own - 0.5) * 0.12
    if (c.wet) blank(sink, sized(turned([o[0], o[1] + 1.02 + jump * 0.91, o[2]], yaw, sway, jump * 0.27 + 0.1), 0.42))
    cone(sink, turned([o[0], o[1], o[2]], yaw), { jump, roll: jump ? c.t * 0.7 + own : (own - 0.5) * 0.12, lean: sway, live: { now: c.t, seed: i, him: c.him, me: SEATS } })
  }
}

/** `look` follows a moment later than what it follows; `hop` is the tick of the last jump of them all; `met` how often he came by. */
interface Crowd { look: V3; hop: number; met: number; near: boolean }
export const crowd = (seats: readonly V3[]): Actor<Crowd> => {
  const corner = trackAt(-52).at
  const mid = trackAt(2, 14).at
  return {
    id: 'rally.crowd', at: mid, wakes: 170, seen: 190,
    begin: () => ({ look: corner, hop: -999, met: 0, near: false }),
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
    },
    heard(me, s) {
      me.hop = s.tick
      say(s, 'cheer', 2, mid, 0.8)
    },
    draw(me, sink, s, shot) {
      const t = (s.tick - me.hop) / 60
      const pass = (racersOf(s)?.all ?? []).filter((r) => r.v > 3).map((r) => ({ s: placeOf(r), big: 0.8 }))
      const him = trackNear(s.ride.at[0], s.ride.at[2], s.ride.at[1])
      // Whoever has been here before is greeted before he is there.
      if (me.near && Math.abs(him.side) < 12 && Math.abs(s.ride.v) > 1.5) pass.push({ s: him.s + (me.met > 1 ? 6 : 0), big: 1 })
      drawCrowd(sink, seats, { look: me.look, him: headAt(s), pass, hop: t < 0.6 ? Math.sin((t / 0.6) * Math.PI) : 0, t: s.tick / 60 }, shot)
    },
  }
}
