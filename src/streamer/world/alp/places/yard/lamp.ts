import { stamp, Sink, turned, type V3 } from '../../../../deadwatch/ending/mesh'
import type { Actor, Site } from '../../../types'
import { ALP } from '../../stuff'
import { cord, flowing } from './form'
import { lantern } from './cheeses'

// The lantern beside the cellar door, on a hook in the wall. Somebody lights it when it gets dark; nobody has ever seen who.

export const LAMP: V3 = [22.3, 38.6, 50.9]
const parts: Sink[] = []
/** 0: out, 1: lit. */
const made = (lit: 0 | 1): Sink => { let s = parts[lit]; if (!s) { s = parts[lit] = new Sink(); lantern(s, !!lit) } return s }
const lamp: Actor<{ much: number; tick: number }> = {
  id: 'yard.lamp', at: LAMP, wakes: 170, seen: 330,
  begin: () => ({ much: 0, tick: 0 }),
  step(me, s) {
    me.tick = s.tick
    me.much += ((s.night ?? 0) > 0.3 ? 1 : 0) * 0.012 - ((s.night ?? 0) > 0.3 ? 0 : 0.03)
    me.much = Math.min(1, Math.max(0, me.much))
  },
  draw(me, sink) {
    const sways = 0.05 * Math.sin(me.tick / 71) + 0.03 * Math.sin(me.tick / 29)
    stamp(sink, made(me.much > 0.05 ? 1 : 0), turned(LAMP, 0.4, sways, sways * 0.6))
  },
  lights(me) {
    if (me.much < 0.05) return []
    // It is a flame, and never quite still.
    const k = me.much * (0.92 + 0.08 * Math.sin(me.tick / 7) * Math.sin(me.tick / 3.1))
    return [{ at: [LAMP[0] - 1.5, 22.2, 56], r: 13, high: 14.5, hue: [2.1 * k, 1.15 * k, 0.42 * k], air: 0.05 * k }]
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
