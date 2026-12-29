import { atIn, box, hex, mul, Sink, stamp, turned, WORLD, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { at, ink, line, puff, sides, white } from '../../../roll/props/kit'
import { driver, dogHead, driverSeat, stationWagon } from '../../../roll/props/family'
import { carWheels } from '../../../roll/props/road'
import { kid, mom } from '../../cast'
import { say } from '../../ride/moments'
import { write } from '../../signs'
import { STUFF, type Actor, type Body, type Shot, type Site, type State, type World } from '../../types'
import { by } from './ground'
import { lasts, says, speech, tell, type Line } from './speak'
import { THINGS, thing, type ThingId } from './luggage'

// The family is still looking for the exit. Their wagon goes round and round past the filling station, the tower on its roof.
// The dog drives, Mom has the map, the kid waves. Whoever jumps from the canopy lands on the mattress.

/** Where the wagon goes: along the main road past the canopy, left, past the storm and the house, and back. */
const [a, b, c, d, e, g, h] = [by(33, 4.1), by(40, 2.7), by(49, 2.5), by(58, 2.5), by(72, 2.4), by(86, 2.2), by(97, 1.6)]
export const LINE: readonly (readonly [number, number])[] = [a, b, c, d, e, g, h, [-223.5, -169.5], [-226.6, -161], [-228.4, -149], [-229, -137], [-226.5, -126], [-219.5, -118],
  [-209, -114.4], [-197, -113.6], [-186, -117.4], [-177, -121.6], [-169, -124.6], [-162.8, -126.8], [-160.4, -131.2]]
const PACE = { road: 7, bend: 4.4, pump: 3, gains: 2.6, brakes: 6 }
const DT = 1 / 60

interface Track { x: Float32Array; z: Float32Array; y: Float32Array; yaw: Float32Array; pitch: Float32Array; bend: Float32Array; n: number; step: number; long: number }
const tracks = new WeakMap<World, Track>()
/** The loop in even steps of half a metre. */
function trackOf(w: World): Track {
  const old = tracks.get(w)
  if (old) return old
  const m = LINE.length
  const fine: [number, number][] = []
  for (let i = 0; i < m; i++) {
    const [p, q, r, s] = [-1, 0, 1, 2].map((k) => LINE[(i + k + m) % m]!) as [typeof LINE[0], typeof LINE[0], typeof LINE[0], typeof LINE[0]]
    for (let k = 0; k < 40; k++) {
      const t = k / 40
      const at = (j: 0 | 1) => 0.5 * (2 * q[j] + (r[j] - p[j]) * t + (2 * p[j] - 5 * q[j] + 4 * r[j] - s[j]) * t * t + (3 * q[j] - p[j] - 3 * r[j] + s[j]) * t * t * t)
      fine.push([at(0), at(1)])
    }
  }
  fine.push(fine[0]!)
  const far = [0]
  for (let i = 1; i < fine.length; i++) far.push(far[i - 1]! + Math.hypot(fine[i]![0] - fine[i - 1]![0], fine[i]![1] - fine[i - 1]![1]))
  const long = far.at(-1)!
  const n = Math.round(long / 0.5)
  const step = long / n
  const f = (): Float32Array => new Float32Array(n)
  const t: Track = { x: f(), z: f(), y: f(), yaw: f(), pitch: f(), bend: f(), n, step, long }
  for (let i = 0, j = 0; i < n; i++) {
    while (far[j + 1]! < i * step) j++
    const u = (i * step - far[j]!) / (far[j + 1]! - far[j]! || 1)
    t.x[i] = fine[j]![0] + (fine[j + 1]![0] - fine[j]![0]) * u
    t.z[i] = fine[j]![1] + (fine[j + 1]![1] - fine[j]![1]) * u
  }
  const get = (arr: Float32Array, i: number) => arr[((i % n) + n) % n]!
  const raw = f()
  for (let i = 0; i < n; i++) raw[i] = w.solid.under(t.x[i]!, 14, t.z[i]!)?.y ?? 12
  for (let i = 0; i < n; i++) {
    // It is as long as it is: it points from where its back wheels are to where its front wheels are.
    const [bx, bz, fx, fz] = [get(t.x, i - 5), get(t.z, i - 5), get(t.x, i + 5), get(t.z, i + 5)]
    t.yaw[i] = Math.atan2(bz - fz, fx - bx)
    let y = 0
    for (let k = -6; k <= 6; k++) y += get(raw, i + k)
    t.y[i] = y / 13
  }
  for (let i = 0; i < n; i++) {
    t.pitch[i] = Math.atan2(get(t.y, i + 5) - get(t.y, i - 5), 5)
    const turn = get(t.yaw, i + 4) - get(t.yaw, i - 4)
    t.bend[i] = Math.atan2(Math.sin(turn), Math.cos(turn)) / (8 * step)
  }
  tracks.set(w, t)
  return t
}

export interface FamilyMe {
  /** Metres along the loop, and how fast. */
  along: number
  v: number
  /** Where that is; the way it looks; how fast it turns to the left. */
  at: V3
  yaw: number
  pitch: number
  turn: number
  /** The tower's lean to its right, and how fast; the car's own. */
  lean: number
  leanV: number
  roll: number
  /** How the road bends a little further on. */
  ahead: number
  /** Metres to its left of where it should be, because somebody looked away from the road. */
  off: number
  /** Ticks at which somebody squeaked, bumped, landed on it, and took the hat; 0 for never. */
  heard: number
  bumped: number
  landed: number
  /** He is on it: for how many ticks, or for how many he has not been. */
  on: number
  away: number
  /** What Mom and the kid are saying; which of their talks comes next, and the tick at which its second line is due. */
  mom: Line | null
  kid: Line | null
  talk: number
  due: number
  /** The tick at which he found the glasses. */
  glad: number
  /** The tick at which the kid squeaks back; and for how long nobody has been near. */
  echo: number
  alone: number
}

/** What one hears of them as one rolls beside: one of these a while, in turn. */
const TALKS: readonly (readonly [who: 'kid' | 'mom', text: string, answer: string])[] = [
  ['kid', 'Are we there yet?', 'Left in three. Two.'], ['kid', "Where's Grandma?", 'On the roof, dear.'], ['kid', 'Is this it?', "It's the scenic route."],
  ['mom', "There's a church on the left.", 'There was a church on the left.'], ['kid', 'I need to go.', 'You went.'],
]

// ---- how it is packed. In the wagon's frame: x ahead, z to the right; heights over the road.

/** The mattress lies on the rack; the rest are three steps up and round. */
const RACK = 6.28
export const MATTRESS = { x: -1.55, z: -0.15, top: RACK + 1.02 }
/** A thing in a pile: `flat` lies on its back. */
type Laid = readonly [id: ThingId, yaw: number, dx: number, dz: number, flat?: true]
interface Pile {
  x: number
  z: number
  from: number
  /** Layer on layer from the bottom; in one layer they stand side by side. */
  things: readonly (readonly Laid[])[]
  /** Half of the board its top makes, and how high that is. */
  half: readonly [number, number]
  top: number
}
/** So thick is a suitcase that lies. */
const FLAT = 0.73
const highOf = (layer: readonly Laid[]): number => Math.max(...layer.map(([id, , , , flat]) => (flat ? FLAT : THINGS[id].size[1])))
const topped = (p: Omit<Pile, 'top'>): Pile => ({ ...p, top: p.from + p.things.reduce((sum, layer) => sum + highOf(layer), 0) })
const TURN = Math.PI / 2
export const PILES: readonly Pile[] = [
  topped({ x: 1.55, z: -0.2, from: RACK - 0.1, half: [1.05, 1.2], things: [[['dogcrate', TURN + 0.03, 0, 0]], [['suitcase', 0.04, 0, -0.56, true], ['suitcase', Math.PI - 0.05, 0.05, 0.56, true]]] }),
  topped({ x: -0.75, z: -2, from: RACK - 0.1, half: [1.15, 0.72], things: [[['snacks', 0, 0, 0]], [['tv', 0.03, 0, 0]], [['suitcase', -0.06, 0, 0, true]]] }),
  topped({ x: -3.35, z: -1.05, from: RACK, half: [1.05, 0.72], things: [[['dogcrate', 0.08, 0, 0]], [['snacks', -0.05, 0, 0]], [['snacks', 0.1, 0.05, 0]], [['suitcase', 0.03, 0, 0, true]]] }),
]
const TOP = PILES[2]!
/** Where the glasses on their suitcase lie, in the frame of the wagon's first body, which is the highest of the three. */
export const GLASSES: V3 = [0, (TOP.top - TOP.from) / 2, 0]

const frameOf = (me: FamilyMe): Frame => turned(me.at, me.yaw, me.roll, me.pitch)
/** A thing on the roof leans with the tower: round the rack, and the higher the more. */
function leant(f: Frame, me: FamilyMe, x: number, y: number, z: number, yaw = 0): Frame {
  const high = Math.max(0, y - RACK)
  const bend = me.lean * (0.35 + high * 0.13)
  return tilted(f, [x, y, z + Math.sin(bend) * high * 0.75], yaw, bend)
}
/** Turned about the car's long axis by `bend`, its top to the right. */
function tilted(f: Frame, o: V3, yaw: number, bend: number): Frame {
  const g = at(f, o, 0, bend)
  return yaw ? at(g, [0, 0, 0], yaw) : g
}

export const family: Actor<FamilyMe> = {
  id: 'family', at: [-196, 12, -140], wakes: 170, seen: 330,
  begin: () => ({ along: 150, v: PACE.road, at: [-196, 12, -114], yaw: 0, pitch: 0, turn: 0, lean: 0, leanV: 0, roll: 0, ahead: 0, off: 0, heard: 0, bumped: 0, landed: 0, on: 0, away: 1e6, mom: null, kid: null, talk: 0, due: 0, glad: 0, echo: 0, alone: 0 }),
  step(me, s, w) {
    const t = trackOf(w)
    const i = Math.floor(me.along / t.step) % t.n
    const ahead = (m: number): number => t.bend[Math.floor((me.along + m) / t.step) % t.n]!
    // How fast: slow in bends, slower at the pump, which the dog has to look at.
    let want = PACE.road
    for (const m of [0, 3, 6, 9]) want = Math.min(want, Math.max(PACE.bend, Math.sqrt(3.2 / Math.max(0.01, Math.abs(ahead(m))))))
    me.ahead = ahead(9)
    const atPump = me.along > 3 && me.along < 24
    if (atPump) want = Math.min(want, PACE.pump)
    if (blocked(me, s)) {
      want = 0
      if (!me.bumped || s.tick - me.bumped > 240) {
        me.bumped = s.tick
        say(s, 'toots', 2, me.at)
      }
    }
    if (s.tick - me.bumped < 50 && me.bumped) want = Math.min(want, 1.2)
    const more = Math.max(-PACE.brakes, Math.min(PACE.gains, (want - me.v) * 2.4))
    const was = me.v
    me.v = Math.max(0, me.v + more * DT)
    me.along = (me.along + me.v * DT) % t.long
    const u = me.along / t.step
    const [j, k] = [Math.floor(u) % t.n, (Math.floor(u) + 1) % t.n]
    const q = u - Math.floor(u)
    const mix = (arr: Float32Array): number => arr[j]! + (arr[k]! - arr[j]!) * q
    const yaw0 = t.yaw[j]!
    const turnBy = Math.atan2(Math.sin(t.yaw[k]! - yaw0), Math.cos(t.yaw[k]! - yaw0))
    // Somebody squeaks, the dog looks, and the car goes where the dog looks.
    const looks = me.heard && s.tick - me.heard < 80 ? sideOf(me, s) : 0
    const offWas = me.off
    me.off += (looks * 1.5 - me.off) * 0.035
    const yaw = yaw0 + turnBy * q + Math.atan2((me.off - offWas) / DT, Math.max(2, me.v)) * 0.9
    me.turn = Math.atan2(Math.sin(yaw - me.yaw), Math.cos(yaw - me.yaw)) / DT
    me.yaw = yaw
    me.pitch = mix(t.pitch) + (was - me.v) * -0.35
    me.at = [mix(t.x) - Math.sin(yaw) * me.off, mix(t.y), mix(t.z) - Math.cos(yaw) * me.off]
    // The tower: it leans out of the bend, swings, and leans to whoever sits on its edge.
    const pull = me.v * t.bend[i]! * me.v
    const side = me.on ? inCar(me, s.ride.at)[2] : 0
    const to = Math.max(-0.3, Math.min(0.3, pull * 0.05 + side * 0.035))
    const stiff = (2 * Math.PI) / 1.4
    me.leanV += ((to - me.lean) * stiff * stiff - 2 * 0.35 * stiff * me.leanV) * DT
    me.lean += me.leanV * DT
    me.roll += (pull * 0.018 + me.lean * 0.12 - me.roll) * 0.12
    rider(me, s)
    chatter(me, s)
  },
  draw(me, s, st, shot) { drawFamily(s, me, st, shot) },
  body: (me) => bodies(me),
  hit(me, i, hard, s) {
    const r = s.ride
    // All that is soft takes the run out of whoever lands on it, and the mattress most of all.
    const [x, y, z] = inCar(me, r.at)
    const top = i === 1 ? MATTRESS.top : i === 0 ? TOP.top : (PILES[i - 2]?.top ?? 0)
    if (i < 4 && hard > 1.5 && y > top - 0.4) {
      me.leanV += Math.sign(z || 1) * (i === 1 ? 0.25 : 0.4)
      r.v *= i === 1 ? 0.3 : 0.25
      if (r.kind === 'wheel') {
        r.side *= 0.3
        r.help = 40
        r.lean *= 0.4
      }
      if (i === 1) me.landed = s.tick
      return say(s, 'flump', i === 1 ? 3 : 1, r.at, Math.min(1, hard / 9))
    }
    if (i < 4 || hard < 1.2 || s.tick - me.bumped < 90) return
    me.bumped = s.tick
    if (x < 0) me.kid = tell('kid', me.kid, s, me.at, 'AGAIN.')
    else me.mom = tell('mom', me.mom, s, me.at, 'Left, dear.')
  },
  heard(me, s) {
    me.heard = s.tick
    me.echo = s.tick + 26
    me.mom = tell('mom', me.mom, s, me.at, 'Mhm.')
  },
}

function chatter(me: FamilyMe, s: State) {
  if (me.echo && s.tick >= me.echo) {
    me.echo = 0
    me.kid = tell('kid', null, s, me.at, 'Eek!', true)
  }
  if (me.on) {
    // It leans: they hang out on the other side and say where to.
    if (Math.abs(me.lean) > 0.13 && me.on % 50 === 0) {
      const second = says(me.kid, s)
      if (second) me.mom = tell('mom', me.mom, s, me.at, me.lean > 0 ? 'OTHER LEFT!' : 'LEFT! LEFT!')
      else me.kid = tell('kid', me.kid, s, me.at, 'LEFT! LEFT!')
    }
    if (!me.glad && s.found.includes('dad')) {
      me.glad = s.tick
      me.kid = tell('kid', null, s, me.at, 'AGAIN.', true)
    }
    return
  }
  const [x, , z] = inCar(me, s.ride.at)
  const near = Math.hypot(x, z)
  // Whoever comes back is honked at.
  if (near > 60) me.alone++
  else if (near < 30) {
    if (me.alone > 1200) say(s, 'toots', 2, me.at)
    me.alone = 0
  }
  const [who, text, answer] = TALKS[me.talk % TALKS.length]!
  if (me.due) {
    if (s.tick < me.due) return
    me.due = 0
    me.talk++
    me.mom = tell('mom', null, s, me.at, answer, true)
  } else if (near < 24 && s.tick % 30 === 0 && !says(me.mom, s) && !says(me.kid, s) && s.tick - Math.max(me.mom?.tick ?? -1e6, me.kid?.tick ?? -1e6) > 540) {
    me[who] = tell(who, null, s, me.at, text, true)
    me.due = s.tick + lasts(text) + 24
  }
}

/** Its left is 1, its right -1: on which side of the car he is. */
const sideOf = (me: FamilyMe, s: State): number => {
  const [, , z] = inCar(me, s.ride.at)
  return z > 0.5 ? -1 : z < -0.5 ? 1 : 0
}
function inCar(me: FamilyMe, p: V3): V3 {
  const [x, y, z] = [p[0] - me.at[0], p[1] - me.at[1], p[2] - me.at[2]]
  const [cy, sy] = [Math.cos(me.yaw), Math.sin(me.yaw)]
  return [x * cy - z * sy, y, x * sy + z * cy]
}
/** He, or his cheese, is on the road before it. */
function blocked(me: FamilyMe, s: State): boolean {
  const [x, y, z] = inCar(me, s.ride.at)
  return x > 3.5 && x < 6 + me.v * 1.1 && Math.abs(z) < 2.4 && Math.abs(y) < 3
}
function rider(me: FamilyMe, s: State): void {
  const [x, y, z] = inCar(me, s.ride.at)
  const on = !s.fall && y > 5.5 && y < 14 && Math.abs(x) < 5 && Math.abs(z) < 3.4 && s.ride.air < 60
  if (on) {
    if (!me.on) {
      if (me.away < 7200) me.mom = tell('mom', me.mom, s, me.at, 'There you are. Left.', true)
      else me.kid = tell('kid', me.kid, s, me.at, 'AGAIN.', true)
    }
    me.on++
    me.away = 0
    // Up here one falls off an edge, not over on the spot: that it sways is enough.
    if (s.ride.kind === 'wheel' && s.ride.air === 0) s.ride.help = Math.max(s.ride.help, 4)
  } else {
    me.on = s.ride.air && me.on ? me.on : 0
    me.away++
  }
}

function bodies(me: FamilyMe): Body[] {
  const f = frameOf(me)
  const ahead: V3 = [Math.cos(me.yaw), 0, -Math.sin(me.yaw)]
  const v = mul(ahead, me.v)
  const pile = (p: Pile): Body => {
    const high = p.top - p.from
    const g = leant(f, me, p.x, p.top, p.z)
    return { shape: 'box', f: { ...g, o: atIn(g, [0, -high / 2, 0]) }, half: [p.half[0], high / 2, p.half[1]], floor: 'wood', v, turn: me.turn }
  }
  return [
    pile(TOP),
    { shape: 'box', f: tilted(f, [MATTRESS.x, MATTRESS.top - 0.51, MATTRESS.z], 0, me.lean * 0.35), half: [2.15, 0.51, 1.45], floor: 'cloth', v, turn: me.turn, bounce: 0 },
    pile(PILES[0]!), pile(PILES[1]!),
    { shape: 'box', f: at(f, [0, 0.98, 0]), half: [3.95, 0.62, 1.78], floor: 'metal', v, turn: me.turn },
    // The roof, and the side of the cabin that is not open.
    { shape: 'box', f: at(f, [-1, 5.95, -0.45]), half: [3, 0.28, 1.46], floor: 'metal', v, turn: me.turn },
    { shape: 'box', f: at(f, [-0.9, 3.6, -1.7]), half: [2.9, 2.1, 0.1], floor: 'metal', v, turn: me.turn },
  ]
}

function drawFamily(s: Sink, me: FamilyMe, st: State, shot: Shot): void {
  const f = frameOf(me)
  const t = st.tick / 60
  const p = inCar(me, st.ride.at)
  const near = Math.hypot(p[0], p[2])
  wagon(s, f, me)
  // Whoever is on the tower makes it lean, and they hang out on the other side and scream.
  const scream = Math.min(1, Math.max(0, Math.abs(me.lean) - 0.1) * 9)
  const shout = me.on > 0 ? Math.max(scream, 0.15) : scream
  // Dad's pile of books is still on the seat. The dog can see over the wheel with it, too.
  const books = driverSeat(f), seat = at(books, [0, 0.39, 0])
  stamp(s, made('books', (p) => {
    for (const [i, c] of [hex(0x2374de), hex(0x1dc471), hex(0xffbd17)].entries()) {
      const g = at(WORLD, [0, 0.065 + i * 0.13, 0], i * 0.35 - 0.3)
      box(p, g, [0.42, 0.06, 0.5], c)
      box(p, at(g, [0.03, 0, 0]), [0.41, 0.042, 0.505], white)
    }
  }), books)
  stamp(s, made('driver', driver), seat)
  const pumpAt = me.along > 3 && me.along < 26
  const toHim = Math.atan2(-p[2], p[0])
  const look = st.tick - me.heard < 80 && me.heard ? Math.max(-1.7, Math.min(1.7, toHim)) : pumpAt ? -1.35 : -0.1 + 0.2 * Math.sin(t * 0.9)
  stamp(s, made('dog', dogHead), at(seat, [0.1, 1.4 + 0.03 * Math.sin(t * 6), 0], look, 0.05 * Math.sin(t * 2.2)))
  const out = -Math.sign(me.lean || 1) * scream
  const m = at(f, [0.95, 1.83, 0.62])
  // Mom behind her map. Now and then she turns it round.
  const flip = (st.tick % 900) < 40 ? ((st.tick % 900) / 40) * Math.PI : Math.floor(st.tick / 900) % 2 ? Math.PI : 0
  mom(s, m, { sit: 1, look: me.on ? 0.1 : 0.25 * Math.sin(t * 0.5), talk: says(me.mom, st) || shout > 0.3 ? 0.5 + 0.5 * Math.sin(t * 21) : 0, lean: me.roll * -0.8, out: out > 0 ? out * 0.9 : 0, point: 0.75, wave: 0.42 })
  map(s, at(m, [0.86, 0.98, 0.02], 0, 0, 0.12 + 0.05 * Math.sin(t * 7)), flip)
  // The kid waves at everybody.
  const wave = near < 45 ? 0.75 + 0.25 * Math.sin(t * 13) : 0.2
  const k = at(f, [-0.95, 1.83, 0.86])
  kid(s, k, { sit: 1, look: near < 45 ? Math.max(-1.5, Math.min(1.5, Math.atan2(-(p[2] - 0.9), p[0] + 0.95))) : -1.2, wave, out: near < 45 || scream > 0.2 ? 0.75 : 0.1, talk: says(me.kid, st) || shout > 0.1 ? 0.5 + 0.5 * Math.sin(t * 17) : near < 20 ? 0.3 : 0,
    spin: t * me.v * 0.3 })
  signals(s, f, me, st)
  load(s, f, me, st)
  speech(s, atIn(m, [0.4, 1.7, 0.6]), shot, me.mom, st, undefined, -1)
  speech(s, atIn(k, [0, 1.5, 0.9]), shot, me.kid, st)
}
/** He signals at every bend, long before it. */
function signals(s: Sink, f: Frame, me: FamilyMe, st: State) {
  const side = Math.abs(me.ahead) > 0.045 && st.tick % 44 < 22 ? -Math.sign(me.ahead) : 0
  if (side) for (const x of [3.86, -3.86]) puff(s, at(f, [x, 1.36, 1.72 * side]), [0.13, 0.15, 0.15], hex(0xffa21f), 7, STUFF.glow)
}
/** What is drawn once and set down in every picture. */
const parts = new Map<string, Sink>()
function made(name: string, draw: (s: Sink) => void): Sink {
  let p = parts.get(name)
  if (!p) {
    parts.set(name, (p = new Sink()))
    draw(p)
  }
  return p
}
const AXLE = [2.64, 0.67, 1.655] as const
/** The wagon with its wheels going round: the prop has them first, all four, so its body is what comes after. */
function wagon(s: Sink, f: Frame, me: FamilyMe) {
  const wheels = made('wheels', (p) => carWheels(p, WORLD, AXLE[0], AXLE[2]))
  const body = made('wagon', (p) => {
    const all = new Sink()
    stationWagon(all)
    p.room((all.n - wheels.n) / 10)
    p.data.set(all.data.subarray(wheels.n, all.n))
    p.n = all.n - wheels.n
  })
  stamp(s, body, f)
  const one = wheels.n / 4
  for (let i = 0; i < 4; i++) {
    const o: V3 = [AXLE[0] * (i < 2 ? -1 : 1), AXLE[1], AXLE[2] * (i % 2 ? 1 : -1)]
    const part = made(`wheel ${i}`, (p) => {
      p.room(one / 10)
      p.data.set(wheels.data.subarray(i * one, (i + 1) * one))
      p.n = one
    })
    // The front ones steer into the bend.
    const g = at(f, o, i < 2 ? 0 : Math.max(-0.5, Math.min(0.5, (me.turn * 4.5) / Math.max(2, me.v))), 0, -me.along / AXLE[1])
    stamp(s, part, { ...g, o: atIn(g, [-o[0], -o[1], -o[2]]) })
  }
}
const map = (s: Sink, f: Frame, flip: number): void => stamp(s, made('map', (p) => sheet(p, WORLD)), at(f, [0, 0, 0], 0, flip))
function sheet(s: Sink, g: Frame) {
  for (const k of sides) {
    const h = at(g, [0.04 * -1, 0, 0.36 * k], k * 0.22)
    box(s, h, [0.012, 0.42, 0.37], white)
    for (let i = 0; i < 2; i++) box(s, at(h, [0.014, 0.12 - i * 0.2, 0]), [0.003, 0.012, 0.2], [0.82, 0.8, 0.78])
  }
  write(s, at(g, [0.03, -0.27, 0], Math.PI / 2), 'page 2 of 2', { high: 0.1, colour: ink, fat: 0.6, middle: true })
}

function load(s: Sink, f: Frame, me: FamilyMe, st: State): void {
  const squash = Math.max(0, 1 - (st.tick - me.landed) / 26) * (me.landed ? 1 : 0)
  stampThing(s, 'mattress', tilted(f, [MATTRESS.x, RACK - 0.04, MATTRESS.z], 0, me.lean * 0.35), 0.9 * squash * Math.abs(Math.cos((st.tick - me.landed) * 0.28)))
  for (const p of PILES) {
    let y = p.from
    for (const layer of p.things) {
      for (const [id, yaw, dx, dz, flat] of layer) {
        const g = leant(f, me, p.x + dx, y, p.z + dz, yaw)
        stampThing(s, id, flat ? at(g, [0, FLAT / 2, 0.56], 0, -Math.PI / 2) : g)
      }
      y += highOf(layer)
    }
  }
  // Straps over all of it, drawn tight by nobody.
  for (const [x, z, y] of [[1.75, -1.1, 8.4], [-3.4, -1.9, 10.2]] as const) {
    const top = leant(f, me, x, y, z).o
    line(s, turned([0, 0, 0], 0), atIn(f, [x, 5.9, -1.95]), top, 0.035, ink, 4)
  }
}
const stampThing = (s: Sink, id: ThingId, f: Frame, on?: number): void => stamp(s, thing(id, on), f)

export function theFamily(site: Site): void {
  site.actor(family)
}
