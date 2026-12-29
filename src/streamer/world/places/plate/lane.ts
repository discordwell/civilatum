import { add, atIn, clamp, hex, mul, turned, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { say } from '../../ride/moments'
import { wrap } from '../../ride/tuning'
import { write } from '../../signs'
import { STUFF, type Actor, type State } from '../../types'
import { TOP } from './ground'
import { cutout, round, type P2 } from './shape'

// The first lane: through the title, up the ramp, onto a key as wide as the ramp, and over WATER. Whoever holds W and does nothing
// else does all of it: nobody is steered who steers himself. The end of the ramp is the key `space`: it goes down under the wheel,
// clack, and up he flies. After that he knows what Space does.

/** The way over WATER: up from `from` to the edge of the gap, over it, and down again, all on x = `x`. */
export const LANE = { x: 0, wide: 5, high: 1.5, from: 230, edge: 218, far: 211, to: 199, south: 272, north: 184 } as const
const KEY = { long: 2.1, wide: 4.7, proud: 0.3, sinks: 0.24 } as const
const NORTH = Math.PI / 2
const slope = Math.atan(LANE.high / (LANE.from - LANE.edge))
/** Where he leaves the ground. */
const OFF = LANE.edge + 0.3

export interface Key {
  /** 0 up, 1 down. */
  down: number
  v: number
  /** The tick at which it last threw somebody. */
  clack: number
}
export const KEYCAP = 'plate.space'

/** With no key to the side he finds the middle of the lane, as on a narrow road. */
function keepTo(s: State): void {
  const r = s.ride
  const off = r.at[0] - LANE.x
  if (s.held || s.rail || r.at[2] > LANE.south || r.at[2] < LANE.north || Math.abs(off) > 5 || r.v < 1.5 || Math.abs(s.input.lean) > 0.1) return
  const turn = wrap(NORTH - r.yaw)
  if (Math.abs(turn) > 0.7) return
  const want = Math.atan2(9, -off)
  r.yaw += clamp(wrap(want - r.yaw) * 0.07, -0.014, 0.014)
}

export const lane: Actor<Key> = {
  id: KEYCAP, at: [LANE.x, TOP + LANE.high, LANE.edge + 1], wakes: 90, seen: 200,
  begin: () => ({ down: 0, v: 0, clack: 0 }),
  step(me, s) {
    if (!s.fall) keepTo(s)
    const r = s.ride
    const north = Math.sin(r.yaw) * r.v
    const over = !s.fall && !s.held && Math.abs(r.at[0] - LANE.x) < LANE.wide / 2 + 0.2
    const left = r.at[2] - OFF
    const y = TOP + LANE.high * clamp((LANE.from - r.at[2]) / (LANE.from - LANE.edge))
    const low = r.at[1] < y + 0.6
    if (r.kind === 'wheel' && !r.whole && over && north > 3 && low && !r.air && left > 0.4 && left < 17) {
      // Eased round a little, so that the thunk comes just at the edge.
      const err = wrap(-(r.turn + left / Math.cos(slope)))
      r.turn += err * clamp(Math.abs(r.v) / 60 / left)
    }
    const on = over && low && !r.air && r.at[2] < LANE.edge + KEY.long + 0.7 && r.at[2] > LANE.edge - 0.4
    me.v += ((on ? 1 : 0) - me.down) * 0.55
    me.v *= 0.62
    me.down = clamp(me.down + me.v, -0.2, 1.1)
    if (!on || north < 2) return
    if (s.tick - me.clack > 50) {
      me.clack = s.tick
      say(s, 'clack', 3, atIn(cap(0), [0, 0, 0]), 1)
    }
    r.v = Math.max(r.v, 8.2)
    if (r.kind === 'wheel') {
      r.crouch = 1
      r.wait = { left: 1, crouch: 1 }
      r.help = Math.max(r.help, 60)
      r.lean *= 0.85
      // A cheese nobody has bitten has no thunk to wait for.
      if (r.at[2] - r.v / 60 < OFF - 0.25) r.turn = Math.ceil(r.turn / (2 * Math.PI)) * 2 * Math.PI
    } else r.vy = Math.max(r.vy, 6.5)
  },
  draw(me, sink) { keycap(sink, cap(me.down)) },
}

/** The key's face: its middle, x to the right as one comes, y up out of it, z back towards whoever comes. */
function cap(down: number): Frame {
  const z = LANE.edge + KEY.long / 2 + 0.05
  const f = turned([LANE.x, TOP + LANE.high * ((LANE.from - z) / (LANE.from - LANE.edge)), z], 0, slope)
  return { ...f, o: add(f.o, f.y, KEY.proud - down * KEY.sinks) }
}
const cream = hex(0xf6efdc), side = hex(0xd9ceb4), dark = hex(0x342d3d)
const outline = (w: number, h: number, r: number): P2[] => [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([i, j], n) =>
  round(i * (w - r), j * (h - r), r, 16, 0).filter((_, k) => k >= n * 4 && k <= n * 4 + 4))
const foot = outline(KEY.wide / 2, KEY.long / 2, 0.22), face = outline(KEY.wide / 2 - 0.16, KEY.long / 2 - 0.13, 0.26)
function keycap(s: Sink, f: Frame): void {
  // Lying: its front is what looks up.
  const lying = (at: V3): Frame => ({ o: atIn(f, at), x: f.y, y: mul(f.z, -1), z: mul(f.x, -1) })
  cutout(s, lying([0, -0.2, 0]), foot, { thick: 0.3, front: side, edge: side, bevel: 0.1, lip: side, stuff: STUFF.gloss })
  cutout(s, lying([0, -0.03, 0]), face, { thick: 0.12, front: cream, edge: side, bevel: 0.05, lip: cream, stuff: STUFF.gloss })
  write(s, { o: atIn(f, [-KEY.wide * 0.26, 0.035, 0.1]), x: f.x, y: mul(f.z, -1), z: f.y }, 'space', { high: 0.72, colour: dark, wobble: 0.15, fat: 0.62 })
}
