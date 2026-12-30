// The packing: he stands on a pile of books behind the boot with the next thing over his head. Space shoves it in.
import { clamp, ease, mix } from '../../../roll/math'
import { pair, standing, type Pose } from '../../../roll/pose'
import { atIn, box, hex, mul, turned, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { at, blue, gold, ink, red, tau, teal, violet, white } from '../../../roll/props/kit'
import { mom } from '../../cast'
import { mouse } from '../../hero/mouse'
import { boxed, CELL, type ThingId } from '../../places/exit/luggage'
import { say } from '../../ride'
import { write } from '../../signs'
import type { Input, State } from '../../types'
import { awake } from './folk'
import { good, setDown } from './goods'
import { cellsOf, fits, shift, shove, turn, type Boot } from './boot'
import type { Trip } from './state'
import { tall, type Tower } from './tower'
import { BOOT, ROOF, wholeCheese } from './wagon'

/** Whoever does nothing: after so many seconds all that is left flies onto the roof in one go. */
export const CLOCK = 45
const AGAIN = { first: 16, then: 8 }
const LETS = 48

/** A thing goes on top; the lamp always goes on the very top, whenever it comes. Nobody decided that. */
export function pile(t: Tower, id: string) {
  const { size, weight } = good(id), one = { id, tall: size[1], weight }
  const lamp = t.up.at(-1)?.id === 'lamp' ? t.up.pop()! : null
  t.up.push(one)
  if (lamp) t.up.push(lamp)
}

function put(r: Trip, s: State) {
  const id = r.boot.hand?.id
  const what = shove(r.boot, s.tick)
  if (!what || !id) return
  if (what === 'roof') {
    pile(r.tower, id)
    r.up = { tick: s.tick, id }
    r.tower.leanV += Math.sin(r.tower.up.length * 5) * 22
    say(s, 'flump', 1, s.ride.at, good(id).weight / 5, id)
  } else say(s, what === 'in' ? 'clunk' : 'nope', 1, s.ride.at, good(id).weight / 5, id)
}

/** One tick of it. True when everything is in the car. */
export function stepPack(r: Trip, s: State, input: Input): boolean {
  const b = r.boot, { keys } = r
  const lean = Math.sign(input.lean ?? 0), drive = Math.sign(input.drive ?? 0)
  r.held = [lean && lean === Math.sign(keys.lean) ? r.held[0] + 1 : 0, drive && drive === Math.sign(keys.drive) ? r.held[1] + 1 : 0]
  const goes = (key: number, was: number, held: number) => (key && (key !== Math.sign(was) || (held >= AGAIN.first && (held - AGAIN.first) % AGAIN.then === 0)) ? key : 0)
  const [dx, dy] = [goes(lean, keys.lean, r.held[0]), goes(drive, keys.drive, r.held[1])]
  if (dx || dy) {
    shift(b, dx, dy)
    r.used.moved = true
  }
  if (input.squeak && !keys.squeak) {
    turn(b)
    r.used.turned = true
  }
  if (input.jump && !keys.jump && !r.taps) r.taps = 1
  if (r.taps && s.tick - r.tapped > 6) {
    r.taps--
    r.tapped = s.tick
    put(r, s)
  }
  // Whoever holds W, as in every other game: it lets go of it up there.
  r.up_ = b.hand?.roof && drive > 0 ? r.up_ + 1 : 0
  if (r.up_ > LETS) {
    r.up_ = 0
    put(r, s)
  }
  const t = (s.tick - r.since) / 60
  if (t > CLOCK && b.hand && (s.tick - r.since) % 7 === 0) {
    b.hand.roof = true
    put(r, s)
  }
  return !b.hand
}

// ---- what one sees of it

const COVERS = [teal, red, blue, gold, violet, hex(0x1dc471)]

/** The middle of the foot of `w` by `h` cells of the boot, as a frame that faces whoever looks in; `out` metres towards him. */
function held(body: Frame, x: number, y: number, w: number, h: number, turned_: boolean, out: number): Frame {
  const mid = at(body, [BOOT.x + 0.72 - out, BOOT.y + (y + h / 2) * CELL, BOOT.left + (x + w / 2) * CELL], -tau / 4, 0, 0)
  const g = turned_ ? at(mid, [0, 0, 0], 0, 0, tau / 4) : mid
  return at(g, [0, (-(turned_ ? w : h) * CELL) / 2, 0])
}
/** What is in the boot, and the cheese that is always there. */
export function bootful(s: Sink, body: Frame, b: Boot, tick: number, cheese = true, only?: (i: number) => boolean) {
  if (cheese) {
    const f = at(body, [BOOT.x + 0.5, BOOT.y + CELL, BOOT.left + CELL], -tau / 4), k = 0.52
    wholeCheese(s, { o: f.o, x: mul(f.x, k), y: mul(f.y, k), z: mul(f.z, k) })
    // A note on it.
    const n = at(f, [0.04, 0.02, 0.27], 0, 0, 0.12)
    box(s, n, [0.37, 0.27, 0.008], white)
    write(s, at(n, [0, 0, 0.012]), 'for when\nwe get\nthere', { high: 0.15, wide: 0.66, colour: ink, fat: 0.66, middle: true, seed: 5 })
  }
  b.packed.forEach((p, i) => {
    if (only && !only(i)) return
    const [w, h] = cellsOf(p.id, p.turned), t = clamp((tick - p.tick) / 9)
    const out = (1 - ease(t)) * 1.25 - Math.sin(Math.min(1, (tick - p.tick) / 22) * Math.PI) * 0.06 * Number(t >= 1)
    boxed(s, held(body, p.x, p.y, w, h, p.turned, out), p.id as ThingId, 1.4)
  })
}

/** Him on his books with the thing over his head, its place in the boot, and Mom with the next one. */
export function packing(s: Sink, body: Frame, foot: Frame, r: Trip, st: State, roof: Frame) {
  const { tick } = st
  const { hand, left } = r.boot
  const last = r.boot.packed.at(-1), since = tick - (r.up && (!last || r.up.tick > last.tick) ? r.up.tick : (last?.tick ?? -999))
  // His shove: both feet in the air.
  const kick = since < 14 ? Math.sin((since / 14) * Math.PI) : 0
  const [w, h] = hand ? cellsOf(hand.id, hand.turned) : [1, 1]
  const x = hand ? (hand.roof ? 2.6 : hand.x + w / 2) : 3, y = hand && !hand.roof ? hand.y : hand ? 3.4 : 0
  const fresh = hand ? clamp((tick - hand.tick) / 10) : 1
  const shake = hand && tick - hand.no < 18 ? Math.sin((tick - hand.no) * 1.4) * 0.16 * (1 - (tick - hand.no) / 18) : 0
  const side = BOOT.left + x * CELL + shake
  // As many books as it takes to be as high as the place he wants.
  const top = Math.max(0.12, BOOT.y + y * CELL - 1.75 - (body.o[1] - foot.o[1]))
  const books = Math.ceil(top / 0.16)
  for (let i = 0; i < books; i++) {
    const f = at(foot, [BOOT.x - 1.95 + Math.sin(i * 2.1) * 0.05, (i + 0.5) * (top / books), side * 0.94 + Math.cos(i * 1.7) * 0.05], Math.sin(i * 1.3) * 0.3)
    box(s, f, [0.4, (top / books) * 0.47, 0.5], COVERS[i % 6]!)
    box(s, at(f, [0.02, 0, 0]), [0.4, (top / books) * 0.33, 0.51], white)
  }
  const strain = hand ? good(hand.id).weight / 4 : 0
  const wobble = Math.sin(tick * 0.19) * 0.09 * strain
  const f = at(foot, [BOOT.x - 1.95 + kick * 0.55, top + kick * 0.5, side * 0.94], 0)
  const p: Pose = { ...standing(), yaw: 0, hips: 0, turn: 0, nod: 0.42, up: 0.54 - 0.1 * strain, coil: 0.14 * strain, side: wobble,
    hands: pair(0.24, 0.98, 0.5), arms: 1.05, feet: kick ? [[0.7 * kick, 0.3 + 0.3 * kick, -0.24], [0.7 * kick, 0.3 + 0.3 * kick, 0.24]] : pair(0.08, 0.078, 0.28),
    toes: [kick, kick], wide: strain * 0.8, mouth: tick - (hand?.no ?? -99) < 24 ? 0.4 : 0.1 * strain, ears: 0, curl: 1, wag: 0.5 }
  if (!hand) Object.assign(p, { hands: pair(0.4, 0.05, 0.45), nod: 0.1 })
  mouse(s, st, f, p, 1)
  if (hand) {
    const id = hand.id as ThingId
    if (hand.roof) {
      // It is over the roof by itself.
      const g = at(roof, [-0.3 + wobble, r.tower.up.reduce((sum, l) => sum + l.tall, 0) + 0.9 + Math.sin(tick * 0.09) * 0.08, wobble * 2], wobble)
      const u = ease(fresh), from = held(body, 2.6, 2.4, 1, 1, false, 1.5)
      const o: V3 = [mix(from.o[0], g.o[0], u), mix(from.o[1], g.o[1], u) + Math.sin(u * Math.PI) * 0.6, mix(from.o[2], g.o[2], u)]
      setDown(s, id, { ...g, o })
    } else {
      const g = held(body, hand.x, hand.y, w, h, hand.turned, 1.35 + (1 - ease(fresh)) * 0.5)
      boxed(s, at(g, [shake * 0.6, (1 - ease(fresh)) * -0.7, 0], 0, 0, wobble * 0.6), id, 1.4)
      place(s, body, hand.x, hand.y, w, h, fits(r.boot, hand.id, hand.x, hand.y, hand.turned))
    }
  }
  // Mom has the next one ready.
  const m = at(foot, [BOOT.x - 1.2, 0, -3.35], -tau / 4 - 0.55)
  mom(s, m, { look: 0.35, wave: left.length ? 0.72 : 0.1, point: left.length ? 0.86 : 0.1, talk: 0, live: awake(tick, 'mom') })
  const next = left[0]
  if (next) {
    const [nw, nh] = good(next).cells
    const big = Math.min(1, 2.2 / Math.max(nw, nh))
    const g = at(foot, [BOOT.x - 1.75, 1.42, -2.85], -tau / 4 - 0.4, 0, 0)
    boxed(s, { o: g.o, x: mul(g.x, big), y: mul(g.y, big), z: mul(g.z, big) }, next as ThingId, 1)
  }
  // The rest stands on the lawn.
  left.slice(1).forEach((id, i) => {
    const { size } = good(id)
    const g = atIn(foot, [BOOT.x - 0.4 + 2.6 * i, 0, -5.2 - (i % 2) * 0.8 - size[2] / 2])
    setDown(s, id, turned([g[0], g[1], g[2]], Math.PI - 0.6 + (i % 3) * 0.3))
  })
}

/** Where the key stands that he needs: to the right of what he holds. */
export function besideHand(r: Trip, body: Frame): V3 {
  const { hand } = r.boot
  if (!hand || hand.roof) return atIn(body, [ROOF[0], ROOF[1] + tall(r.tower) + 1.7, 2.1])
  const [w, h] = cellsOf(hand.id, hand.turned)
  return atIn(body, [BOOT.x - 1.35, BOOT.y + (hand.y + h / 2) * CELL, BOOT.left + (hand.x + w) * CELL + 0.3])
}

/** Its place, as an outline: four bars of light, red where it does not fit. */
function place(s: Sink, body: Frame, x: number, y: number, w: number, h: number, ok: boolean) {
  const c = ok ? hex(0xfff0a8) : red
  const f = at(body, [BOOT.x - 0.02, BOOT.y + (y + h / 2) * CELL, BOOT.left + (x + w / 2) * CELL])
  const [hy, hz] = [(h * CELL) / 2 - 0.03, (w * CELL) / 2 - 0.03]
  for (const k of [-1, 1]) {
    box(s, at(f, [0, k * hy, 0]), [0.02, 0.022, hz + 0.02], c, 33)
    box(s, at(f, [0, 0, k * hz]), [0.02, hy + 0.02, 0.022], c, 33)
  }
}
