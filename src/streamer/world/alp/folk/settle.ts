import { Sink, smooth, stamp, turned } from '../../../deadwatch/ending/mesh'
import { edge } from '../height'
import { say } from '../../ride/moments'
import type { LiftMe } from '../../isle/lift'
import { liftsOf, meOf, type Lift } from '../../isle/lift'
import { pileOf } from '../../isle/pile'
import type { Site, State, V3, World } from '../../types'
import { colony, crowds } from './crowds'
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
// Where he wants to be is a spot called `snail.home`, `frog.home`, `dormouse.home`, `hedgehog.home` or `marmot.home`, set by whoever builds that place, under whatever place it is. Until there is one it is here. It has to be within
// fifteen metres of a path, or have one of its own: whoever is taken there is led along the paths (isle/route.ts).

const HOMES = {
  snail: [106, 138, -0.5], frog: [243, 35, 0], dormouse: [-223, -34, Math.PI], hedgehog: [-161.7, -185.7, -0.6], marmot: [122, -296, -Math.PI / 2],
} as const satisfies Record<string, readonly [x: number, z: number, yaw: number]>
type Who = keyof typeof HOMES

const settled = new WeakSet<World>()
/** The places come one after the other, and in any order: which of them has made somebody's home is only known when all of them stand. */
function finds(w: World): void {
  if (settled.has(w)) return
  settled.add(w)
  for (const { id, lift: l } of liftsOf(w)) if (id in HOMES) (l as { to: Lift['to'] }).to = Object.keys(w.spots).find((n) => n.endsWith(`${id}.home`) && !n.startsWith('alp.')) ?? `alp.${id}.home`
}
const flat = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])
const go = (me: LiftMe, s: State, does: LiftMe['does']): void => { me.does = does; me.since = s.tick }

/** Whoever is not made for running stays where he has come down, and waits there for as long as it takes: whoever has lost him has only to roll by. */
function stays(me: LiftMe, s: State): void {
  if ((me.does === 'sits' && s.tick - me.since > 50) || me.does === 'runs' || me.does === 'comes' || me.does === 'walks' || me.does === 'cross') go(me, s, 'waits')
}
/** And gets on as soon as the wheel is near enough: he does not come to it. */
const passes = (_me: LiftMe, s: State, _w: World, far: number): boolean => far < 4.6 && Math.abs(s.ride.v) < 13

/** The snail goes on, a metre in ten seconds: to the lettuces while he waits, and among them when he is there. He never turns round. */
const PACE = 0.1 / 60
function crawls(me: LiftMe, w: World, yaw: number): void {
  const at: V3 = [me.at[0] + Math.cos(yaw) * PACE, me.at[1], me.at[2] - Math.sin(yaw) * PACE], y = w.solid.under(at[0], at[1] + 0.8, at[2])?.y
  if (y !== undefined && Math.abs(y - me.at[1]) < 0.3) me.at = [at[0], y, at[2]]
}

/** The frog: how long he sits still up there, in ticks, from and to. And how fast he goes up: whoever sits on him goes up too, and comes down after him. */
const STILL = [250, 520] as const, LEAPS = 9, OTHERS = 10.5
function hops(me: LiftMe, s: State, w: World): void {
  if (me.does !== 'rides') return void (me.own = undefined)
  const own = (me.own ??= { at: -1e6, next: s.tick + 200 } satisfies Jumps) as Jumps
  if (s.tick === own.at + JUMP) say(s, 'frog-lands', 2, me.at, 1, 'frog')
  if (s.tick < own.next) return
  // No two waits are equally long, and never in the air, in a fall or where the mouse has to be steady.
  if (s.fall || s.held || (s.ride.kind === 'wheel' && (s.ride.air > 0 || s.ride.danger > 0.25))) return void (own.next = s.tick + 30)
  own.at = s.tick
  own.next = s.tick + STILL[0] + ((s.tick * 7919) % (STILL[1] - STILL[0]))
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

/** The marmot sees everything first: how far ahead, how near somebody large has to be; and so long he is content. */
const LOOKS = { ahead: [9, 14, 20], near: 34, again: 260 } as const
const LARGE = /hen|cock|greg|cat|eagle/
function watches(me: LiftMe, s: State, w: World): void {
  const own = (me.own ??= { at: -1e6 } satisfies Watch) as Watch
  if (me.does !== 'rides') return
  if (s.tick - own.at < LOOKS.again || s.tick % 5 || s.fall || Math.abs(s.ride.v) < 2) return
  const { at, yaw, v } = s.ride, way = v < 0 ? -1 : 1, before = (d: number): V3 => [at[0] + Math.cos(yaw) * d * way, at[1], at[2] - Math.sin(yaw) * d * way]
  // The end of the world.
  const abyss = LOOKS.ahead.map(before).find((p) => edge(p[0], p[2]) < 5)
  // Somebody large.
  const who = abyss ? null : w.actors.find((a) => { if (!LARGE.test(a.id) || a.id.startsWith('bell')) return false; const m = s.cast[a.id], o = (m !== undefined && a.where?.(m, w)) || a.at; return flat(o, at) < LOOKS.near })
  // A bend, taken fast.
  const bend = !abyss && !who && s.ride.kind === 'wheel' && Math.abs(v) > 8 && Math.abs(s.ride.lean) > 0.3
  if (!abyss && !who && !bend) return
  own.at = s.tick
  own.sees = abyss ?? who?.at ?? before(12)
  say(s, 'marmot-whistles', 3, me.at, 1, 'marmot')
}
/** The tick at which the young one has last whistled at home: all of them stand (crowds.ts). */
const whistled = (s: State): number => { const me = meOf(s, 'marmot'); return me?.does === 'there' ? ((me.own as Watch | undefined)?.at ?? -1e6) : -1e6 }

/** What each of them does besides, every tick. */
const DOES: Readonly<Record<Who, Partial<Lift>>> = {
  snail: {
    at: [-34, 111, 0], boards: passes,
    step(me, s, w) { stays(me, s); if (me.does === 'waits' && s.tick > 1) crawls(me, w, me.yaw) },
    lives(me, _s, w) { crawls(me, w, me.yaw); return true },
  },
  dormouse: { at: [-58, -176, -0.6], boards: passes, step: stays, stays: [HOMES.dormouse[0], HOMES.dormouse[1], HOMES.dormouse[2]] },
  frog: { at: [70, 128, 0.4], step: hops },
  // (Where he had been, ten metres on, there stands a tree since the round is planted, and he sat in its top.)
  hedgehog: { at: [-157.5, 178, 1.2], step: pricks },
  marmot: {
    at: [66, -178, 0.6], step: watches,
    // There he keeps watch as all of them do, one after the other.
    lives(me, s) { const own = (me.own ??= { at: -1e6 }) as Watch; if (s.tick - me.since === 100 || (flat(s.ride.at, me.at) < 26 && s.tick - own.at > 900)) { own.at = s.tick; own.sees = s.ride.at; say(s, 'marmot-whistles', 3, me.at, 1, 'marmot') } return false },
  },
}
/** Where each of them waits, and where he wants to be: there the grass is low (alp/game.ts), or nobody would see him in it, nor what he wants. */
export const STANDS: readonly (readonly [x: number, z: number])[] = (Object.keys(HOMES) as Who[]).flatMap((id) => [DOES[id].at, HOMES[id]].flatMap((p) => (p ? [[p[0], p[1]] as const] : [])))
const LOOK: Readonly<Record<Who, Lift>> = { snail: SNAIL, frog: FROG, dormouse: DORMOUSE, hedgehog: HEDGEHOG, marmot: MARMOT }

/** How far each of them turns up there to the side on which the eye is: so one sees a face and no back. The snail least, for he wants the wind in his. */
const TURNED: Readonly<Record<Who, number>> = { snail: 0.8, dormouse: 1.15, frog: 1, hedgehog: 1.15, marmot: 0.75 }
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

/** What each wants, burnt into a slice of a branch, and where that hangs on him: how far ahead his chest is, how high the string lies, how broad (alp/guest.ts). It hangs a hand before that, or it is in his fur. */
const HANGS: Readonly<Record<Who, Pick<Guest, 'wants' | 'neck' | 'slice' | 'hangs'>>> = {
  snail: { wants: 'lettuce', neck: [1.2, 0.58, 0.26], slice: 0.27 }, frog: { wants: 'pond', neck: [0.68, 0.74, 0.36], slice: 0.3 }, dormouse: { wants: 'hollow', neck: [1.32, 0.9, 0.34], slice: 0.33 },
  hedgehog: { wants: 'hedge', neck: [1.12, 0.6, 0.3], slice: 0.28 }, marmot: { wants: 'rocks', neck: [0.8, 1.72, 0.36], slice: 0.4 },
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
  colony(site, whistled, (w) => { finds(w); return w.spots[liftsOf(w).find((a) => a.id === 'marmot')!.lift.to as string]!.at })
}
