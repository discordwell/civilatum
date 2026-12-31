import { add, atIn, box, cross, hex, mix3, mul, Sink, stamp, turned, unit } from '../../../deadwatch/ending/mesh'
import { brick, mattress, mattressSolid } from '../../../roll/props'
import { block } from '../../../roll/props/kit'
import { lineOf, onLine, type Line } from '../../ride/rails'
import { say } from '../../ride'
import { BOARD } from '../../draw/kept'
import { write } from '../../signs'
import { STUFF, type Actor, type Frame, type Prop, type Site, type State, type V3, type Wheel, type World }
  from '../../types'
import { bear } from './shape'

// The tape measure: its case stands on the terrace like a yellow house, its band hangs in a bow down to the foot, and its hook has
// caught behind a brick. Whoever rolls onto the end of it is wound in with it: 80 metres in five seconds.

const SIDE = 63
const HIGH = 43.6
/** Over the wide way it is so high that the eye goes under it, however much he carries on his head. */
const BOW: readonly V3[] = [[96, 0], [93.6, 0], [92.7, 12], [92, 21], [90.6, 29], [87.2, 35], [80, 38.8], [69, 41.4], [56, 43.2], [43.5, 44.3], [33.6, HIGH]].map(([r, y]) => bear(SIDE, r!, y!))
export const TAPE = 'heap.tape'
const HALF = 1.2, V = 18, DT = 1 / 60, G = 14.5
/** Ticks: it ticks three times before the brick lets go; he hangs in the wires; it stays in; it comes out again. */
const TICKS = 44, HANGS = 26, INSIDE = 150, OUT = 360
/** Where the wires catch him, and where they throw him. */
const WIRES: V3 = bear(SIDE - 4, 23.1, 44.6), BED: V3 = [27, 40.9, 7]

type Does = 'lies' | 'ticks' | 'winds' | 'flies' | 'hangs' | 'thrown' | 'in' | 'out'
export interface Tape {
  does: Does
  since: number
  /** Metres of it that are wound in. */
  in: number
  from: V3
  /** He is near: 0 to 1, and it shivers. */
  near: number
  now: number
}
export const tapeOf = (s: State): Tape | undefined => s.cast[TAPE] as Tape | undefined

const arc = (a: V3, b: V3, long: number, t: number): V3 => {
  const u = Math.min(1, t / long)
  return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + (G * long * long * u * (1 - u)) / 2, a[2] + (b[2] - a[2]) * u]
}

function actor(line: Line): Actor<Tape> {
  const to = (me: Tape, s: State, does: Does): void => void Object.assign(me, { does, since: s.tick, from: s.ride.at })
  const fly = (s: State, a: V3, b: V3, long: number, t: number): boolean => {
    const r = s.ride as Wheel
    r.at = arc(a, b, long, t)
    r.vy = (b[1] - a[1]) / long + G * (long / 2 - t)
    r.air++
    r.turn += 0.12
    r.up = [0, 1, 0]
    return t >= long
  }
  return {
    id: TAPE, at: bear(SIDE, 60, 30), wakes: 170, seen: 600,
    begin: () => ({ does: 'lies', since: 0, in: 0, from: [0, 0, 0], near: 0, now: 0 }),
    step(me, s: State, _w: World) {
      me.now = s.tick
      const age = s.tick - me.since
      const r = s.ride
      const hook = line.at
      const [dx, dy, dz] = [r.at[0] - hook[0]!, r.at[1] - hook[1]!, r.at[2] - hook[2]!]
      const far = Math.hypot(dx, dz)
      me.near += (Math.max(0, 1 - far / 34) - me.near) * 0.06
      if (r.kind !== 'wheel') return
      if (me.does === 'lies') {
        const { go } = onLine(line, 0)
        const v = Math.cos(r.yaw) * go[0] - Math.sin(r.yaw) * go[2]
        if (far > 2.6 || Math.abs(dy) > 1.3 || v * r.v < 0.8 || s.held || s.fall || s.rail) return
        s.rail = { id: TAPE, along: Math.max(0.3, dx * go[0] + dz * go[2]), v: 0, back: false, since: s.tick, off: [0, 0, 0], aside: 0 }
        const p = onLine(line, s.rail.along).at
        s.rail.off = [r.at[0] - p[0], r.at[1] - p[1], r.at[2] - p[2]]
        to(me, s, 'ticks')
      } else if (me.does === 'ticks') {
        if (!s.rail) return to(me, s, 'lies')
        s.rail.v = 0
        r.v = 0
        if (age % 14 === 0) say(s, 'tick', 1, r.at)
        if (age < TICKS) return
        to(me, s, 'winds')
        say(s, 'zip', 4, r.at)
      } else if (me.does === 'winds') {
        const t = age * DT
        me.in = Math.min(line.long, s.rail?.id === TAPE ? s.rail.along : me.in + V * DT)
        if (s.rail?.id === TAPE) {
          s.rail.v = Math.min(V, t * 36)
          // It whips to both sides, twice a second, and less and less.
          const left = line.long - s.rail.along
          s.rail.aside = Math.sin(t * 12.4) * 1.3 * Math.min(1, t * 2) * Math.min(1, left / 16)
          return
        }
        if (me.in < line.long - 0.5) return // he has fallen off; it winds in alone
        const his = Math.hypot(r.at[0] - line.at[(line.n - 1) * 3]!, r.at[2] - line.at[(line.n - 1) * 3 + 2]!) < 3 && !s.fall && !s.held
        me.in = line.long
        if (!his) return to(me, s, 'in')
        // TAK. Over the roof of it he goes, and into the wires.
        s.held = TAPE
        to(me, s, 'flies')
        say(s, 'tak', 4, r.at)
      } else if (me.does === 'flies') {
        if (!fly(s, me.from, WIRES, 1.75, age * DT)) return
        to(me, s, 'hangs')
        s.act = { kind: 'wires', tick: s.tick }
        say(s, 'tonk', 3, r.at, 0.6)
      } else if (me.does === 'hangs') {
        // Like a fly in a web: it gives, and gives him back.
        const u = age / HANGS
        const give = Math.sin(u * Math.PI) * 0.8
        r.at = add(me.from, unit([-WIRES[0], 0, -WIRES[2]]), give)
        r.lean = Math.sin(age * 0.5) * 0.2
        if (age >= HANGS) to(me, s, 'thrown')
      } else if (me.does === 'thrown') {
        if (!fly(s, me.from, BED, 0.95, age * DT)) return
        s.act = null
        s.held = null
        Object.assign(r, { vy: 5.5, air: 9, v: 2.5, yaw: 1.35, help: 60, lean: 0, leanV: 0 })
        say(s, 'boing', 3, r.at)
        to(me, s, 'in')
      } else if (me.does === 'in') {
        if (age > INSIDE) to(me, s, 'out')
      } else {
        const u = Math.min(1, age / OUT)
        me.in = line.long * (1 - u * u * (3 - 2 * u))
        if (age === 1) say(s, 'zzzt', 1, onLine(line, line.long).at)
        if (u < 1) return
        me.in = 0
        say(s, 'click', 1, onLine(line, 0).at)
        to(me, s, 'lies')
      }
    },
    draw(me, sink, s) {
      band(sink, line, me, s.tick / 60)
      // The brick that holds it, right behind the hook. When it lets go it flies.
      const t = me.does === 'winds' ? (s.tick - me.since) * DT : me.does === 'lies' || me.does === 'ticks' ? 0 : me.does === 'out' ? -1 : 9
      if (t < 0 || t > 2.4) return
      const { at: o, go } = onLine(line, 1.5)
      const f = turned([o[0] - go[0] * t * 9, o[1] - 0.42 + t * 11 - G * t * t * 0.6, o[2] - go[2] * t * 9 + t * 3], (153 * Math.PI) / 180 + t * 5, t * 7)
      if (!loose) brick((loose = new Sink()), undefined, 0)
      stamp(sink, loose, f, 0.52)
    },
  }
}

const yellow = hex(0xffcb2e), under = hex(0xd89a12), black = hex(0x231f3d), red = hex(0xe8323c), steel = hex(0x9ab0c9)

/** The band from where he is to its case: hollow like every tape measure, a stroke each metre, a figure every five. */
function band(s: Sink, l: Line, me: Tape, t: number): void {
  const from = Math.min(l.long - 0.2, me.in)
  const shiver = me.does === 'lies' || me.does === 'ticks' ? 0.02 + 0.16 * me.near + (me.does === 'ticks' ? 0.22 : 0) : me.does === 'winds' ? 0.4 : 0.1
  const at = (d: number): Frame => {
    const { at: o, go, up } = onLine(l, d)
    const x = unit(cross(go, up))
    const y = cross(x, go)
    const free = Math.min(1, (d - from) / 6, (l.long - d) / 6)
    const wave = shiver * Math.max(0, free) * Math.sin(d * 0.55 - t * 34)
    const side = me.does === 'winds' ? Math.sin((t * 12.4) - (d - from) * 0.2) * 0.8 * Math.max(0, free) : 0
    return { o: add(add(o, y, wave - 0.05), x, side), x, y, z: mul(go, -1) }
  }
  const p = (f: Frame, x: number, lift = 0): V3 => add(add(f.o, f.x, x), f.y, lift + 0.26 * (x / HALF) ** 2)
  const n = Math.ceil((l.long - from) / 1)
  let a = at(from)
  for (let i = 0; i < n; i++) {
    const [d0, d1] = [from + i, Math.min(l.long, from + i + 1)]
    const b = at(d1)
    for (const [x0, x1] of [[-HALF, -0.4], [-0.4, 0.4], [0.4, HALF]] as const) {
      s.quad(p(a, x0), p(a, x1), p(b, x1), p(b, x0), a.y, yellow, STUFF.metal + BOARD)
      s.quad(p(a, x0, -0.03), p(b, x0, -0.03), p(b, x1, -0.03), p(a, x1, -0.03), mul(a.y, -1), under, STUFF.metal)
    }
    // What is printed on it goes along with it. Its figures begin at the hook.
    const m = Math.round(d0 - from)
    const long = m % 10 === 0 ? 1.5 : m % 5 === 0 ? 1.1 : 0.62
    if (m) s.quad(p(a, HALF - long, 0.02), p(a, HALF - 0.04, 0.02),
      p(b, HALF - 0.04, 0.02), p(b, HALF - long, 0.02), a.y, yellow, STUFF.metal + BOARD)
    if (m) for (const [q, w] of [[0, 0.07]] as const) {
      const f = at(d0 + q + 0.02), g = at(Math.min(l.long, d0 + q + 0.02 + w * 2))
      s.quad(p(f, HALF - long, 0.035), p(f, HALF - 0.05, 0.035), p(g, HALF - 0.05, 0.035), p(g, HALF - long, 0.035), f.y, m % 10 === 0 ? red : black, 3)
    }
    if (m % 5 === 4 && d1 < l.long - 2) {
      const f = at(d0 + 0.35)
      const k = String(m + 1)
      let part = figures.get(k)
      if (!part) {
        figures.set(k, part = new Sink())
        write(part, { o: [0, 0, 0], x: [1, 0, 0], y: [0, 0, -1], z: [0, 1, 0] }, k, { high: 0.9, fat: 0.7, wobble: 0.3, colour: (m + 1) % 10 === 0 ? red : black })
      }
      stamp(s, part, { ...f, o: p(f, -0.42, 0.06) }, [1, 1, 1.25])
    }
    a = b
  }
  // The hook at its end, and the rivets.
  const f = at(from)
  box(s, { ...f, o: add(add(f.o, f.z, 0.12), f.y, -0.12) }, [HALF, 0.36, 0.07], steel, STUFF.metal)
  box(s, { ...f, o: add(add(f.o, f.z, -0.5), f.y, 0.1) }, [HALF * 0.8, 0.03, 0.55], steel, STUFF.metal)
  for (const x of [-0.45, 0.45]) box(s, { ...f, o: add(add(add(f.o, f.z, -0.6), f.y, 0.15), f.x, x) },
    [0.11, 0.04, 0.11], black, STUFF.metal)
}
const figures = new Map<string, Sink>()
let loose: Sink | null = null

/** The case: rounded like all of them, a rubber jacket, a sticker, the brake. */
function house(s: Sink): void {
  const f = turned(bear(SIDE, 29.6, 44.2), (153 * Math.PI) / 180)
  block(s, f, [4.2, 4.2, 2.3], yellow, 0.9, STUFF.gloss)
  for (const z of [-1, 1]) {
    block(s, { ...f, o: atIn(f, [0, 0, 2.3 * z]) }, [3.5, 3.5, 0.22], black, 0.6, STUFF.rubber)
    block(s, { ...f, o: atIn(f, [0.15, 0.2, 2.5 * z]) }, [2.5, 2.5, 0.14], yellow, 0.5, STUFF.gloss)
    const face: Frame = z > 0 ? f : { ...f, x: mul(f.x, -1), z: mul(f.z, -1) }
    write(s, { ...face, o: atIn(f, [0.15, 0.2, 2.68 * z]) }, '80 m', { high: 1.35, fat: 0.75, seed: 3 })
  }
  // A jacket of rubber over its back and its corners.
  block(s, { ...f, o: atIn(f, [2.9, 0, 0]) }, [1.5, 4.36, 2.42], black, 0.7, STUFF.rubber)
  block(s, { ...f, o: atIn(f, [-1.6, 4.1, 0]) }, [1.3, 0.5, 1.1], red, 0.3, STUFF.gloss)
  // The mouth where the band comes out.
  box(s, { ...f, o: atIn(f, [-4.2, HIGH - 44.2, 0]) }, [0.25, 0.75, 1.5], black, STUFF.gloss)
  // The clip of the belt.
  box(s, { ...f, o: atIn(f, [1, 1.3, -2.86]) }, [0.7, 2.6, 0.12], steel, STUFF.metal)
}

const bed: Prop = { id: 'heap.bed', draw: (s) => mattress(s), solid: mattressSolid, floor: 'cloth' }
/** Mattresses to come down on: here and there one lies crooked. */
export function beds(site: Site, x: number, z: number, list: readonly (readonly [dx: number, dz: number, y: number, yaw: number])[]): void {
  for (const [dx, dz, y, yaw] of list) site.put(bed, x + dx, z + dz, { y, yaw, size: 1.25, tilt: [0, (dx * 0.013)] })
}

export function tape(site: Site): void {
  const points = BOW.map((p, i): V3 => (i < 2 ? [p[0], site.land(p[0], p[2]) + 0.12, p[2]] : p))
  const rail = { id: TAPE, kind: 'slide', floor: 'metal', points, reach: 0, push: V, keen: 0.2 } as const
  site.rail(rail)
  const line = lineOf(rail)
  site.actor(actor(line))
  // Straight on from the race track's road, over the one round the foot.
  site.way({ id: 'hook', points: [118, 108, 100, 94, 91].map((r) => bear(SIDE, r, site.land(bear(SIDE, r, 0)[0], bear(SIDE, r, 0)[2]))), pull: 6 })
  site.lens({ id: TAPE, at: [0, 0, 0], half: [1e4, 1e4, 1e4], blend: 0.55, eye(s) {
    const me = tapeOf(s)
    if (!me || me.does === 'lies' || me.does === 'in' || me.does === 'out') return null
    const p = s.ride.at
    const inward = unit([-bear(SIDE, 1, 0)[0], 0, -bear(SIDE, 1, 0)[2]])
    const right: V3 = [-inward[2], 0, inward[0]]
    if (s.rail?.id === TAPE) {
      const [him, far] = [onLine(line, s.rail.along), onLine(line, s.rail.along + 9)]
      const steep = Math.max(0, him.go[1])
      return { at: add(add(p, inward, -11.5), add(mul(right, 4.2), [0, 1, 0], 4.4 - steep * 1.5)), aim: add(add(mix3(p, far.at, 0.5 - 0.3 * steep), [0, 1, 0], 2.2 - steep), right, 1.6), up: [0, 1, 0], wide: 1 }
    }
    if (me.does === 'winds') return null
    // Over the roof, into the wires, and back: from the side.
    return { at: bear(SIDE + 34, 41, 49.5), aim: add(mix3(p, WIRES, 0.35), [0, 1, 0], 0.5), up: [0, 1, 0], wide: 0.86 }
  } })
  site.draw(house, { solid: true, floor: 'rubber', seen: 900 })
  beds(site, 27, 7, [[0, 0, 0, 0.3], [-1.2, 5, 0, 1.4], [3.6, 3.6, -0.1, 2], [0.4, 0.6, 1.1, 0.9]])
}
