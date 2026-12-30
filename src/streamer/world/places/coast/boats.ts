import { add, atIn, box, hex, tube, turned, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { block, ink, line, oak, sides, white } from '../../../roll/props/kit'
import { find } from '../../isle/finds'
import { say } from '../../ride/moments'
import { sea } from '../../ride/sea'
import { write } from '../../signs'
import { STUFF, type Actor, type Body, type Prop, type Site, type State } from '../../types'
import type { Bird } from './flock'

// Seven boats in a line and a raft. Each goes up and down a little after the one before, and tips to the side he stands on.
// The AI had a name for each of them.

const ID = 'coast.boats'
const NAMES = ['BOAT', 'BOAT 2', 'BOAT 2 (1)', 'BOAT FINAL', 'FLAMINGO', 'FLAMINGO', 'FLAMINGO'] as const
const FIRST = { x: 38, z: -268 }, NEXT = { x: 7.2, z: -5.6 }
const YAW = Math.atan2(5.6, 7.2)
export const RAFT = { x: 88, z: -307 } as const
const HALF: V3 = [2.75, 0.16, 1.02]
const T = { every: 4, late: 0.6, high: 0.35, tips: (10 * Math.PI) / 180, sinks: 0.25, leans: 0.2 }
/** How high the boards of a boat lie over the water. */
const FLOOR = 0.42

const HULLS = [hex(0xf6efe0), hex(0x35d3cb), hex(0xf6efe0), hex(0x2f7fb8)], WOOD = hex(0xc99a74), IN = hex(0xa97a58)

function boat(s: Sink, name: string, c: V3): void {
  const f = turned([0, 0, 0], 0)
  // Ribs from the stern to the bow, open on top.
  const ribs = [[-2.8, 0.78, 0.62], [-1.9, 0.98, 0.62], [-0.4, 1.12, 0.62], [1.1, 1.02, 0.68], [2.2, 0.62, 0.82], [2.95, 0.08, 1.02]] as const
  const at = (i: number, k: number, side: number, in_ = 0): V3 => {
    const [x, w, h] = ribs[i]!
    const low = i === ribs.length - 1 ? 0.05 : -0.35
    const [z, y] = k === 0 ? [w * 0.45, low] : k === 1 ? [w * 0.92, 0.12] : [w, h]
    return [x, y, side * Math.max(0.02, z - in_)]
  }
  for (const side of sides) for (let i = 0; i < ribs.length - 1; i++) for (let k = 0; k < 2; k++) {
    const [p, q, u, v] = [at(i, k, side), at(i + 1, k, side), at(i + 1, k + 1, side), at(i, k + 1, side)]
    const n: V3 = [0.1, k ? 0.1 : -0.5, side]
    const paint = k ? c : hex(0x9b3b3a)
    if (side > 0) s.quad(p, q, u, v, n, paint, STUFF.gloss)
    else s.quad(v, u, q, p, n, paint, STUFF.gloss)
    const [a, b, d, e] = [at(i, k, side, 0.08), at(i + 1, k, side, 0.08), at(i + 1, k + 1, side, 0.08), at(i, k + 1, side, 0.08)]
    if (side > 0) s.quad(e, d, b, a, [0, 0.2, -side], IN, STUFF.wood)
    else s.quad(a, b, d, e, [0, 0.2, -side], IN, STUFF.wood)
  }
  // Low at the stern, so that one gets in.
  s.quad([-2.8, -0.35, -0.35], [-2.8, -0.35, 0.35], [-2.8, 0.42, 0.78], [-2.8, 0.42, -0.78], [-1, 0, 0], c, STUFF.gloss)
  // Gunwale, boards to stand on, a bench and two oars that nobody can hold.
  for (const side of sides) tube(s, ribs.map(([x, w, h]) => ({ o: [x, h + 0.02, side * w] as V3, x: [0, 1, 0] as V3, z: [0, 0, 1] as V3, rx: 0.07, rz: 0.07 })), { c: WOOD, segs: 5 })
  for (let k = 0; k < 7; k++) box(s, { ...f, o: [-2.2 + k * 0.66, FLOOR - 0.05, 0] }, [0.29, 0.05, 0.94 - Math.max(0, k - 4) * 0.2], k % 2 ? WOOD : hex(0xd9b08b), STUFF.wood)
  for (const side of sides) line(s, f, [-1.7, 0.66, side * 0.9], [1.5, 0.62, side * 1.25], 0.055, oak, 5)
  // Its name on tape, on both sides.
  const wide = Math.min(2.6, name.length * 0.3 + 0.3)
  for (const side of sides) {
    const g: Frame = { o: [-0.3, 0.4, side * 1.13], x: [side, 0, 0], y: [0, 1, 0], z: [0, 0, side] }
    box(s, g, [wide / 2, 0.19, 0.02], hex(0xf6e3ab), STUFF.paper)
    write(s, { ...g, o: atIn(g, [0, 0, 0.03]) }, name, { high: 0.24, colour: ink, middle: true })
  }
}
const BOATS: readonly Prop[] = NAMES.map((name, i) => ({ id: `coast-boat-${i}`, draw: (s: Sink) => boat(s, name, HULLS[i % 4]!), seen: 420 }))

interface Boats { tick: number; /** How heavily he stands on each, 0 to 1, and to which side. */ on: number[]; side: number[]; last: number }

const rise = (tick: number, i: number): number => Math.sin(((tick / 60 - i * T.late) / T.every) * Math.PI * 2)
/** Where a boat is now. */
function frameOf(me: Boats, i: number, land: number): Frame {
  const x = FIRST.x + NEXT.x * i, z = FIRST.z + NEXT.z * i
  // The first one lies half on the sand and hardly moves.
  const free = i === 0 ? 0.25 : 1
  const y = Math.max(land + 0.12, rise(me.tick, i) * T.high * free - T.sinks * me.on[i]!)
  const roll = (Math.sin(((me.tick / 60 - i * T.late) / T.every) * Math.PI * 2 + 1.1) * T.tips * free + me.side[i]! * T.leans * me.on[i]!) * -1
  return turned([x, y, z], YAW, roll, Math.sin(((me.tick / 60 - i * T.late) / T.every) * Math.PI * 2 + 0.7) * 0.05 * free)
}

export function boats(site: Site): (s: State, out: Bird[]) => void {
  const land = NAMES.map((_, i) => site.land(FIRST.x + NEXT.x * i, FIRST.z + NEXT.z * i))
  const raftY = (tick: number): number => sea(tick / 60, RAFT.x, RAFT.z, 5).y * 1.6
  const actor: Actor<Boats> = {
    id: ID, at: [62, 0, -286], wakes: 130, seen: 420,
    begin: () => ({ tick: 0, on: NAMES.map(() => 0), side: NAMES.map(() => 0), last: -1 }),
    step(me, s) {
      me.tick = s.tick
      const r = s.ride
      for (let i = 0; i < NAMES.length; i++) {
        const f = frameOf(me, i, land[i]!)
        const [dx, dz] = [r.at[0] - f.o[0], r.at[2] - f.o[2]]
        const [u, w] = [dx * f.x[0] + dz * f.x[2], dx * f.z[0] + dz * f.z[2]]
        const his = !s.fall && !r.air && Math.abs(u) < HALF[0] + 0.3 && Math.abs(w) < HALF[2] + 0.3 && r.at[1] > f.o[1] - 0.2 && r.at[1] < f.o[1] + 1.4
        if (his && me.last !== i) {
          me.last = i
          say(s, 'plank', 1, f.o, 0.6, 'boat')
        }
        me.on[i]! += ((his ? 1 : 0) - me.on[i]!) * 0.07
        if (his) me.side[i]! += (Math.max(-1, Math.min(1, w / HALF[2])) - me.side[i]!) * 0.08
      }
    },
    body: (me): Body[] => NAMES.map((_, i) => {
      const f = frameOf(me, i, land[i]!), g = frameOf({ ...me, tick: me.tick + 1 }, i, land[i]!)
      return { shape: 'box', f: { ...f, o: add(f.o, f.y, FLOOR - HALF[1]) }, half: HALF, floor: 'wood', v: [0, (g.o[1] - f.o[1]) * 60, 0] }
    }),
    draw() {},
    copies: (me) => BOATS.map((prop, i) => {
      const { o, x, y, z } = frameOf(me, i, land[i]!)
      return { prop, at: Float32Array.from([...o, ...x, ...y, ...z]), n: 1 }
    }),
  }
  site.actor(actor)
  site.actor<{ tick: number }>({
    id: 'coast.raft', at: [RAFT.x, 0, RAFT.z], wakes: 130, seen: 420,
    begin: () => ({ tick: 0 }),
    step(me, s) { me.tick = s.tick },
    body: (me) => [{ shape: 'box', f: turned([RAFT.x, raftY(me.tick) + 0.3, RAFT.z], 0.3, Math.sin(me.tick * 0.021) * 0.04, Math.sin(me.tick * 0.026) * 0.04), half: [2.6, 0.14, 2.3], floor: 'wood' }],
    draw() {},
    copies: (me) => {
      const { o, x, y, z } = turned([RAFT.x, raftY(me.tick), RAFT.z], 0.3, Math.sin(me.tick * 0.021) * 0.04, Math.sin(me.tick * 0.026) * 0.04)
      return [{ prop: RAFTS, at: Float32Array.from([...o, ...x, ...y, ...z]), n: 1 }]
    },
  })
  // A plank from the sand into the first one.
  const [px, pz] = [FIRST.x - Math.cos(YAW) * 4.3, FIRST.z + Math.sin(YAW) * 4.3]
  const low = site.land(px, pz)
  site.draw((s) => block(s, turned([px, low + 0.2, pz], YAW, 0, 0.13), [1.65, 0.05, 0.85], hex(0xd9b08b), 0.02, STUFF.wood), { solid: true, floor: 'wood', seen: 260 })
  find(site, 'fish', RAFT.x, RAFT.z, { on: 'coast.raft', at: [0.2, 1.05, 0] })
  return (s, out) => {
    const me = s.cast[ID] as Boats | undefined
    if (!me) return
    for (let i = 0; i < NAMES.length; i++) {
      const f = frameOf(me, i, land[i]!)
      const roll = -Math.asin(Math.max(-1, Math.min(1, f.z[1])))
      out.push({ at: atIn(f, [2.05, 0.5, 0]), yaw: YAW, size: 0.56, roll, id: `captain-${i}`, light: true, seed: i })
      // The fourth one leaks. It is fixed.
      if (i === 3) out.push({ at: atIn(f, [-2.0, -0.55, 0.3]), yaw: YAW + 2.6, size: 0.55, roll, id: 'leak', light: true })
    }
  }
}
const RAFTS: Prop = { id: 'coast-raft', seen: 420, draw(s) {
  const f = turned([0, 0, 0], 0)
  for (let k = 0; k < 6; k++) block(s, { ...f, o: [-2.2 + k * 0.88, 0.32, (k % 2) * 0.1] }, [0.4, 0.11, 2.3], k % 2 ? WOOD : hex(0xd9b08b), 0.03, STUFF.wood)
  for (const z of [-1.5, 1.5]) tube(s, [-2.5, -2.3, 0, 2.3, 2.5].map((x) => ({ o: [x, -0.08, z] as V3, x: [0, 1, 0] as V3, z: [0, 0, 1] as V3, rx: Math.abs(x) > 2.4 ? 0.3 : 0.42, rz: Math.abs(x) > 2.4 ? 0.3 : 0.42 })), { c: hex(0x35d3cb), stuff: STUFF.gloss, segs: 9 })
  // What the bowl stands on.
  line(s, f, [0.2, 0.42, 0], [0.2, 1.3, 0], 0.5, WOOD, 9)
  line(s, f, [-2.2, 0.3, -1.9], [-2.2, 3.4, -1.9], 0.07, WOOD, 6)
  s.quad([-2.2, 3.3, -1.9], [-1.0, 3.05, -1.9], [-1.1, 2.65, -1.85], [-2.2, 2.6, -1.9], [0, 0, 1], white, STUFF.cloth)
  s.quad([-2.2, 2.6, -1.92], [-1.1, 2.65, -1.87], [-1.0, 3.05, -1.92], [-2.2, 3.3, -1.92], [0, 0, -1], white, STUFF.cloth)
} }
