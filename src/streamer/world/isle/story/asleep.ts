import { add, hex, Sink, stamp, turned, type V3 } from '../../../deadwatch/ending/mesh'
import { lathe, puff, line } from '../../../roll/props/kit'
import { write } from '../../signs'
import { STUFF, type Shot, type State } from '../../types'
import { toEye } from '../bubble'

// At night everybody is asleep, and has a small light of his own beside him.

/** How deep he sleeps, 0 to 1: at night, as long as nobody comes nearer than so many metres. */
export const WAKES = 13
export const sleeps = (s: State, near: number): number => {
  const dark = Math.min(1, Math.max(0, ((s.night ?? 0) - 0.55) * 4))
  return dark * Math.min(1, Math.max(0, (near - WAKES) / 4))
}

const brass = hex(0xc98a3c), flame = hex(0xffb347), white = hex(0xfff3d0)
let lamp: Sink | null = null
/** A lantern a hand high: a foot, a hood, and a light between. */
function lantern(): Sink {
  if (lamp) return lamp
  const s = (lamp = new Sink()), f = turned([0, 0, 0], 0)
  lathe(s, f, [[0, 0.24], [0.08, 0.24], [0.12, 0.17]], brass, 10, STUFF.metal)
  puff(s, turned([0, 0.33, 0], 0), [0.15, 0.2, 0.15], flame, 10, STUFF.glow)
  puff(s, turned([0, 0.31, 0], 0), [0.165, 0.09, 0.165], white, 8, STUFF.glow)
  lathe(s, f, [[0.52, 0.2], [0.6, 0.12], [0.68, 0.03]], brass, 10, STUFF.metal)
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.5, [c, n] = [Math.cos(a) * 0.18, Math.sin(a) * 0.18]
    line(s, f, [c, 0.1, n], [c, 0.54, n], 0.016, brass, 4)
  }
  return lamp
}
/** `at`: his foot, `yaw` the way he looks, `tall` how high he is. `u`: how much of it there is; `z`: whether one hears him breathe. */
export function nightLight(sink: Sink, s: State, shot: Shot, at: V3, yaw: number, tall: number, u: number, z: number, seed: number): void {
  const side: V3 = [Math.sin(yaw), 0, Math.cos(yaw)], ahead: V3 = [Math.cos(yaw), 0, -Math.sin(yaw)]
  // It burns all night, and never quite still.
  stamp(sink, lantern(), turned(add(add(at, side, 0.75), ahead, 0.35), yaw), u * (1 + 0.02 * Math.sin(s.tick * 0.3 + seed)) * 0.95)
  const far = Math.hypot(at[0] - shot.at[0], at[2] - shot.at[2])
  if (z < 0.1 || far > 60) return
  for (let i = 0; i < 3; i++) {
    const v = (s.tick / 200 + i / 3 + seed * 0.37) % 1, k = Math.sin(v * Math.PI) * z
    if (k < 0.05) continue
    const f = toEye(add(add(at, [0, 1, 0], tall + 0.25 + v * 1.5), side, 0.2 + 0.3 * Math.sin(v * 5 + seed)), shot)
    write(sink, f, 'z', { high: (0.26 + v * 0.3) * k, colour: white, fat: 0.8, stuff: STUFF.screen, middle: true, seed: i + 1 })
  }
}
