import { dice, Sink, smooth, stamp, turned, type Frame } from '../../../deadwatch/ending/mesh'
import { edge } from '../height'
import { say } from '../../ride/moments'
import type { LiftMe } from '../../isle/lift'
import { liftsOf, meOf, type Lift } from '../../isle/lift'
import { pileOf } from '../../isle/pile'
import { waterAt } from '../../ride/water'
import type { Site, State, V3, World } from '../../types'
import { crowds } from './crowds'
import { DORMOUSE } from './dormouse'
import { fetcher } from './fetch'
import { guest, type Guest } from '../guest'
import { flyers } from './flyers'
import { FROG, JUMP, type Jumps } from './frog'
import { HEDGEHOG } from './hedgehog'
import { Soft } from './kit'
import { lifeOf } from './meadow'
import { MARMOT, type Watch } from './marmot'
import { SNAIL } from './snail'

// Who of them waits where, where he wants to be, and what each does by himself. How they look is in their own files; how anybody gets on and rides is that of everybody (isle/lift.ts).
//
// Where he wants to be is a spot called `snail.home`, `frog.home`, `dormouse.home`, `hedgehog.home` or `marmot.home`, set by whoever builds that place, under whatever place it is. Until there is one it is here. It has to be
// where one gets straight to it from a path: along those whoever takes him there is led (isle/route.ts).

const HOMES = {
  snail: [106, 138, -0.5], frog: [243, 35, 0], dormouse: [-223, -34, Math.PI], hedgehog: [-164, -175.5, -1.4], marmot: [122, -296, -Math.PI / 2],
} as const satisfies Record<string, readonly [x: number, z: number, yaw: number]>
type Who = keyof typeof HOMES

const settled = new WeakSet<World>()
/** The places come one after the other, and in any order: which of them has made somebody's home is only known when all of them stand. */
function finds(w: World): void {
  if (settled.has(w)) return
  settled.add(w)
  for (const { id, lift } of liftsOf(w)) {
    if (!(id in HOMES)) continue
    const l = lift as { to: Lift['to']; stays?: Lift['stays'] }, to = Object.keys(w.spots).find((n) => n.endsWith(`${id}.home`) && !n.startsWith('alp.')) ?? (id === 'marmot' && w.spots['rocks.home'] ? 'rocks.home' : `alp.${id}.home`), { at, yaw } = w.spots[to]!
    l.to = to
    // Whoever lies in one place for good lies in that one.
    if (l.stays) l.stays = [at[0], at[2], yaw]
  }
}
const flat = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])
const go = (me: LiftMe, s: State, does: LiftMe['does']): void => { me.does = does; me.since = s.tick }

/** Whoever is not made for running stays where he has come down, and waits there for as long as it takes: whoever has lost him has only to roll by. */
function stays(me: LiftMe, s: State): void {
  if ((me.does === 'sits' && s.tick - me.since > 50) || me.does === 'runs' || me.does === 'comes' || me.does === 'walks' || me.does === 'cross') go(me, s, 'waits')
}
/** And gets on as soon as the wheel is near enough: he does not come to it. */
const passes = (_me: LiftMe, s: State, _w: World, far: number): boolean => far < 4.6 && Math.abs(s.ride.v) < 13

/** The snail goes on, a metre in ten seconds: to the lettuces while he waits, and among them when he is there. He never turns round; but the way bends a little, and after seven minutes he comes by where he has been. */
const PACE = 0.1 / 60, WIDE = 6.5
function crawls(me: LiftMe, s: State, w: World): void {
  if ((s.night ?? 0) > 0.6) return
  // The way he goes is his own: where he looks meanwhile is that of everybody who waits (isle/lift.ts).
  const own = (me.own ??= { yaw: me.yaw }) as { yaw: number }
  own.yaw += PACE / WIDE
  const at: V3 = [me.at[0] + Math.cos(own.yaw) * PACE, me.at[1], me.at[2] - Math.sin(own.yaw) * PACE], y = w.solid.under(at[0], at[1] + 0.8, at[2])?.y
  // Something stands there: he goes round it.
  if (y !== undefined && Math.abs(y - me.at[1]) < 0.3) me.at = [at[0], y, at[2]]
  else own.yaw += 0.02
  if (me.does === 'there') me.yaw = own.yaw
}

/** The frog: how long he sits still up there, in ticks, from and to. And how fast he goes up: whoever sits on him goes up too, and comes down after him. */
const STILL = [230, 640] as const, LEAPS = 9, OTHERS = 10.5
function hops(me: LiftMe, s: State, w: World): void {
  if (me.does !== 'rides') return void (me.own = undefined)
  if (dives(me, s, w)) return
  const own = (me.own ??= { at: -1e6, next: s.tick + 200 } satisfies Jumps) as Jumps
  if (s.tick === own.at + JUMP) say(s, 'frog-lands', 2, me.at, 1, 'frog')
  if (s.tick < own.next) return
  // No two waits are equally long, and never in the air, in a fall or where the mouse has to be steady.
  if (s.fall || s.held || (s.ride.kind === 'wheel' && (s.ride.air > 0 || s.ride.danger > 0.25))) return void (own.next = s.tick + 30)
  own.at = s.tick
  own.next = s.tick + STILL[0] + Math.round(dice(s.tick * 0.731 + me.nth) * (STILL[1] - STILL[0]))
  say(s, 'frog-hops', 3, me.at, 1, 'frog')
  for (const { me: o } of pileOf(w, s)) if (o.does === 'rides' && o.nth >= me.nth) {
    o.up = (o.up ?? 0) + 0.02
    o.upV = -(o === me ? LEAPS : OTHERS)
    o.squash = 0
  }
  // It is felt all the way down: the hats, and him.
  s.swayV.forEach((v, i) => { v[1] += (i % 2 ? -1 : 1) * 1.3; v[0] -= 0.9 })
  if (s.ride.kind === 'wheel') s.ride.leanV += ((s.tick % 2) * 2 - 1) * 0.22
}

/** Any water will do that is deeper than he is high (the lead, 2027-01-01; a stranger had tried six): so near it has to be, in metres, and so much lower or higher. */
const WATER = { deep: 1.15, near: [2.5, 4.5, 6.5, 8.5], low: 12, high: 2, looks: 6 } as const
function deepNear(w: World, from: V3): V3 | null {
  const deep = (x: number, z: number): number | null => { const y = waterAt(w, x, z, from[1]); return y !== null && y - (w.solid.under(x, y + 0.2, z)?.y ?? -1e3) > WATER.deep ? y : null }
  for (const r of WATER.near) for (let k = 0; k < 12; k++) {
    const x = from[0] + Math.cos(k * 0.5236) * r, z = from[2] + Math.sin(k * 0.5236) * r, y = deep(x, z)
    if (y === null || y > from[1] + WATER.high || y < from[1] - WATER.low || [[0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]].some(([a, b]) => deep(x + a!, z + b!) === null)) continue
    if (!w.solid.ray([from[0], from[1] + 3.4, from[2]], [x, y + 0.4, z])) return [x, y, z]
  }
  return null
}
/** One long leap, a splash, and a look back. On the bank his slice hangs on its twig, as with everybody. */
function dives(me: LiftMe, s: State, w: World): boolean {
  if (me.does !== 'rides' || s.tick % WATER.looks || s.fall || s.held || s.rail || s.tick - me.since < 60) return false
  const at = s.ride.at, to = deepNear(w, at)
  if (!to) return false
  let bank: V3 = at
  for (let i = 1; i < 24; i++) { const u = i / 24, x = to[0] + (at[0] - to[0]) * u, z = to[2] + (at[2] - to[2]) * u, y = w.solid.under(x, Math.max(at[1], to[1]) + 1.5, z)?.y; if (y !== undefined && y > to[1] + 0.15 && waterAt(w, x, z, y) === null) { bank = [x, y, z]; break } }
  const sits: V3 = [to[0], to[1] - 0.42, to[2]]
  Object.assign(me, { found: bank, mark: null, close: null, got: s.tick, stood: undefined, from: me.at, lands: sits, looks: Math.atan2(sits[2] - at[2], at[0] - sits[0]), does: 'leaves', since: s.tick, own: undefined } satisfies Partial<LiftMe>)
  say(s, 'lift-there', 4, me.at, 1, 'frog')
  say(s, 'frog-hops', 3, me.at, 1, 'frog')
  return true
}
/** In the water for good: he looks back at who has brought him, and then he swims a little, never far. */
function bathes(me: LiftMe, s: State, w: World): boolean {
  if (!me.found || !me.lands) return false
  const t = s.tick - me.since, o = me.lands
  if (t === 1) say(s, 'splash', 3, [o[0], o[1] + 0.4, o[2]], 0.7, 'frog')
  const him = Math.atan2(me.at[2] - s.ride.at[2], s.ride.at[0] - me.at[0]), a = Math.max(0, t - 300) * 0.006, r = 0.9 * Math.min(1, Math.max(0, t - 300) / 300), x = o[0] + Math.sin(a) * r, z = o[2] + (1 - Math.cos(a)) * r, swims = t > 300 && flat(s.ride.at, o) > 14
  me.at = [x, (waterAt(w, x, z) ?? o[1] + 0.42) - 0.42 + 0.05 * Math.sin(s.tick * 0.05), z]
  const to = swims ? Math.atan2(-Math.sin(a), Math.cos(a)) : him
  me.yaw += Math.atan2(Math.sin(to - me.yaw), Math.cos(to - me.yaw)) * 0.1
  return true
}

/** Who sits on a hedgehog sits there for so long. */
const PRICKS = 80
function pricks(me: LiftMe, s: State, w: World): void {
  if (me.does !== 'rides') return
  for (const { a, me: o } of pileOf(w, s)) if (o.does === 'rides' && o.nth === me.nth + 1 && s.tick - Math.max(o.since, (me.own as number | undefined) ?? 0) > PRICKS && (o.upV ?? 0) === 0) {
    me.own = s.tick
    say(s, 'ouch', 2, o.at, 1, a.id)
    for (const { me: all } of pileOf(w, s)) if (all.does === 'rides' && all.nth > me.nth) {
      all.up = (all.up ?? 0) + 0.02
      all.upV = -7.5 - 0.6 * (all.nth - me.nth)
    }
  }
}

/** The marmot sees everything first: how far ahead, and how near somebody large has to be. Each thing once, and not again for so many ticks; and a while between any two of them. */
const LOOKS = { ahead: [9, 14, 20], near: 34, gap: 300, again: { abyss: 1300, large: 2400, bend: 700 } } as const
const LARGE = /hen|cock|greg|cat|eagle|owl/
function watches(me: LiftMe, s: State, w: World): void {
  const own = (me.own ??= { at: -1e6 } satisfies Watch) as Watch & { said?: Record<string, number> }
  if (me.does !== 'rides' || s.tick - own.at < LOOKS.gap || s.tick % 5 || s.fall || Math.abs(s.ride.v) < 2) return
  const { at, yaw, v } = s.ride, way = v < 0 ? -1 : 1, before = (d: number): V3 => [at[0] + Math.cos(yaw) * d * way, at[1], at[2] - Math.sin(yaw) * d * way], said = (own.said ??= {}), fresh = (what: string, again: number): boolean => s.tick - (said[what] ?? -1e6) > again
  const calls = (what: string, sees: V3): void => { own.at = said[what] = s.tick; own.sees = sees; say(s, 'marmot-whistles', 3, me.at, 1, 'marmot') }
  // The end of the world.
  const abyss = fresh('abyss', LOOKS.again.abyss) ? LOOKS.ahead.map(before).find((p) => edge(p[0], p[2]) < 5) : undefined
  if (abyss) return calls('abyss', abyss)
  // Somebody large: each of them once in a while.
  for (const a of w.actors) {
    if (!LARGE.test(a.id) || a.id.startsWith('bell') || !fresh(a.id, LOOKS.again.large)) continue
    const m = s.cast[a.id], o = (m !== undefined && a.where?.(m, w)) || a.at
    if (flat(o, at) < LOOKS.near) return calls(a.id, o)
  }
  // A bend, taken fast.
  if (s.ride.kind === 'wheel' && Math.abs(v) > 6.5 && Math.abs(s.ride.lean) > 0.22 && fresh('bend', LOOKS.again.bend)) calls('bend', before(12))
}
/** The tick at which the young one has last whistled at home: then all of them stand (places/rocks/marmots.ts). */
export const whistled = (s: State): number => { const me = meOf(s, 'marmot'); return me?.does === 'there' ? ((me.own as Watch | undefined)?.at ?? -1e6) : -1e6 }

/** What one hears of somebody who says nothing: the snail's very small "wheee" when he has never been so fast, a snore, a snuffle. Seldom, and only from near by. */
function murmurs(me: LiftMe, s: State, what: 'wheee' | 'dozes' | 'snuffles', every: number): void {
  if (s.tick % every || flat(me.at, s.ride.at) > 9) return
  if (what === 'wheee' ? me.does === 'rides' && Math.abs(s.ride.v) > 7.5 : me.does !== 'flies') say(s, what, 1, me.at, 0.5, what)
}

/** What each of them does besides, every tick. */
const DOES: Readonly<Record<Who, Partial<Lift>>> = {
  snail: {
    at: [-34, 111, 0], boards: passes,
    step(me, s, w) { stays(me, s); murmurs(me, s, 'wheee', 410); if (me.does === 'waits' && s.tick > 1) crawls(me, s, w) },
    lives(me, s, w) { crawls(me, s, w); return true },
  },
  dormouse: { at: [-58, -176, -0.6], boards: passes, step(me, s) { stays(me, s); murmurs(me, s, 'dozes', 330) }, stays: [HOMES.dormouse[0], HOMES.dormouse[1], HOMES.dormouse[2]] },
  frog: { at: [70, 128, 0.4], step: hops, lives: bathes },
  hedgehog: { at: [-147, 158.5, -1.2], step(me, s, w) { pricks(me, s, w); murmurs(me, s, 'snuffles', 470) } },
  marmot: {
    at: [66, -178, 0.6], step: watches,
    // There he keeps watch as all of them do, one after the other.
    lives(me, s) { const own = (me.own ??= { at: -1e6 }) as Watch; if (s.tick - me.since === 100 || (flat(s.ride.at, me.at) < 26 && s.tick - own.at > 900)) { own.at = s.tick; own.sees = s.ride.at; say(s, 'marmot-whistles', 3, me.at, 1, 'marmot') } return false },
  },
}
/** Where each of them waits, and where he wants to be: there the grass is low (alp/game.ts), or nobody would see him in it, nor what he wants. */
export const STANDS: readonly (readonly [x: number, z: number])[] = (Object.keys(HOMES) as Who[]).flatMap((id) => [DOES[id].at, HOMES[id]].flatMap((p) => (p ? [[p[0], p[1]] as const] : [])))
const LOOK: Readonly<Record<Who, Lift>> = { snail: SNAIL, frog: FROG, dormouse: DORMOUSE, hedgehog: HEDGEHOG, marmot: MARMOT }

/** How far each of them turns up there to the side on which the eye is: so one sees a face and no back. The snail a little less, for he wants the wind in his. */
const TURNED: Readonly<Record<Who, number>> = { snail: 1.1, dormouse: 1.15, frog: 1, hedgehog: 1.15, marmot: 0.75 }
const part = new Sink()
function aside(most: number, draw: Lift['draw']): Lift['draw'] {
  const sides = new WeakMap<object, number>()
  return (sink, p) => {
    // He turns once he sits, and out of it again as he gets off.
    const much = p.does === 'rides' ? smooth(p.t / 0.5) : p.does === 'leaves' ? 1 - smooth(p.t / 0.25) : 0
    if (!much || p.wrong > 0.5 || !p.eye || !p.me) return draw(sink, p)
    // To his left more than nothing. Right behind him it is on neither side: then he stays as he sits.
    const left = Math.atan2(-p.eye[2], p.eye[0]), side = Math.abs(left) > 2.75 ? (sides.get(p.me) ?? -1) : Math.sign(left) || -1
    sides.set(p.me, side)
    const by = much * Soft.of(p.me, p.now).to('aside', Math.min(most, Math.abs(left)) * side, 3.2)
    part.clear()
    // The tower leans to his own side as far as he has not turned away from it.
    draw(part, { ...p, lean: p.lean * Math.cos(by) })
    stamp(sink, part, turned([0, 0, 0], by))
  }
}

/** A slice of a branch that is held or leans: `up` is how far it looks to the sky (0: straight ahead), `round` how far to his left. */
const held = (o: V3, up: number, round = 0): Frame => turned(o, Math.PI / 2 + round, -up, 0)
/** What each wants, burnt into a slice of a branch, and where that is on him (alp/guest.ts): before his chest, clear of his fur and below his mouth. The hedgehog holds it out in his own hands. It leans on the
 * dormouse's tail while he sleeps, and lies on his back while he rides, for that is what one sees of him then. */
export const HANGS: Readonly<Record<Who, Pick<Guest, 'wants' | 'neck' | 'slice' | 'hangs'>>> = {
  snail: { wants: 'lettuce', neck: [1.2, 0.6, 0.2], slice: 0.27 }, frog: { wants: 'pond', neck: [0.62, 0.66, 0.36], slice: 0.33 }, marmot: { wants: 'rocks', neck: [0.58, 1.9, 0.36], slice: 0.3 },
  hedgehog: { wants: 'hedge', neck: [0.8, 0.5, 0.34], slice: 0.29, hangs: () => held([1, 0.27, 0], 0.95) },
  dormouse: { wants: 'hollow', neck: [0.7, 0.72, 0.34], slice: 0.32, hangs: (p) => (p.does === 'waits' ? held([1.4, 0.3, 0.36], 0.35, -0.15) : held([-0.3, 1.2, 0], 0.94, Math.PI)) },
}
/** All who want to be taken somewhere. One line in the builder of the alp. */
export function passengers(site: Site): void {
  for (const id of Object.keys(HOMES) as Who[]) {
    const [x, z, yaw] = HOMES[id], does = DOES[id]
    // (`awake`: he sleeps at night as everybody does, but nobody up here has a lamp of his own for it.)
    site.spot(`${id}.home`, x, z, yaw)
    site.spot(id, ...(does.at ?? LOOK[id].at))
    const it = guest({ ...LOOK[id], ...does, ...HANGS[id], to: `alp.${id}.home`, step(me, s, w) { finds(w); does.step?.(me, s, w) } })
    it.lift.draw = aside(TURNED[id], it.lift.draw)
    site.actor(it)
  }
}
/** Everybody of the mouse's own size, and whoever is smaller. */
export function folk(site: Site): void {
  passengers(site)
  fetcher(site)
  lifeOf(site)
  flyers(site)
  crowds(site)
}
