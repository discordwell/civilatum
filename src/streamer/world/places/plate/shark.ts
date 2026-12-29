import { add, atIn, clamp, hex, mix3, mul, rod, Sink, stamp, turned, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { lathe } from '../../../roll/props/kit'
import { say } from '../../ride/moments'
import { STUFF, type Actor, type Body, type State } from '../../types'
import { card, marker, page, rough, torn, word } from './card'
import { nose } from './flat'
import { inside, wave, type Cloth } from './rooms'
import { cutout, round, type P2 } from './shape'
import { TOP } from './ground'

// The shark: two sheets of cardboard on a stick, and a jaw on a brass pin. Its idea is that it is a shark. It swims up and down in the
// cloth and turns at the edge as if there were an edge.

export const SHARK = 'plate.shark'
const HINGE: P2 = [0.98, 0]
const BODY: readonly P2[] = [[-2.25, 0.5], [-2.85, -0.5], [-1.6, 0.02], [-0.5, -0.4], [0.5, -0.44], [0.98, -0.12], [1.3, 0.3], [2.62, 0.52], [2.5, 1.02], [1.35, 1.34], [0.6, 1.42], [0.1, 2.55], [-0.72, 1.28], [-1.6, 0.98], [-2.9, 2.05]]
/** Round its hinge. */
const JAW: readonly P2[] = [[-0.42, -0.4], [0.35, -0.5], [1.28, -0.2], [1.36, 0.06], [0.25, 0.14], [-0.2, 0.16]]
const mirrored = (p: readonly P2[]): P2[] => p.map(([x, y]) => [-x, y] as const)
const white = hex(0xfff8e8), black = marker

let made: { body: Sink; jaw: Sink; fin: Sink } | null = null
/** It swims along x. Its sheets stand in the plane of x and y, one on each side of the stick. */
function parts(): { body: Sink; jaw: Sink; fin: Sink } {
  if (made) return made
  const [body, jaw, fin] = [new Sink(), new Sink(), new Sink()]
  for (const side of [1, -1] as const) {
    // One sheet looks along +z, the other along -z; seen from there its nose is on the right, or on the left.
    const f = turned([0, 0, side * 0.13], -side * Math.PI / 2)
    const flip = (p: readonly P2[]): P2[] => (side > 0 ? [...p] : mirrored(p))
    const paint = { thick: 0.1, front: card, back: rough, edge: torn, stuff: STUFF.card, side: STUFF.card }
    cutout(body, f, flip(BODY), paint)
    const p = page(f, [0.055, 0, 0])
    word(body, { ...p, o: atIn(p, [side * -0.5, 0.42, 0]) }, 'SHARK', 0.62, marker, 2.4, 3 + side)
    const eye: P2 = [1.55, 0.98]
    cutout(body, { ...f, o: atIn(f, [0.07, 0, 0]) }, flip(round(eye[0], eye[1] - 0.06, 0.2, 12)), { thick: 0.03, front: white, edge: white, stuff: STUFF.flat, side: STUFF.flat })
    cutout(body, { ...f, o: atIn(f, [0.1, 0, 0]) }, flip(round(eye[0] + 0.06, eye[1] - 0.09, 0.09, 9)), { thick: 0.03, front: black, edge: black, stuff: STUFF.flat, side: STUFF.flat })
    cutout(body, { ...f, o: atIn(f, [0.11, 0, 0]) }, flip([[1.22, 1.24], [1.24, 1.12], [1.82, 0.92], [1.84, 1.02]]), { thick: 0.03, front: black, edge: black, stuff: STUFF.flat, side: STUFF.flat })
    for (let i = 0; i < 4; i++) {
      const [x, y] = [1.38 + i * 0.3, 0.32 + i * 0.05]
      cutout(body, { ...f, o: atIn(f, [-0.02, 0, 0]) }, flip([[x, y + 0.06], [x + 0.13, y - 0.24], [x + 0.27, y + 0.1]]), { thick: 0.05, front: white, edge: white, stuff: STUFF.paper })
      cutout(jaw, { ...f, o: atIn(f, [-0.1, 0, 0]) }, flip([[0.25 + i * 0.27, 0.06], [0.5 + i * 0.27, 0.04], [0.38 + i * 0.27, 0.34]]), { thick: 0.05, front: white, edge: white, stuff: STUFF.paper })
    }
    cutout(jaw, { ...f, o: atIn(f, [-0.06, 0, 0]) }, flip(JAW), paint)
    lathe(body, turned([HINGE[0], HINGE[1], side * 0.19], 0, side * Math.PI / 2), [[0, 0.11], [0.04, 0.11], [0.07, 0.07]], hex(0xffc53a), 10, STUFF.gloss, 'top')
  }
  rod(body, [-0.2, 0.4, 0], [-0.2, -4.2, 0], 0.07, hex(0xe3b27a), STUFF.wood, 6)
  cutout(fin, turned([0, 0, 0], -Math.PI / 2), [[-0.62, 0], [0.62, 0], [0.1, 1.2]], { thick: 0.1, front: card, back: card, edge: torn, stuff: STUFF.card })
  rod(fin, [0, 0.4, 0], [0, -1.4, 0], 0.045, hex(0xe3b27a), STUFF.wood, 5)
  return (made = { body, jaw, fin })
}

/** Draws it: its middle in `f`, swimming along x; `mouth` 1 is wide open, `bend` how far its two ends are pushed together. */
export function shark(s: Sink, f: Frame, mouth = 0, bend = 0): void {
  const { body, jaw } = parts()
  const from = s.n
  stamp(s, body, turned([0, 0, 0], 0))
  const a = -mouth * 0.95
  stamp(s, jaw, { ...turned([HINGE[0], HINGE[1], 0], 0, 0, a) })
  for (let i = from; i < s.n; i += 10) {
    const [x, y, z] = [s.data[i], s.data[i + 1], s.data[i + 2]]
    // Round a post that stands in its middle.
    const q = atIn(f, [x * (1 - Math.abs(bend) * 0.2), y, z + bend * Math.min(2.2, Math.abs(x)) * 0.8])
    const n = atIn({ ...f, o: [0, 0, 0] }, [s.data[i + 3], s.data[i + 4], s.data[i + 5]])
    for (let k = 0; k < 3; k++) {
      s.data[i + k] = q[k]
      s.data[i + 3 + k] = n[k]
    }
  }
}

export interface Shark {
  x: number
  z: number
  /** The way it swims: 1 east. `turn` runs from -1 to 1 when it goes about. */
  way: 1 | -1
  turn: number
  v: number
  /** 0 only its fin is out, 1 all of it. */
  up: number
  upV: number
  mouth: number
  bend: number
  bendV: number
  /** What it is about, and since when. */
  does: 'swims' | 'lurks' | 'leaps' | 'hunts' | 'dives'
  since: number
  /** How often he has come back: from the second time on it has another fin. */
  seen: number
  left: boolean
  /** It has the wedge between its teeth and shows it: ticks, or 0. */
  shows: number
}

/** The leap: seconds after the key until it is in the air, until it snaps, until it is back. */
const LEAP = { off: 0.12, snap: 0.52, back: 1.25, high: 2.15 }

export function sharkActor(c: Cloth, gap: number): Actor<Shark> {
  const mid = (c.z0 + c.z1) / 2
  const y = c.y ?? TOP
  const frame = (me: Shark, t: number): Frame => {
    const leap = me.does === 'leaps' ? (t - me.since / 60) : -1
    let [up, nose] = [me.up, 0]
    if (leap >= LEAP.off) {
      const u = clamp((leap - LEAP.off) / (LEAP.back - LEAP.off))
      up += LEAP.high * 4 * u * (1 - u) * (u < 0.5 ? 1 : 1)
      nose = 0.95 * Math.cos(u * Math.PI * 0.9)
    }
    const f = turned([me.x, y - 1.95 + up * 1.75 + Math.sin(t * 3.1) * 0.08 + wave(c, me.x, me.z, t) * 0.5, me.z], me.way > 0 ? 0 : Math.PI, Math.sin(t * 2.3) * 0.05, 0.07 * Math.sin(t * 2.7) + nose)
    // It goes about on the spot, as a sheet on a stick does.
    const k = Math.cos((1 - Math.abs(me.turn)) * Math.PI)
    return Math.abs(me.turn) >= 1 ? f : { ...f, ...turnedBy(f, (1 - me.turn) * Math.PI, k) }
  }
  const turnedBy = (f: Frame, a: number, _: number): Pick<Frame, 'x' | 'z'> => {
    const [cs, n] = [Math.cos(a), Math.sin(a)]
    return { x: add(mul(f.x, cs), f.z, n), z: add(mul(f.z, cs), f.x, -n) }
  }
  return {
    id: SHARK, at: [(c.x0 + c.x1) / 2, y, mid], wakes: Math.max(95, (c.x1 - c.x0) / 2 + 55), seen: 260,
    begin: () => ({ x: c.x0 + 22, z: mid, way: 1, turn: 1, v: 3.4, up: 0.3, upV: 0, mouth: 0, bend: 0, bendV: 0, does: 'swims', since: 0, seen: 0, left: false, shows: 0 }),
    step(me, s) {
      const t = (s.tick - me.since) / 60
      const r = s.ride
      const far = Math.hypot(r.at[0] - me.x, r.at[2] - me.z)
      if (far > 75) me.left = me.left || far > 75
      else if (me.left && far < 45 && me.does === 'swims') [me.left, me.seen] = [false, me.seen + 1]
      if (me.turn < 1) me.turn = Math.min(1, me.turn + 0.055)
      me.bendV += (-me.bend * 190 - me.bendV * 7) / 60
      me.bend = clamp(me.bend + me.bendV / 60, -1, 1)
      const wet = inside(c, s)
      const to = (x: number, z: number, v: number): void => {
        const dx = x - me.x
        if (Math.abs(dx) > 1.6 && Math.sign(dx) !== me.way && me.turn >= 1) [me.way, me.turn] = [Math.sign(dx) as 1 | -1, 0]
        me.x += clamp(dx, -v / 60, v / 60)
        me.z += clamp(z - me.z, -1.5 / 60, 1.5 / 60)
      }
      const rise = (want: number, k = 0.06): void => { me.up += (want - me.up) * k }
      const shut = (): void => { me.mouth += (0 - me.mouth) * 0.2 }
      if (me.does === 'swims') {
        const end = me.way > 0 ? c.x1 - 4 : c.x0 + 4
        if ((end - me.x) * me.way < 0.5 && me.turn >= 1) [me.way, me.turn] = [-me.way as 1 | -1, 0]
        to(me.x + me.way * 6, mid + Math.sin(s.tick / 95) * 1.6, 3.4)
        rise(0.42 + 0.2 * Math.sin(s.tick / 70))
        shut()
        if (wet) Object.assign(me, { does: 'hunts', since: s.tick })
        // Somebody is coming up the ramp: it dives, and comes up under the end of it.
        const comes = Math.sin(r.yaw) * r.v > 3 && Math.abs(r.at[0] - gap) < 4 && r.at[2] > c.z1 + 2 && r.at[2] < c.z1 + 22 && !s.fall
        if (comes) Object.assign(me, { does: 'lurks', since: s.tick, shows: 0, left: Math.abs(me.x - gap) > 12 })
      } else if (me.does === 'hunts') {
        // Beside him, as if by chance; and when he has been in the water for a while it shows what it has.
        to(r.at[0] - 0.4 * me.way, clamp(r.at[2] + (r.at[2] > mid ? -2.7 : 2.7), c.z0 + 1, c.z1 - 1), 5.2)
        me.shows = !s.found.includes('wedge') && t > 5 ? me.shows + 1 : 0
        rise(t > 1.2 ? 1 : 0.15, 0.05)
        me.mouth += ((me.shows ? 0.32 : t > 1.6 ? 0.35 + 0.35 * Math.sin(s.tick / 9) : 0) - me.mouth) * 0.15
        if (!wet && t > 0.6) Object.assign(me, { does: 'swims', since: s.tick, shows: 0 })
      } else if (me.does === 'dives') {
        rise(-0.25, 0.16)
        shut()
        if (t > 2.6) Object.assign(me, { does: 'swims', since: s.tick })
      } else if (me.does === 'lurks') {
        // Its fin goes under, and comes up again on this side.
        if (me.left && t > 0.5) [me.x, me.left] = [gap - 11, false]
        if (t < 0.5) rise(-0.35, 0.12)
        else {
          to(gap - 1.5, mid, 5.5)
          rise(-0.02, 0.08)
          me.way = 1
        }
        if (t > 9) Object.assign(me, { does: 'swims', since: s.tick })
        const key = s.cast['plate.space'] as { clack: number } | undefined
        if (key && key.clack >= s.tick - 1 && key.clack > 0) Object.assign(me, { does: 'leaps', since: s.tick, x: gap - 1.5, z: mid - 0.5, turn: 1, way: 1 })
      } else {
        me.mouth = t < LEAP.off ? t / LEAP.off : t < LEAP.snap ? 1 : Math.max(0, 1 - (t - LEAP.snap) / 0.05)
        me.up += ((t < LEAP.back ? 0.5 : 0) - me.up) * 0.1
        if (s.tick - me.since === Math.round(LEAP.snap * 60)) say(s, 'paddle', 4, [me.x + 1, y + 4, me.z], 1)
        if (s.tick - me.since === Math.round(LEAP.back * 60)) say(s, 'splash', 1, [me.x, y, me.z], 0.8, 'cloth')
        if (t > LEAP.back + 0.5) Object.assign(me, { does: 'swims', since: s.tick })
      }
      bumped(me, s)
    },
    heard(me, s) {
      if (Math.hypot(s.ride.at[0] - me.x, s.ride.at[2] - me.z) < 25 && me.does !== 'leaps') Object.assign(me, { does: 'dives', since: s.tick, shows: 0 })
    },
    body(me): readonly Body[] {
      // Only while there is something to take from it.
      return me.shows ? [{ shape: 'ball', floor: 'card', f: turned([me.x + me.way * 2.1, y + 0.2, me.z], 0), half: [0.05, 0.05, 0.05] }] : []
    },
    draw(me, sink, s) {
      const t = s.tick / 60
      const f = frame(me, t)
      shark(sink, f, me.mouth, me.bend)
      if (me.does === 'leaps') drops(sink, me, y, t - me.since / 60)
      if (me.seen > 1) stamp(sink, parts().fin, turned([me.x - me.way * 4.4, y - 0.1 + Math.sin(t * 2.2) * 0.1, me.z], me.way > 0 ? 0 : Math.PI))
    },
  }

  /** He runs into it: it folds round him in its middle, and springs straight again. */
  function bumped(me: Shark, s: State): void {
    const { at, v } = nose(s)
    const [dx, dz] = [at[0] - me.x, at[2] - me.z]
    if (me.does === 'leaps' || Math.abs(dx) > 2.4 || Math.abs(dz) > 1.1 || at[1] > y + 2 || Math.abs(me.bend) > 0.12 || Math.abs(me.bendV) > 1.5) return
    const hard = Math.abs(v[2])
    if (hard < 1.2) return
    me.bendV += Math.sign(v[2]) * me.way * Math.min(14, 5 + hard * 1.6)
    say(s, 'boing', 2, [me.x, y + 1, me.z], clamp(hard / 16), 'shark')
  }
}

/** Splashes: scraps of blue and white paper. */
function drops(s: Sink, me: Shark, y: number, t: number): void {
  for (const [from, n] of [[LEAP.off, 14], [LEAP.back - 0.08, 20]] as const) {
    const u = t - from
    if (u < 0 || u > 0.75) continue
    for (let i = 0; i < n; i++) {
      const [a, v] = [i * 2.399, 1.5 + ((i * 7) % 5) * 0.7]
      const h = 0.2 + (4 + ((i * 3) % 4)) * u - 11 * u * u
      if (h < 0) continue
      const k = 0.16 + 0.05 * (i % 3)
      const f = turned([me.x + Math.cos(a) * (1.4 + v * u), y + h, me.z + Math.sin(a) * (0.7 + v * u)], a + u * 7, u * 9)
      const p = (b: number, c: number): V3 => atIn(f, [b * k, 0, c * k])
      s.quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), f.y, i % 3 ? mix3(hex(0x3f8fe6), white, (i % 2) * 0.4) : white, STUFF.flat)
    }
  }
}
