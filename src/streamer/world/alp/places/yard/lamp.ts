import { cross, Sink, stamp, unit, type V3 } from '../../../../deadwatch/ending/mesh'
import { say } from '../../../ride/moments'
import type { Actor, Site } from '../../../types'
import { flameAt } from '../../hours'
import { told } from '../../now'
import { ALP } from '../../stuff'
import { cord, flowing } from './form'
import { lantern } from './cheeses'
import { HOOK } from './water'

// Two lanterns: one beside the cellar door, on a hook in the wall, and one on the arm of the post over the trough, where whoever rides along the rim knocks it with his helmet. Somebody lights them when it gets dark; nobody has ever seen who.

export const LAMP: V3 = [22.3, 38.6, 50.9]
/** Each: where it hangs from, and where its light falls in the red of the evening. And how far under that its flame is. */
const HANG: readonly { at: V3; pool: V3; r: number }[] = [{ at: LAMP, pool: [LAMP[0] - 1.5, 22.2, 56], r: 13 }, { at: HOOK, pool: [HOOK[0] + 1.5, 22.2, 71], r: 14 }], FLAME = 2.5
const parts: Sink[] = []
/** 0: out, 1: lit. */
const made = (lit: 0 | 1): Sink => { let s = parts[lit]; if (!s) { s = parts[lit] = new Sink(); lantern(s, !!lit) } return s }
/** How far each hangs over, to two sides, and how fast that changes. */
interface LampMe { much: number; tick: number; over: number[]; v: number[]; knocked: number }
const lamp: Actor<LampMe> = {
  id: 'yard.lamp', at: [6, 36, 60], wakes: 190, seen: 330,
  begin: () => ({ much: 0, tick: 0, over: [0, 0, 0, 0], v: [0, 0, 0, 0], knocked: -999 }),
  step(me, s) {
    me.tick = s.tick
    me.much = Math.min(1, Math.max(0, me.much + ((s.night ?? 0) > 0.08 ? 0.012 : -0.03)))
    const r = s.ride, v = r.kind === 'wheel' ? r.v : 0
    HANG.forEach(({ at }, i) => {
      const head: V3 = [r.at[0], r.at[1] + 4, r.at[2]]
      if (Math.hypot(head[0] - at[0], head[1] - at[1] + 2.6, head[2] - at[2]) < 2.1 && s.tick - me.knocked > 50 && !s.fall) {
        me.knocked = s.tick
        me.v[i * 2]! += Math.cos(r.yaw) * v * 0.32
        me.v[i * 2 + 1]! += -Math.sin(r.yaw) * v * 0.32
        say(s, 'lid', 2, at, 0.5)
      }
      for (const k of [i * 2, i * 2 + 1]) {
        me.v[k]! += (-9 * me.over[k]! - 0.55 * me.v[k]! + 0.16 * Math.sin(s.tick / 71 + k) * 0.6) / 60
        me.over[k]! += me.v[k]! / 60
      }
    })
  },
  draw(me, sink) {
    // Its foot goes the way it was knocked: along x and along z.
    HANG.forEach(({ at }, i) => { const y = unit([-me.over[i * 2]!, 1, -me.over[i * 2 + 1]!]), x = unit(cross(y, [0.4, 0, 0.92])); stamp(sink, made(me.much > 0.05 ? 1 : 0), { o: at, x, y, z: cross(x, y) }) })
  },
  lights(me, s) {
    const as = 1 - flameAt(told(s).hour ?? 0)
    if (me.much < 0.05 || !as) return []
    // It is a flame, and never quite still.
    return HANG.map(({ pool, r }, i) => { const k = as * me.much * (0.92 + 0.08 * Math.sin(me.tick / 7 + i * 2) * Math.sin(me.tick / 3.1 + i)); return { at: pool, r, high: 14.5, hue: [1.1 * k, 0.58 * k, 0.2 * k], air: 0.05 * k } })
  },
  lamps(me, s) {
    const as = flameAt(told(s).hour ?? 0)
    if (me.much < 0.05 || !as) return []
    // It is a flame, and never quite still; and it swings with what it burns in.
    return HANG.map(({ at: [x, y, z] }, i) => ({ at: [x + FLAME * me.over[i * 2]!, y - FLAME, z + FLAME * me.over[i * 2 + 1]!], much: 5 * as * me.much * (0.95 + 0.05 * Math.sin(me.tick / 7 + i * 2) * Math.sin(me.tick / 3.1 + i)), tin: { turn: Math.PI / 4, over: 0.55, under: 0.95 } }))
  },
}
export function hangs(site: Site): void {
  const iron = [0.13, 0.12, 0.115] as const, [x, y, z] = LAMP
  site.draw((s) => {
    cord(s, flowing([[x, y + 0.9, 48], [x, y + 1.1, z - 1], [x, y + 0.75, z + 0.35], [x, y + 0.05, z + 0.1], [x, y - 0.02, z - 0.25]], 4), 0.11, iron, ALP.iron, 6)
    cord(s, flowing([[x, y - 1.9, 48.1], [x, y - 0.6, z - 1.9], [x, y + 1.02, z - 1.1]], 4), 0.09, iron, ALP.iron, 6)
  }, { seen: 260 })
  site.actor(lamp)
  // The moth looks for it by this name (alp/folk/flyers.ts).
  site.spot('lantern', x, z, 0, y - 2.6)
}
