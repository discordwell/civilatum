import { add, atIn, box, hex, mul, turned, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { block, blue, face, ink, line, oak, red, sides, wheat, white } from '../../../roll/props/kit'
import { board, write } from '../../signs'
import { rise } from '../../land/noise'
import { find } from '../../isle/finds'
import { throwHim } from '../../ride'
import { say } from '../../ride/moments'
import { wrap } from '../../ride/tuning'
import { buoys } from './last/buoys'
import { STUFF, type Actor, type Body, type Prop, type Rail, type Site, type State, type Wheel } from '../../types'
import type { Bird } from './flock'

// The hotel's beach: 28 deck chairs, a towel on each, and on each towel a guest who has paid. The chairs snap. Between them lie six
// that are folded out flat, and each throws him on to the next, higher every time, up to the lifeguard.

const NORTH = Math.PI / 2
const SIZE = 1.22
/** Rows and how far apart. The empty lane runs between them. */
const ROWS = [-222, -229, -243, -250], FIRST = 26, APART = 7, MANY = 7
export const LANE = -236
/** The flat ones: where, and how high it throws. */
const FLAT = [[24, 1.2], [29, 1.8], [35, 2.5], [42, 3.4], [50, 4.5], [59.5, 7.7]] as const
export const STAND = { x: 68, z: LANE, high: 7, half: 2.1 } as const

const ID = 'coast.hotel'
const CLOTH: readonly RGB[] = [red, blue]
/** Ticks for which a chair stays shut. */
const SNAPS = 54

/** A deck chair, open `u`: 1 as one sits in it, 0 flat together. It faces +x. */
function chair(s: Sink, model: number): void {
  const f = turned([0, 0, 0], 0)
  for (const side of sides) {
    const z = side * 0.72
    line(s, f, [-0.98, 2.2, z], [0.86, 0.02, z], 0.062, oak, 5, STUFF.wood)
    line(s, f, [-0.93, 0.03, z], [0.98, 1.08, z], 0.062, wheat, 5, STUFF.wood)
    line(s, f, [0.12, 0.92, z], [0.54, 0.3, z], 0.04, ink, 4)
  }
  line(s, f, [-0.96, 2.2, -0.78], [-0.96, 2.2, 0.78], 0.062, oak, 5, STUFF.wood)
  line(s, f, [0.96, 1.08, -0.78], [0.96, 1.08, 0.78], 0.062, wheat, 5, STUFF.wood)
  // The cloth hangs through, in stripes. The outer two are turned back over a white cord.
  const sag = (u: number): V3 => [-0.94 + 1.9 * u, 2.15 - 1.07 * u - Math.sin(Math.PI * u) * 0.86, 0]
  for (let j = 0; j < 5; j++) {
    const c = j % 2 ? white : CLOTH[model]!
    const [z0, z1] = [(j - 2.5) * 0.27, (j - 1.5) * 0.27]
    for (let k = 0; k < 8; k++) {
      const [a, b] = [sag(k / 8), sag((k + 1) / 8)]
      if (j === 0 || j === 4) {
        const z = j ? z1 : z0
        line(s, f, [a[0], a[1], z], [b[0], b[1], z], 0.021, white, 4, STUFF.cloth)
        for (const i of [0, 1, 2]) {
          const p = (u: number, v: number): V3 => [
            a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u + 0.013, z + (j ? -v : v),
          ]
          const u = i / 3
          face(s, p(u, 0.046), p(u + 0.21, 0.046), p(u + 0.21, 0.057), p(u, 0.057), white, STUFF.cloth)
        }
      }
      face(s, [a[0], a[1], z1], [b[0], b[1], z1], [b[0], b[1], z0], [a[0], a[1], z0], c, STUFF.cloth)
      face(s, [a[0], a[1] - 0.03, z0], [b[0], b[1] - 0.03, z0], [b[0], b[1] - 0.03, z1], [a[0], a[1] - 0.03, z1], c, STUFF.cloth)
    }
  }
}
const plain = (s: Sink, model: number): void => {
  face(s, [-0.98, 2.2, 0.7], [0, 0.75, 0.7], [0, 0.75, -0.7], [-0.98, 2.2, -0.7], CLOTH[model]!)
  face(s, [0, 0.75, 0.7], [0.96, 1.08, 0.7], [0.96, 1.08, -0.7], [0, 0.75, -0.7], white)
  for (const z of [-0.72, 0.72]) box(s, turned([-0.02, 0.6, z], 0, 0, -0.5), [1.1, 0.05, 0.05], oak)
}
const CHAIRS: readonly Prop[] = [0, 1].map((m) => ({ id: `coast-chair-${m}`, draw: (s: Sink) => chair(s, m), far: (s: Sink) => plain(s, m), seen: 260 }))

interface Hotel { /** Which chair has him, since when. */ i: number; since: number; tick: number; /** When each of the flat ones last threw him. */ sprung: number[]; last: number; /** When he whistles next, 0 for not at all. */ whistle: number; /** Somebody is up there with him. */ up?: boolean }
interface Seat { at: V3; model: number }

export function hotel(site: Site): (s: State, out: Bird[]) => void {
  const seats: Seat[] = ROWS.flatMap((z, r) => Array.from({ length: MANY }, (_, c): Seat => {
    const x = FIRST + c * APART + (site.dice() - 0.5) * 0.5
    return { at: [x, site.land(x, z), z + (site.dice() - 0.5) * 0.4], model: (r + c) % 2 }
  }))
  const top = site.land(STAND.x, STAND.z) + STAND.high
  const flats = FLAT.map(([x, high]) => ({ x, high, y: site.land(x, LANE) }))
  const towel = board('RESERVED', 'paper', { post: 0, high: 0.17, wide: 1.3 })
  for (const { at } of seats) {
    // Its back is a wall; the towel hangs straight down from its upper edge, for whoever comes from the land.
    site.draw((s) => box(s, turned([at[0], at[1] + 1.2, at[2] + 0.95], NORTH, 0, 0.5), [0.1, 1.1, 0.8], white), { solid: 'only', floor: 'cloth' })
    site.put(towel, at[0], at[2] + 1.1, { y: 1.8, yaw: -NORTH, tilt: [0, 0.05] })
  }
  for (const { x, y } of flats) site.draw((s) => bed(s, turned([x, y, LANE], 0)), { seen: 260 })
  stand(site)

  const actor: Actor<Hotel> = {
    id: ID, at: [46, 1, LANE], wakes: 100, seen: 330,
    begin: () => ({ i: -1, since: 0, tick: 0, sprung: FLAT.map(() => -999), last: 0, whistle: 0 }),
    step(me, s) {
      me.tick = s.tick
      const r = s.ride
      // Everything is under control: whoever fell into the sea hears it four seconds later.
      if (!me.whistle && s.moments.some((m) => m.tick === s.tick && m.kind === 'splash')) me.whistle = s.tick + 240
      if (me.whistle && s.tick >= me.whistle) {
        me.whistle = 0
        say(s, 'whistle', 2, [STAND.x, 9, STAND.z])
      }
      if (s.held === ID) return squeeze(me, s, r)
      if (s.held || s.fall || s.rail || r.kind !== 'wheel') return
      // Up on the stand there is order: a whistle, he stops, and turns to the slide.
      const up = r.at[1] > top - 0.5 && Math.abs(r.at[0] - STAND.x) < STAND.half + 0.4 && Math.abs(r.at[2] - STAND.z) < STAND.half + 0.4
      if (up && !r.air && s.input.drive >= 0) {
        if (!me.up) say(s, 'whistle', 2, [STAND.x, 9, STAND.z])
        Object.assign(r, { v: Math.min(r.v, 2.4), side: 0, help: 30, yaw: r.yaw + wrap(NORTH - r.yaw) * 0.1, at: [r.at[0] + (STAND.x - r.at[0]) * 0.05, r.at[1], r.at[2]] })
      }
      if (up !== !!me.up && !r.air) me.up = up
      if (s.tick - me.last > 45 && r.at[1] < 4) for (const [i, { at }] of seats.entries()) {
        const [dx, dz] = [r.at[0] - at[0], r.at[2] - at[2]]
        // From the front, and not over the top of it.
        if (Math.abs(dx) > 0.95 || dz > 0.3 || dz < -1.25 || r.at[1] > at[1] + 1.3) continue
        Object.assign(me, { i, since: s.tick, last: s.tick })
        s.held = ID
        s.act = { kind: 'sticker', tick: s.tick, what: String(SNAPS) }
        say(s, 'snap', 3, at)
        return
      }
      flats.forEach(({ x, y, high }, i) => {
        if (Math.abs(r.at[0] - x) > 1.75 || Math.abs(r.at[2] - LANE) > 1.25 || r.at[1] > y + 0.75 || r.vy > 1 || s.tick - me.sprung[i]! < 25) return
        me.sprung[i] = s.tick
        const east = Math.cos(r.yaw) >= -0.2
        const g = 14.5
        r.vy = Math.sqrt(2 * g * (east ? high : 1.4))
        r.air = 14
        r.v = 6
        r.crouch = 0
        r.wait = null
        r.soft = true
        // On towards the next one: he only has to stay in the middle.
        const aim = Math.atan2(-(LANE - r.at[2]) * 0.8, 6) + (east ? 0 : Math.PI)
        r.yaw += Math.atan2(Math.sin((east ? aim : Math.PI - aim) - r.yaw), Math.cos((east ? aim : Math.PI - aim) - r.yaw)) * 0.85
        r.lean *= 0.4
        r.leanV *= 0.3
        r.help = 60
        say(s, 'boing', 3, [x, y, LANE], 0.4 + i * 0.12, String(72 + [0, 2, 4, 7, 9, 12][i]!))
      })
    },
    heard(me, s) {
      me.whistle = s.tick + 20
    },
    body: (me): Body[] => flats.map(({ x, y }, i) => ({ shape: 'box', f: turned([x, y + 0.31 - dip(me, i) * 0.25, LANE], 0), half: [1.7, 0.05, 1.15], floor: 'cloth' })),
    draw(me, sink) {
      flats.forEach(({ x, y }, i) => canvas(sink, x, y, dip(me, i), i))
    },
    copies(me) {
      return CHAIRS.map((prop, m) => {
        const mine = seats.map((q, i) => ({ q, i })).filter(({ q }) => q.model === m)
        const at = new Float32Array(mine.length * 12)
        mine.forEach(({ q, i }, k) => {
          const t = (me.tick - me.since) / 60
          // Shut with a bang, and open again like something that is ashamed.
          const shut = me.i === i ? (t < SNAPS / 60 ? rise(0, 0.07, t) : 1 - rise(SNAPS / 60, SNAPS / 60 + 0.35, t)) : 0
          const f = turned(q.at, NORTH)
          at.set([...f.o, ...mul(f.x, SIZE * (1 - 0.82 * shut)), ...mul(f.y, SIZE * (1 + 0.16 * shut)), ...mul(f.z, SIZE)], k * 12)
        })
        return { prop, at, n: mine.length }
      })
    },
  }
  site.actor(actor)
  return (s, out) => {
    const me = s.cast[ID] as Hotel | undefined
    seats.forEach(({ at }, i) => {
      const t = me && me.i === i ? (s.tick - me.since) / 60 : 99
      // The guest is shot out of it, and comes down where it sat.
      const up = t < 1.3 ? Math.sin((t / 1.3) * Math.PI) * 3.4 : 0
      out.push({ at: [at[0], at[1] + 0.46 + up, at[2] - 0.02], yaw: NORTH, size: 0.8, tip: -0.16 - (t < 1.3 ? (t / 1.3) * Math.PI * 2 : 0) })
    })
    out.push({ at: [STAND.x + 1.1, site.land(STAND.x, STAND.z) + STAND.high, STAND.z + 1.1], yaw: -NORTH, size: 0.86, id: 'guard', cry: 'whistle' })
  }

  function squeeze(me: Hotel, s: State, r: State['ride']): void {
    const t = (s.tick - me.since) / 60
    const { at } = seats[me.i]!
    // Pressed flat on the cloth, sideways, for all to see.
    Object.assign(r, { at: [at[0], at[1] + 1.55, at[2] - 0.42], v: 0, side: 0, vy: 0, air: 0, yaw: -NORTH })
    if (r.kind === 'wheel') Object.assign(r, { up: [0, 0, -1], lean: 0, leanV: 0, crouch: 0, danger: 0, trouble: 0 } satisfies Partial<Wheel>)
    if (t < SNAPS / 60) return
    s.held = null
    if (r.kind === 'wheel') r.up = [0, 1, 0]
    s.act = null
    me.last = s.tick
    // Out again, the way he came, on his wheel.
    r.yaw = NORTH
    throwHim(s, [0, 5, -7])
    if (r.kind === 'wheel') r.help = 60
    say(s, 'spit', 3, at)
  }
}

/** How far a flat one is pressed down now. */
function dip(me: Hotel, i: number): number {
  const t = (me.tick - me.sprung[i]!) / 60
  return t > 1.4 ? 0 : t < 0.05 ? 1 : Math.cos((t - 0.05) * 24) * Math.exp(-(t - 0.05) * 4)
}
const BED: V3 = [1.7, 0.36, 1.12]
/** The frame of one that is folded out flat. */
function bed(s: Sink, f: Frame): void {
  for (const z of sides) block(s, { ...f, o: atIn(f, [0, BED[1], z * BED[2]]) }, [BED[0] + 0.1, 0.055, 0.07], oak, 0.02, STUFF.wood)
  for (const x of sides) block(s, { ...f, o: atIn(f, [x * BED[0], BED[1], 0]) }, [0.07, 0.055, BED[2] + 0.1], wheat, 0.02, STUFF.wood)
  for (const x of sides) for (const z of sides) line(s, f, [x * 1.35, BED[1], z * BED[2]], [x * 1.6, 0, z * (BED[2] + 0.1)], 0.055, oak, 5)
}
function canvas(s: Sink, x: number, y: number, deep: number, i: number): void {
  const n = 6
  const p = (k: number, z: number): V3 => {
    const u = (k / n) * 2 - 1
    return [x + u * BED[0], y + BED[1] + 0.02 - (0.07 + deep * 0.34) * (1 - u * u) * (1 - 0.35 * z * z), LANE + z * BED[2]]
  }
  for (let j = 0; j < 5; j++) {
    const c = j % 2 ? white : [red, blue][i % 2]!
    const [a, b] = [-1 + j * 0.4, -0.6 + j * 0.4]
    for (let k = 0; k < n; k++) s.quad(p(k, b), p(k + 1, b), p(k + 1, a), p(k, a), [0, 1, 0], c, STUFF.cloth)
  }
}

export const CHUTE: Rail = {
  id: 'coast.chute', kind: 'slide', reach: 1.5, speed: 0.4,
  points: [[STAND.x, 9.05, LANE - 2.0], [STAND.x, 8.7, LANE - 3.6], [STAND.x, 6.4, LANE - 8], [STAND.x, 3.9, LANE - 12.8], [STAND.x, 2.0, LANE - 17], [STAND.x, 1.15, LANE - 20.5]],
}

/** The lifeguard's stand: four legs, a deck, a rail on three sides, a slide down to the water. */
function stand(site: Site): void {
  const y = site.land(STAND.x, STAND.z), top = y + STAND.high
  const h = STAND.half
  const paint = hex(0xe9f4f2), wood = hex(0xc99a74)
  const f = turned([STAND.x, 0, STAND.z], 0)
  site.draw((s) => {
    for (let k = 0; k < 6; k++) block(s, { ...f, o: [STAND.x, top - 0.09, STAND.z - h + 0.36 + k * 0.7] }, [h + 0.1, 0.09, 0.33], k % 2 ? wood : hex(0xdcb48f), 0.03, STUFF.wood)
    for (const x of sides) for (const z of sides) line(s, f, [x * (h + 0.5), y - 0.4, z * (h + 0.5)], [x * (h - 0.1), top + 1.1, z * (h - 0.1)], 0.15, paint, 7)
    // Open to the west, where he comes in, and to the north, where the slide is.
    for (const [a, b] of [[[h, h], [h, -h]], [[-h, h], [h, h]]] as const)
      line(s, f, [a[0], top + 1.0, a[1]], [b[0], top + 1.0, b[1]], 0.09, red, 6)
    line(s, f, [h, top + 0.5, h], [h, top + 0.5, -h], 0.06, paint, 5)
    line(s, f, [-h, top + 0.5, h], [h, top + 0.5, h], 0.06, paint, 5)
  }, { solid: true, floor: 'wood', seen: 500 })
  site.draw((s) => {
    for (const x of sides) line(s, f, [x * (h + 0.3), y + 2, h + 0.3], [x * (h + 0.1), y + 5, -h - 0.1], 0.07, wood, 5)
    for (let k = 0; k < 9; k++) line(s, f, [-0.7, y + 0.6 + k * 0.75, h + 0.42 - k * 0.04], [0.7, y + 0.6 + k * 0.75, h + 0.42 - k * 0.04], 0.05, wood, 5)
    // The slide: a trough on struts.
    const p = CHUTE.points
    for (let i = 1; i < p.length; i++) {
      const [a, b] = [p[i - 1]!, p[i]!]
      for (const [x0, x1, y0, y1, c] of [[-0.75, 0.75, -0.06, -0.06, hex(0x35d3cb)], [-1, -0.75, 0.42, -0.06, white], [0.75, 1, -0.06, 0.42, white]] as const) {
        const q = [[a, x0, y0], [b, x0, y0], [b, x1, y1], [a, x1, y1]].map(([v, x, up]) => add(v as V3, [x as number, up as number, 0]))
        s.quad(q[3]!, q[2]!, q[1]!, q[0]!, [0, 1, 0], c, STUFF.gloss)
        // Its underside is a hand lower: two faces in one place flicker.
        const [i, j, k, l] = q.map((v) => add(v, [0, -0.08, 0])) as [V3, V3, V3, V3]
        s.quad(i, j, k, l, [0, -1, 0], c, STUFF.gloss)
      }
    }
    for (const [z, high] of [[-7.5, 6.5], [-14.5, 3.1]] as const) for (const x of sides) line(s, f, [x * 1.1, 0.2, z], [x * 0.8, high, z], 0.09, paint, 6)
    // On a board of its own: it had hung in the air before the sea.
    block(s, turned([STAND.x, top + 0.98, STAND.z + h + 0.09], 0), [1.95, 0.42, 0.035], white, 0.03, STUFF.wood)
    write(s, { o: [STAND.x, top + 0.98, STAND.z + h + 0.13], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, 'LIFEGUARD', { high: 0.5, colour: ink, middle: true })
  }, { seen: 500 })
  site.rail(CHUTE)
  buoys(site, CHUTE.id, [STAND.x, top, STAND.z])
  find(site, 'viking', STAND.x + 1.1, STAND.z + 1.1, { y: top + 0.86 * 2.75, abs: true })
}
export { ID as HOTEL }
void hex
