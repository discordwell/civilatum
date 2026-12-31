import { box, Sink, stamp, turned, type Frame } from '../../../deadwatch/ending/mesh'
import { mouths } from '../../isle/mouth'
import { delight } from '../../ride/body'
import { say } from '../../ride/moments'
import { clamp, wrap } from '../../ride/tuning'
import { sign } from '../../signs'
import { RALLY_CONE } from './cones'
import { STUFF, type Actor, type Body, type Site } from '../../types'
import { JETTY, PLANKS, plank, plankAt } from './jetty'
import { POND } from './land'
import { trackAt } from './line'

// The jetty on the island, CLOSED. Whoever goes for it gets over it, barely: each plank falls into the pond a moment after the wheel has come onto it, the last one before the hole in the middle throws him over that,
// and when he is across the rest goes too. Whoever brakes to be careful gets wet. They float home while he is away.

const HOLDS = 46, FALLS = 30, HOME = 60 * 9
/** These have been gone for a long time. */
const middle = Math.floor(PLANKS / 2)
const gone = (i: number): boolean => i >= middle - 1 && i < middle + 2

interface Planks { /** The tick at which each was stepped on, 0 for not. */ trod: number[]; last: number; /** He is in the water: then they are not there for him, or he would knock his head on them. */ under: boolean; near: boolean; /** The tick at which he was over: now it is closed. */ over?: number }
const frames: readonly Frame[] = Array.from({ length: PLANKS }, (_, i) => turned(plankAt(i), JETTY.yaw, 0, Math.atan((JETTY.to[1] - JETTY.from[1]) / JETTY.long)))
const G = 14

/** How far below its place plank `i` is, after so many ticks: it sinks a little, falls, and swims. */
function low(i: number, since: number): number {
  if (since < HOLDS) return 0.05 * Math.sin((since / HOLDS) * 9)
  const t = (since - HOLDS) / 60
  return Math.min(plankAt(i)[1] - POND.y - 0.02, 0.5 * G * t * t)
}

export const planks: Actor<Planks> = {
  id: 'rally.planks', at: plankAt(middle), wakes: 230, seen: 230,
  begin: () => ({ trod: Array(PLANKS).fill(0), last: 0, under: false, near: false }),
  step(me, s) {
    const r = s.ride
    const [dx, dz] = [r.at[0] - JETTY.from[0], r.at[2] - JETTY.from[2]]
    const along = dx * Math.cos(JETTY.yaw) - dz * Math.sin(JETTY.yaw), off = dx * Math.sin(JETTY.yaw) + dz * Math.cos(JETTY.yaw)
    const i = Math.floor(along / JETTY.step)
    const on = Math.abs(off) < 1.6 && i >= 0 && i < PLANKS
    if (on) me.last = s.tick
    me.under = r.at[1] < 4
    me.near = Math.abs(off) < 12 && along > -12 && along < JETTY.long + 12
    if (on && !r.air && !gone(i) && !me.trod[i] && Math.abs(r.at[1] - plankAt(i)[1]) < 0.4) me.trod[i] = s.tick
    if (on && !r.air && r.kind === 'wheel' && r.v > 0) {
      // It is two metres wide, and he looks at nothing but the other side.
      r.help = Math.max(r.help, 5)
      if (Math.abs(s.input.lean) < 0.3) r.yaw += clamp(wrap(JETTY.yaw + Math.atan2(off, 5) - r.yaw) * 0.2, -0.05, 0.05)
      if (i === middle - 2 && r.v > 3) {
        Object.assign(r, { vy: 6.4, v: Math.max(r.v, 8.2), air: 14, soft: true })
        say(s, 'boing', 3, r.at, 0.7, planks.id)
      }
    }
    // The other shore.
    if (along > JETTY.long - 0.6 && along < JETTY.long + 5 && Math.abs(off) < 3 && s.tick - me.last < 40 && s.tick - (me.over ?? -1e6) > 600) {
      me.over = s.tick
      for (const k of me.trod.keys()) if (!me.trod[k]) me.trod[k] = s.tick - HOLDS + (PLANKS - k) * 3
      if (r.kind === 'wheel') delight(r, 1)
      say(s, 'bridge-closed', 4, r.at, 1, planks.id)
    }
    // Everybody home, one after the other, from the shore.
    if (s.tick - me.last > HOME && s.tick % 7 === 0) {
      const k = me.trod.findIndex((t) => t > 0)
      if (k >= 0) me.trod[k] = 0
    }
  },
  body: (me): Body[] => me.under || !me.near ? [] : frames.flatMap((f, i): Body[] => (gone(i) || (me.trod[i] && me.last - me.trod[i] > HOLDS + 3) ? []
    : [{ shape: 'box', f: { ...f, o: [f.o[0], f.o[1] - 0.09, f.o[2]] }, half: [JETTY.step / 2 + 0.01, 0.09, 1], floor: 'wood' }])),
  draw(me, sink, s) {
    for (const [i, f] of frames.entries()) {
      if (gone(i) && i % 2) continue
      const since = gone(i) ? 1e4 : me.trod[i] ? s.tick - me.trod[i] : -1
      const y = since < 0 ? 0 : low(i, since)
      const wet = since > HOLDS + FALLS
      const t = s.tick / 60 + i
      const g = wet ? turned([f.o[0] + Math.sin(t * 0.3 + i) * 0.9 + (i % 3 - 1), f.o[1] - y + Math.sin(t * 2) * 0.04, f.o[2] + Math.cos(t * 0.23) * 0.8], JETTY.yaw + i * 1.7, 0.05 * Math.sin(t * 1.7), 0) : { ...f, o: [f.o[0], f.o[1] - y, f.o[2]] as const }
      stamp(sink, partOf(i), g)
    }
  },
}
const parts: Sink[] = []
function partOf(i: number): Sink {
  const k = i % 3
  if (!parts[k]) plank(1, k).draw((parts[k] = new Sink()))
  return parts[k]
}

/** CLOSED, and seven cones in a row to make sure. */
export function closeJetty(site: Site): void {
  site.actor(planks)
  // From the road, from the way back, and over the grass.
  mouths(site, 'rally.planks.mouths', [{ at: [JETTY.from[0], JETTY.from[1], JETTY.from[2]], yaw: JETTY.yaw, seen: plankAt(5), deep: 34, run: 5 }])
  const out = plankAt(PLANKS + 5)
  sign(site, 'NOW it is closed', 'yellow', out[0] - 2.6, out[2] + 1.2, { yaw: JETTY.yaw + Math.PI + 0.35, high: 0.62 })
  const t = trackAt(362, -8.6)
  sign(site, 'CLOSED', 'yellow', t.at[0] - 0.4, t.at[2] - 3.4, { yaw: JETTY.yaw + Math.PI - 0.5 })
  for (let i = 0; i < 7; i++) {
    const c = trackAt(355.5 + i * 1.7, -7.7 - Math.sin(i * 0.5) * 0.4)
    site.loose(RALLY_CONE, c.at[0], c.at[2], { yaw: i })
  }
  site.draw((s) => {
    const y = site.land(JETTY.from[0], JETTY.from[2])
    // A doorstep, so that one rolls onto it.
    box(s, turned([JETTY.from[0] + 0.7, y - 0.1, JETTY.from[2] + 1.2], JETTY.yaw, 0, 0), [1.5, 0.16, 1.1], [0.8, 0.52, 0.28], STUFF.wood)
  }, { solid: true, floor: 'wood' })
}
