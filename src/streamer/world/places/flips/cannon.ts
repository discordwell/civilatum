import { add, atIn, Sink, stamp, turned, WORLD, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { clamp, ease, mix, wrap } from '../../../roll/math'
import { at, lathe, line, partOf, puff } from '../../../roll/props/kit'
import { piece } from '../../cast/paint'
import { LATER } from '../../ride/fall'
import { quatOf } from '../../ride/loose'
import { draws, type Mouth } from '../../isle/mouth'
import { say } from '../../ride/moments'
import { newWheel } from '../../ride/state'
import { spun } from '../../ride/turns'
import { board, write } from '../../signs'
import { STUFF, type Actor, type Body, type Site, type State, type World } from '../../types'
import { CANNON, CANVAS, F } from './plan'
import { C } from './shapes'

// The cannon. In at the round door at its back, or from above into its mouth. The door shuts, a second of nothing, BANG.
// On the island its barrel goes round like the hand of a clock, clack, four seconds at each place, and the board on it says which one that is. Whoever comes at it finds its door turned to
// him, from wherever he comes, and is sucked in; then it swings round, three, two, one, and shoots him there: the cheese first, then he behind it; at the top he catches up with it, and comes down on it.

export const BARREL = { long: 9, inside: 1.8, tilt: (55 * Math.PI) / 180, pivot: 2.1 }
const HOLDS = 60
/** Who flies falls like this: he alone, and a car. */
const FALLS = { him: 17, car: 16 }
/** Where the hand of the clock stops: something soft at each. */
const ROUND = [['plate.land', 'CAR GAME (1)'], ['rally.land', 'cone rally'], ['coast.land', 'flamingos'], ['heap.land', 'the Trash'], ['trail.land', 'trail_west_OLD']] as const
const STOPS = 240
/** On the island: it turns its door to whoever is so near and comes at it, takes him in from so near, and counts for so many ticks. */
const TAKES = { deep: 34, near: 6.4, counts: 102 } as const
/** How far A and D carry him to either side on the way, in metres. */
const ASIDE = 15

export interface CannonState {
  yaw: number
  /** Which way it goes round the clock, and when it last clapped to a stop. */
  hand: number
  clack: number
  /** Where a game wants it to shoot, and so many metres short of it: the rest is steering. */
  game: { aim: V3; short?: number } | null
  load: { tick: number; who: 'him' | 'car' | 'wheel'; from: V3; to: V3; short: number } | null
  /** The tick of the last shot. */
  fired: number
  /** He is on his way over the island. */
  fly: { since: number; long: number; from: V3; to: V3; high: number; aside: number; sideV: number; yaw: number } | null
  /** Until he has rolled again he keeps his feet. */
  sure: boolean
  /** The tick at which somebody last came at its door. */
  comes?: number
}
const PIVOT: V3 = [CANNON.x, F + BARREL.pivot, CANNON.z]
export const barrelOf = (me: CannonState): Frame => turned(PIVOT, me.yaw, 0, BARREL.tilt)
export const mouthOf = (me: CannonState): V3 => atIn(barrelOf(me), [BARREL.long, 0, 0])
/** Aims it, from a game's own rules. */
export function aimCannon(s: State, aim: V3, short = 5): void {
  const me = s.cast[cannon.id] as CannonState | undefined
  if (me) me.game = { aim, short }
}

/** How fast it has to be to come down there. */
function speed(from: V3, to: V3, short: number, g: number): number {
  const far = Math.max(4, Math.hypot(to[0] - from[0], to[2] - from[2]) - short)
  const [c, t] = [Math.cos(BARREL.tilt), Math.tan(BARREL.tilt)]
  return clamp(Math.sqrt((g * far * far) / (2 * c * c * Math.max(0.5, far * t - (to[1] - from[1])))), 12, 40)
}

/** What it points at now. */
function target(me: CannonState, s: State, w: World): { to: V3; short: number } {
  if (me.game) return { to: me.game.aim, short: me.game.short ?? 5 }
  const all = ROUND.filter(([name]) => w.spots[name])
  const canvas: V3 = [CANVAS.x, F + CANVAS.high, CANVAS.z]
  return { to: all.length ? w.spots[all[me.hand % all.length][0]].at : canvas, short: 0 }
}

/** What the board says: the place it shoots at next. */
const nameOf = (me: CannonState): string => ROUND[me.hand % ROUND.length][1]
/** Its door as whoever comes from `at` finds it. */
const door = (at: V3): Mouth => {
  const yaw = Math.atan2(at[2] - PIVOT[2], PIVOT[0] - at[0])
  return { at: [PIVOT[0] - Math.cos(yaw) * 2.6, F, PIVOT[2] + Math.sin(yaw) * 2.6], yaw, seen: [PIVOT[0], F, PIVOT[2]], deep: TAKES.deep, least: 6 }
}
/** Swings the barrel round, one tick of it. */
function swings(me: CannonState, s: State, yaw: number, most: number): void {
  const off = wrap(yaw - me.yaw)
  if (Math.abs(off) > most && Math.abs(off) <= most * 2) {
    me.clack = s.tick
    if (!me.game) say(s, 'clack', 1, PIVOT, 1, cannon.id)
  }
  me.yaw = wrap(me.yaw + clamp(off, -most, most))
}

export const cannon: Actor<CannonState> = {
  id: 'flips.cannon', at: [CANNON.x, F, CANNON.z], wakes: 900, seen: 330,
  begin: () => ({ yaw: -2.24, hand: 0, clack: -999, game: null, load: null, fired: -999, fly: null, sure: false }),
  body(me): readonly Body[] {
    const f = barrelOf(me)
    return [{ shape: 'ball', f: turned(PIVOT, 0), half: [2.3, 2.3, 2.3], floor: 'metal' },
      { shape: 'box', f: { ...f, o: atIn(f, [5.2, 0, 0]) }, half: [3.4, 1.9, 1.9], floor: 'metal' }]
  },
  step(me, s, w) {
    if (me.fly) return over(me, s, w)
    if (me.sure && (s.fall || (s.ride.air === 0 && s.tick - me.fired > 60))) {
      me.sure = false
      s.odd = { ...s.odd, sure: false }
    }
    if (me.load) return loaded(me, s, w)
    if (Math.hypot(s.ride.at[0] - PIVOT[0], s.ride.at[2] - PIVOT[2]) > 260) return
    if (!me.game && s.tick - me.fired > 90 && s.ride.kind === 'wheel') {
      const comes = draws(s, cannon.id, [door(s.ride.at)])
      if (comes) {
        me.comes = s.tick
        swings(me, s, comes.mouth.yaw!, 0.11)
        // The last metres it draws like a vacuum cleaner.
        if (comes.left < TAKES.near) s.ride.v += clamp(10 - s.ride.v, 0, 0.3)
        if (comes.left < 1.6) return take(me, s, w, 'wheel', s.ride.at)
        return
      }
    }
    if (!me.game && s.tick % STOPS === 0) me.hand++
    const { to } = target(me, s, w)
    swings(me, s, Math.atan2(-(to[2] - PIVOT[2]), to[0] - PIVOT[0]), me.game ? 0.02 : 0.085)
    if (s.held || s.tick - me.fired < 90) return
    if (s.fall) {
      // Into its mouth, which draws him in.
      if (s.tick >= s.fall.up) return
      const { him } = s.fall, m = mouthOf(me)
      const d: V3 = [m[0] - him.at[0], m[1] - him.at[1], m[2] - him.at[2]]
      const far = Math.hypot(...d)
      if (far > 3.4) return
      him.v = add(him.v, d, 0.5)
      if (far < 1.5) take(me, s, w, 'him', him.at)
      return
    }
    // In at the back.
    const r = s.ride
    const [c, n] = [Math.cos(me.yaw), -Math.sin(me.yaw)]
    const [dx, dz] = [r.at[0] - PIVOT[0], r.at[2] - PIVOT[2]]
    const [along, side] = [dx * c + dz * n, dz * c - dx * n]
    const long = r.kind === 'car' ? 5.2 : 4
    if (along > -1.5 || along < -long || Math.abs(side) > 1.7 || r.at[1] > F + 1 || Math.abs(wrap(r.yaw - me.yaw)) > 1 || r.v < 0.5) return
    take(me, s, w, r.kind, r.at)
  },
  draw(me, sink, s, shot) { paint(sink, me, s, shot.at) },
}

function take(me: CannonState, s: State, w: World, who: 'him' | 'car' | 'wheel', from: V3): void {
  // Where it points when the door shuts, there it stays.
  me.load = { tick: s.tick, who, from, ...target(me, s, w) }
  s.held = cannon.id
  say(s, 'loaded', 3, from, 1, cannon.id)
}

/** So long it takes from the door to the bang. */
const holds = (me: CannonState): number => (me.load?.who === 'wheel' && !me.game ? TAKES.counts : HOLDS)
function loaded(me: CannonState, s: State, w: World): void {
  const load = me.load!, t = s.tick - load.tick
  if (load.who === 'wheel' && !me.game && t > 14) {
    swings(me, s, Math.atan2(-(load.to[2] - PIVOT[2]), load.to[0] - PIVOT[0]), 0.085)
    if (t % 34 === 0 && t < TAKES.counts) say(s, 'tonk', 2, PIVOT, 0.6 + t / 250)
  }
  const f = barrelOf(me), m = mouthOf(me)
  // He alone looks out of its mouth; with the cheese he is down in its round end.
  const inside: V3 = load.who === 'him' ? atIn(f, [BARREL.long - 0.75, 0, 0]) : load.who === 'car' ? atIn(f, [2, 0, 0]) : [PIVOT[0], F + 0.1, PIVOT[2]]
  const u = ease(t / 14)
  const p: V3 = [0, 1, 2].map((k) => load.from[k] + (inside[k] - load.from[k]) * u) as unknown as V3
  const him = load.who === 'him' && s.fall ? s.fall.him : null
  if (him) Object.assign(him, { at: p, v: [0, 0, 0], w: [0, 0, 0], q: quatOf(turned(p, me.yaw)) })
  else s.ride.at = p
  if (t < holds(me)) return
  me.load = null
  me.fired = s.tick
  say(s, 'bang', 5, m, 1, cannon.id)
  if (load.who === 'wheel') return begin(me, s, w, m, load.to)
  const v = speed(m, load.to, load.short, him ? FALLS.him : FALLS.car)
  if (him) Object.assign(him, { at: m, v: [f.x[0] * v, f.x[1] * v, f.x[2] * v], w: [f.z[0] * -3, 0, f.z[2] * -3] })
  else Object.assign(s.ride, { at: m, yaw: me.yaw, pitch: BARREL.tilt * 0.6, v: v * Math.cos(BARREL.tilt), side: 0, vy: v * Math.sin(BARREL.tilt), air: 14 })
  if (s.fall) s.fall.tick = s.tick
  s.held = null
}

// ---- over the island

function begin(me: CannonState, s: State, w: World, from: V3, to: V3): void {
  const far = Math.hypot(to[0] - from[0], to[2] - from[2])
  const ground = w.solid.under(to[0], to[1] + 6, to[2])?.y ?? to[1]
  me.fly = { since: s.tick, long: Math.round(clamp(150 + far * 0.45, 200, 360)), from, to: [to[0], ground, to[2]], high: Math.min(90, 34 + far * 0.13), aside: 0, sideV: 0, yaw: me.yaw }
}

/** Where one is on the way, `u` of it done. */
function pathAt(me: CannonState, u: number): V3 {
  const { from, to, high, aside, yaw } = me.fly!
  return [mix(from[0], to[0], u) + Math.sin(yaw) * aside * u, mix(from[1], to[1], u) + 4 * high * u * (1 - u), mix(from[2], to[2], u) + Math.cos(yaw) * aside * u]
}

function over(me: CannonState, s: State, w: World): void {
  const fly = me.fly!
  const r = s.ride
  if (r.kind !== 'wheel') return void (me.fly = s.held = null)
  const t = s.tick - fly.since, u = t / fly.long
  fly.sideV += (s.input.lean * 9 - fly.sideV) * 0.06
  fly.aside = clamp(fly.aside + fly.sideV / 60, -ASIDE, ASIDE)
  const p = pathAt(me, u)
  const [q, z] = [pathAt(me, u + 0.004), pathAt(me, u - 0.004)]
  const v = [0, 1, 2].map((k) => ((q[k] - z[k]) / (0.008 * fly.long)) * 60) as unknown as V3
  if (u < 0.5) {
    // The cheese in front; he comes after it with his arms out, and has it at the top.
    const late = 0.045 * (1 - ease(u / 0.48))
    const him = pathAt(me, Math.max(0, u - late))
    const up = 1.6 * ease((u - 0.3) / 0.2)
    const old = s.fall
    const nose = Math.atan2(v[1], Math.hypot(v[0], v[2]))
    s.fall = {
      kind: 'drop', tick: old?.tick ?? s.tick, still: LATER, up: LATER, heave: LATER, on: LATER, wet: false, from: { at: fly.from, yaw: fly.yaw },
      alone: { yaw: fly.yaw, lean: 0, turn: 0, v: 0, coin: LATER },
      him: { at: add(him, [0, up, 0]), q: quatOf(turned(him, fly.yaw, 0, nose - 1.2 + 1.2 * ease((u - 0.3) / 0.2))), v, w: [0, 0, 0] },
      thing: { at: p, q: spun(old?.thing.q ?? quatOf(turned(p, fly.yaw)), [Math.sin(fly.yaw) * -9, 0, Math.cos(fly.yaw) * -9], 1 / 60), v, w: [0, 0, 0] },
    }
    r.at = [him[0], him[1], him[2]]
    return
  }
  if (s.fall) {
    s.fall = null
    s.ride = { ...newWheel({ at: p, yaw: fly.yaw }), radius: r.radius, whole: r.whole, air: 14 }
    say(s, 'up', 3, p)
  }
  const wheel = s.ride
  if (wheel.kind !== 'wheel') return
  const lean = clamp(fly.sideV * 0.05, -0.4, 0.4)
  Object.assign(wheel, { at: [p[0], p[1] - 1, p[2]], yaw: fly.yaw, v: 0, vy: 0, air: 14, lean, leanV: 0, turn: wheel.turn + 0.16 })
  const floor = w.solid.under(p[0], p[1] + 1, p[2])?.y ?? -Infinity
  if (u < 1 && p[1] - 1 > floor + 3) return
  // The last metres are his own.
  Object.assign(wheel, { v: Math.min(9, Math.hypot(v[0], v[2]) * 0.2), vy: -9, lean: lean * 0.5 })
  s.odd = { ...s.odd, sure: true }
  me.sure = true
  me.fly = null
  s.held = null
}

const OUT = piece((s, f) => void write(s, f, 'OUT', { high: 0.95, middle: true, colour: C.white })), IN = piece((s, f) => void write(s, f, 'IN', { high: 1.05, middle: true }))
// The last eleven ticks of loading are the only times the muzzle changes shape.
function gun(fine: boolean) {
  const tubes = Array.from({ length: 12 }, (_, i) => partOf(s => {
    const swell = i ? 0.12 * Math.sin((HOLDS - 12 + i) * 1.7) : 0
    const g = at(WORLD, [0, 0, 0], 0, 0, -Math.PI / 2)
    const r = BARREL.inside
    puff(s, WORLD, [2.25, 2.25, 2.25], C.ink, fine ? 24 : 14, 1)
    lathe(s, g, [[0.4, 2.2], [1.2, 2.25, C.red], [1.7, 2.25, C.ink], [4.9, 2.05, C.white], [5.3, 2.05, C.ink], [7.9, 2 + swell], [8.1, 2.45 + swell, C.orange], [8.9, 2.5 + swell, C.orange],
      [9, r + swell, C.dark], [5.5, r, C.dark], [5.4, 0.01]], C.ink, fine ? 36 : 18, 1, 'none')
  }))
  const mount = partOf(s => {
    lathe(s, at(WORLD, [-1.7, -0.5, 0], 0, 0, Math.PI / 2), [[0, 1.75], [0.55, 1.7], [0.6, 1.4, C.dark], [0.2, 1.38, C.dark], [0.2, 0.01]], C.yellow, fine ? 32 : 16, 1, 'none')
    // One looks into the dark.
    lathe(s, at(WORLD, [-1.7, -0.5, 0], 0, 0, Math.PI / 2), [[0.57, 1.41, [0.13, 0.09, 0.19]], [0.56, 1.22, [0.09, 0.06, 0.13]], [0.555, 0.98, [0.05, 0.035, 0.075]], [0.55, 0.01]], [0.13, 0.09, 0.19], fine ? 32 : 16, STUFF.flat, 'none')
    for (const z of [-1, 1]) {
      const cheek = at(WORLD, [0, -BARREL.pivot + 0.2, z * 2.45])
      for (const x of [-1.5, 1.5]) line(s, cheek, [x, 0, 0], [0, BARREL.pivot + 0.1, 0], 0.26, C.blue, 6)
      puff(s, at(WORLD, [0, 0, z * 2.45]), [0.5, 0.5, 0.35], C.yellow, fine ? 20 : 10, 1)
    }
  })
  const hatch = partOf(s => {
    lathe(s, at(WORLD, [0, 0, 0], 0, 0, Math.PI / 2), [[-0.12, 1.4], [0.12, 1.4], [0.2, 1.1]], C.yellow, fine ? 32 : 16, 1)
  })
  return { tubes, mount, hatch }
}
const closeGun = gun(true), farGun = gun(false)
const smokeBall = piece((s, f) => puff(s, f, [1, 1, 1], C.white, 8))

function paint(s: Sink, me: CannonState, state: State, eye: V3): void {
  const f = barrelOf(me)
  const t = state.tick - me.fired
  // It kicks back, and its mouth swells as the shot goes through. Coming to a stop it wags.
  const kick = t < 40 ? Math.exp(-t / 7) * 1.1 : 0
  const swell = me.load ? Math.max(0, state.tick - me.load.tick - holds(me) + 12) : 0
  const wag = state.tick - me.clack < 50 ? Math.sin((state.tick - me.clack) * 0.7) * Math.exp(-(state.tick - me.clack) / 9) * 0.05 : 0
  const b = at(f, [-kick, 0, 0], wag)
  const [x, y, z] = PIVOT
  const gun = Math.hypot(eye[0] - x, eye[1] - y, eye[2] - z) < 36 ? closeGun : farGun
  stamp(s, gun.tubes[swell] ?? gun.tubes[0], b)
  OUT(s, at(b, [6.7, 2.12, 0], 0, -Math.PI / 2, 0))
  // The door at its back, which claps shut behind him.
  const open = me.load ? 1 - ease((state.tick - me.load.tick) / 10) : 1
  const back = turned(PIVOT, me.yaw)
  stamp(s, gun.mount, back)
  const door = at(back, [-2.3 - open * 0.25, -0.5, -1.75 * open], open * 1.9)
  stamp(s, gun.hatch, door)
  IN(s, at(door, [-0.22, 0, 0], -Math.PI / 2))
  if (t < 50) smoke(s, mouthOf(me), t, eye)
  if (me.game || state.ride.kind !== 'wheel') return
  // Before the barrel, on the side of whoever looks, and turned to him: where to, and then how long still.
  const dx = eye[0] - x, dz = eye[2] - z, far = Math.hypot(dx, dz) || 1, turn = Math.atan2(dx, dz)
  const front = (up: number): V3 => [x + (dx / far) * 3.1, y + up, z + (dz / far) * 3.1]
  const left = me.load?.who === 'wheel' ? Math.ceil((TAKES.counts - state.tick + me.load.tick) / 34) : 0, beat = left ? ((TAKES.counts - state.tick + me.load!.tick) % 34) / 34 : 0
  stamp(s, plate(nameOf(me)), turned(front(left ? 1.6 : 3.7), turn - Math.PI / 2, 0, wag * 0.6))
  // It hangs from the barrel on two cords.
  for (const k of [-1, 1]) { const o = front((left ? 1.6 : 3.7) + 0.45), hook = atIn(b, [left ? 4 : 6, 0, 0]); line(s, turned([0, 0, 0], 0), [o[0] + Math.cos(turn) * k, o[1], o[2] - Math.sin(turn) * k], hook, 0.03, C.steel, 4) }
  if (left) write(s, turned(front(3.5), turn), String(left), { high: 1.7 + 0.6 * beat, middle: true, colour: C.yellow, fat: 1.3, stuff: STUFF.screen })
  // Dust and popcorn run into the open door while somebody comes at it.
  else if (state.tick - (me.comes ?? -1e6) < 20) for (let i = 0; i < 14; i++) {
    const u = 1 - (((state.tick * 1.6 + i * 23) % 60) / 60), a = i * 2.4 + u * 5, r = 0.3 + 1.5 * u
    smokeBall(s, turned([x - Math.cos(me.yaw) * (2.6 + 6 * u) + Math.sin(me.yaw) * Math.cos(a) * r, y - 0.4 + Math.sin(a) * r, z + Math.sin(me.yaw) * (2.6 + 6 * u) + Math.cos(me.yaw) * Math.cos(a) * r], a), 0.05 + 0.12 * u)
  }
}
const plates = new Map<string, Sink>()
/** The board with a name on it, made once for each. */
function plate(name: string): Sink {
  let s = plates.get(name)
  if (!s) {
    plates.set(name, (s = new Sink()))
    board(`next: ${name}`, 'arrow', { high: 0.62, post: 0 }).draw(s)
  }
  return s
}
/** Where the eye goes through it, it makes room. */
function smoke(s: Sink, m: V3, t: number, eye: V3): void {
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, u = t / 50
    const o: V3 = [m[0] + Math.cos(a) * (0.8 + 3.4 * u), m[1] + 0.8 + (1 + (i % 3)) * 1.3 * u, m[2] + Math.sin(a) * (0.8 + 3.4 * u)]
    const near = Math.hypot(o[0] - eye[0], o[1] - eye[1], o[2] - eye[2])
    const k = (1 + (i % 3) * 0.3) * Math.sin(Math.PI * Math.min(1, u * 0.8 + 0.2)) * clamp((near - 4) / 5)
    if (k > 0.05) smokeBall(s, turned(o, a), k)
  }
}

export function setCannon(site: Site): void {
  site.actor(cannon)
  site.draw((s) => {
    const o = turned([CANNON.x, F, CANNON.z], 0)
    lathe(s, o, [[-0.2, CANNON.turn], [0.1, CANNON.turn], [0.16, CANNON.turn - 0.4, C.white], [0.17, CANNON.turn - 0.9, C.deep], [0.17, 0.01]], C.white, 32, 0, 'none')
  }, { solid: true, floor: 'metal' })
}
