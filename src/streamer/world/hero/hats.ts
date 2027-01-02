import { add, atIn, cross, dot, mix3, mul, Sink, stamp, turned, unit, within, WORLD } from '../../deadwatch/ending/mesh'
import { clamp, ease, mix, TAU } from '../../roll/math'
import { squashed, wobble } from '../cast/craft/alive'
import { hats } from '../hats'
import { top } from '../hats/sunday'
import { lastSaid } from '../ride/moments'
import { headway } from '../ride/splat'
import type { Frame, Hat, HatMove, Profile, State, V3 } from '../types'
import { domeOf, domeOn, roundOf, touches, type Dome } from './dome'
import { hops, lags } from './lags'
import type { HeroFrames } from './props'
import { swimming } from './water'
import { scale, size, zero } from './frame'

/** The top hat is the beetle's own and none of the thirty: he gives it away (places/heap/beetle.ts). */
let [byName, known]: [Map<string, Hat>, readonly Hat[]] = [new Map(), []]
/** Those of another world than the island: they come with it (alp/hats/index.ts). */
const others = new Map<string, Hat>()
export const brings = (more: readonly Hat[]): void => { for (const h of more) others.set(h.id, h) }
/** A hat by its name; a name that nobody has drawn gets one of the thirty, always the same. */
export function hatOf(id: string): Hat {
  // On Big Cheese's own page they come after the first picture (cheese/himLater.ts).
  if (known !== hats) [byName, known] = [new Map([...hats, top].map((h) => [h.id, h])), hats]
  return byName.get(id) ?? others.get(id) ?? hats[[...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % hats.length]!
}
/** The crown of his helmet (draw/portrait.ts, `helmet`), for whatever is hollow and sits on it: so many metres from its top down, and how wide it is there. It had been a ball twice as broad, and every hollow hat stood on it on its edge. */
const TOP = 0.389, BROAD = 0.478
const HELMET: Profile = Array.from({ length: 13 }, (_, i) => { const d = i * 0.03; return [d, BROAD * Math.sqrt(1 - (1 - d / TOP) ** 2)] as const })
const wide = (p: Profile, far: number): number => {
  const i = p.findIndex(([d]) => d >= far)
  if (i < 1) return p[i < 0 ? p.length - 1 : 0]![1]
  const [[a, r], [b, q]] = [p[i - 1]!, p[i]!]
  return r + ((q - r) * (far - a)) / (b - a || 1)
}
/** How far a hollow hat comes down over the one below it, or over his helmet, before the two touch; but never over more than so much of it, or half an egg had swallowed the cup of an acorn, and nobody would have known he has it. */
const COVERS = 0.42
export function sinks(under: Hat | null, over: Hat): number {
  const crown = under ? under.crown : HELMET, hollow = over.hollow
  if (!crown || !hollow) return 0
  // Asked for every hat in every picture and every tick: it is worked out once for each two.
  let known = sunk.get(hollow)
  if (!known) sunk.set(hollow, (known = new Map()))
  let by = known.get(crown)
  if (by === undefined) known.set(crown, (by = deepest(crown, hollow, under ? under.tall * COVERS : 9)))
  return by
}
const sunk = new Map<Profile, Map<Profile, number>>()
function deepest(crown: Profile, hollow: Profile, most: number): number {
  const deep = Math.min(hollow.at(-1)![0], most)
  let s = 0
  for (let next = 0.01; next <= deep; next += 0.01) {
    for (let d = 0; d <= next; d += 0.02) if (wide(crown, d) > wide(hollow, next - d)) return s
    s = next
  }
  return s
}
/** How much higher than the foot of a hat the next one has its own. */
export const rises = (hat: Hat, next?: Hat): number => hat.tall - 0.02 - (next ? sinks(hat, next) : 0)
/** Ticks a hat he has just found flies before it sits on his head (isle/finds.ts draws it till then). */
export const LANDS = 24
/** One that somebody throws over to him takes longer: one is to see what it is (isle/cursor/prize.ts). */
export const landsIn = (hat: string): number => (hat === 'glove' ? 46 : LANDS)

// They leave one after the other, the uppermost first, each in its own direction and in its own way: what is light stays behind in the air, rocks and turns and is still
// on its way down when he lies there; what is as heavy as an anvil goes ahead, straight, and does not turn; everything else tumbles. It lands at the foot of the stack and
// takes a second, smaller leap up to its own moving perch as the ones below it arrive.
function loose(f: Frame, s: State, i: number, k: number) {
  const fall = s.fall!
  const n = s.hats.length
  const order = (i + 0.5) / n
  // Ticks since it began. As long as nobody knows when he is up again, they lie about.
  const gone = s.tick - fall.tick
  const back = fall.on < 1e8
  const on = back ? fall.on - fall.tick : 120
  const up = Math.max(1, Math.min((back ? fall.up - fall.tick : 60), on * 0.54))
  const leaves = 2 + (n - 1 - i) * Math.min(5, 30 / n)
  const fly = clamp((gone - leaves) / Math.max(20, Math.min(36, up * 0.85)))
  const hop = back ? clamp(((gone - up) / Math.max(1, on - up) - 0.68 * order) / 0.32) : 0
  if (hop === 1 || fly === 0) return f
  const { weight } = hatOf(s.hats[i])
  const light = clamp((0.62 - weight) / 0.3), heavy = clamp((weight - 2) / 2), tumbles = (1 - light) * (1 - heavy)
  // Seconds it was in the air before he was down, and since then.
  const down = Math.min(fall.hit?.tick ?? 1e9, fall.still) - fall.tick
  const air = Math.max(0, Math.min(gone, down) - leaves) / 60, since = Math.max(0, gone - down) / 60
  // On a long way down all but the anvil stay behind, and then it rains hats, one after the other.
  const behind = light * Math.min(5, air * air * 3 + air) + (1 - heavy) * (5 + 3 * order) * clamp(air * 1.6 - 0.9)
  const lag = Math.max(0, behind - (2.6 + 7.5 * (1 - light)) * since) - (since ? 0 : heavy * Math.min(2.4, air * air * 5))
  // Which of them it was when they flew off: there it lies.
  const was = fall.lay?.[i] ?? i
  // To both sides of him and past his head, never over his face: from there one looks at him.
  const angle = (was % 2 ? 1 : -1) * (0.4 + 1.6 * ((was * 0.618) % 1)) - headway(fall)
  // And clear of him, for there he sits for a while.
  const reach = (2.05 + 0.38 * Math.sin(7 * was)) * (1 + 0.3 * Math.min(2, Math.abs(lag)))
  const scatter = ease(fly)
  const off = ease(fly * 6) * (1 - ease(hop))
  const sways = light * Math.min(1, Math.abs(lag)) * 0.5 * Math.sin(gone * 0.07 + i)
  const place = add(fall.him.at, [Math.cos(angle) * reach * scatter + sways, mix(0.58 + 1.84 * order, -0.36, scatter) + lag, Math.sin(angle) * reach * scatter])
  const h = (0.96 + 1.34 * order) * (1 - 0.8 * heavy) * Math.sin(Math.PI * fly) + (0.86 + order) * Math.sin(Math.PI * hop)
  const o = add(mix3(f.o, place, off), WORLD.y, h)
  // Unwind his hat frame as angles. Interpolating the axes through a half turn flattens a hat.
  const yaw = Math.atan2(f.z[0], f.z[2])
  const pitch = Math.asin(clamp(-f.z[1] / k, -1, 1))
  const roll = Math.atan2(f.x[1], f.y[1])
  const rocks = light * Math.min(1, Math.abs(lag)) * off
  return scale(turned(o, mix(yaw, angle % TAU, off) + rocks * gone * 0.24, pitch * (1 - off) + tumbles * TAU * fly * (1 + (was % 2)) + rocks * 0.4 * Math.sin(gone * 0.11 + i),
    roll * (1 - off) + TAU * hop + rocks * 0.35 * Math.cos(gone * 0.09 + i)), k)
}

/** On the alp felt gives under whatever stands on it, a hat or somebody: that one has sunk in by so many metres, and the felt is a little flatter as long as it stands there, and much flatter for a tenth of a second as it arrives (two art directors, 2027-01-01: "a hat that does not give"). */
const DEEP = { hat: 0.07, guest: 0 } as const
function carries(s: State, soft: number, i: number, n: number, guest: boolean): number {
  if (s.map !== 'alp' || s.fall || (i >= n - 1 && !guest)) return 0
  const last = lastSaid(s, 'hat'), came = last && i === n - 2 ? (s.tick - last.tick - landsIn(last.what!)) / 60 : 9
  return soft * (0.05 + (came >= 0 && came < 0.5 ? 0.16 * Math.exp(-came * 9) * Math.cos(came * 17) : 0))
}
/** What his hats notice of him. */
function moveOf(s: State): HatMove {
  const { ride } = s
  const lately = (kind: string, ticks: number) => {
    const m = lastSaid(s, kind)
    return m ? clamp(1 - (s.tick - m.tick) / ticks) : 0
  }
  return ride.kind === 'car'
    ? { speed: ride.v, lean: ride.roll, turn: ride.wheels[2]?.turn, squeak: lately('squeak', 22) }
    : { speed: ride.v, lean: ride.lean, turn: ride.turn, thunk: lately('thunk', 26), squeak: lately('squeak', 22) }
}

/** What the pile feels from above: somebody comes down on it, and it gives, hat after hat from the top down; he is off, and it springs up. How hard, 0 to 1; and in so many ticks it has gone down, for all at once whoever sits there was a hand and a half lower from one tick to the next. */
const GIVES = 4
const FEELS: Readonly<Record<string, number>> = { 'lift-on': 0.62, 'lift-back': 0.5, 'frog-lands': 0.5, plop: 0.3, 'lift-there': -0.45 }
function fromAbove(s: State, i: number): number {
  if (s.map !== 'alp' || s.fall) return 0
  let by = 0
  for (let k = s.moments.length - 1; k >= 0; k--) { const m = s.moments[k]!, t = (s.tick - m.tick) / 60, hard = FEELS[m.kind]; if (t > 1.4) break; if (hard) by += wobble(t - (s.hats.length - 1 - i) * 0.035, hard) * clamp((s.tick - m.tick + 1) / GIVES) }
  return by
}

/** How flat the hat is pressed whose place in the tower is `i`: he lands, and it goes through them from the bottom up; and on every thunk a little. */
function pressed(s: State, i: number, soft: number, thunk = 0): number {
  const hit = lastSaid(s, 'land'), n = s.hats.length
  const lands = hit && !s.fall ? wobble((s.tick - hit.tick) / 60 - i * 0.022, clamp(hit.power * 1.6)) * (0.5 + 0.03 * (n - i)) : 0
  return clamp(soft * (lands + fromAbove(s, i) + 0.04 * thunk * Math.cos((1 - thunk) * 13 - i * 0.55)), -0.25, 0.3)
}

/** So round is the crown of his helmet, in metres: whatever tips or slides on it goes round that middle, and touches it all the while. */
const ROUND = 0.5
/** Askew: it has slid down the round of his helmet to one side, by so many degrees. */
function cocked(f: Frame, hat: Hat): Frame {
  if (!hat.cocks) return f
  const it = within(f, turned(zero, 0, (hat.cocks * Math.PI) / 180))
  return { ...it, o: add(atIn(f, [0, -ROUND, 0]), it.y, ROUND) }
}
/** How hat `i` stands over `below`, as large as his head: on the island all of them lean against his head itself, on the alp each goes after the one below it (lags.ts). Each is turned a little otherwise. */
function leans(s: State, head: Frame, below: V3, i: number): Frame {
  const turn = Math.sin(i * 4) * 0.35 + ((i && s.hats[i] && hatOf(s.hats[i - 1]).turns) || 0) * Math.PI / 180, [x, z] = s.sway[i] ?? [0, 0]
  if (s.map !== 'alp') return within(head, turned(zero, turn, clamp(z, -1, 1), clamp(-x, -1, 1)))
  const [a, b] = s.sway[i - 1] ?? [0, 0], k = Math.hypot(...head.x), y = lags(s, `hat ${s.hats[i] ?? ''}`, i, below, head, [x - a, z - b])
  const way = add(mul(head.x, Math.cos(turn)), head.z, -Math.sin(turn)), ahead = unit(add(way, y, -dot(way, y)))
  return { o: head.o, x: mul(ahead, k), y: mul(y, k), z: mul(cross(ahead, y), k) }
}
/** What is not hollow stands on the top of his helmet, which is round: so far into it, or one sees daylight under its edge. */
const STANDS = 0.035
/** So high over the top of his helmet the lowest has its foot, and so high over its own foot that of the next one on it. */
const foot = (s: State, hat: Hat): number => -sinks(null, hat) - (s.map === 'alp' && !hat.hollow ? STANDS : 0), step = (s: State, hat: Hat, next?: Hat): number => rises(hat, next) - (s.map === 'alp' && next ? DEEP.hat * (hat.soft ?? 0) : 0)
/** When he lays the lowest down all the others come down by that, in so many ticks: so high they are still. */
const DROPS = 11
function comesDown(s: State, first: Hat): number {
  const laid = s.map === 'alp' && !s.fall && Object.values(s.laid ?? {}).find((l) => s.tick - l.tick < DROPS)
  if (!laid) return 0
  const was = hatOf(laid.hat), t = (s.tick - laid.tick) / DROPS
  return (1 - t * t) * (foot(s, was) + step(s, was, first) - foot(s, first))
}
/** Somebody sits up there and a hat comes flying: he jumps so high, and it slides in under him. `seat` is where he sits, `there` where he will, and `u` how much of its way it has come. */
const JUMPS = 0.45
const jumps = (seat: Dome, there: Dome, u: number): Dome => ({ o: add(mix3(seat.o, there.o, u), unit(seat.y), JUMPS * 4 * u * (1 - u)), x: mix3(seat.x, there.x, u), y: mix3(seat.y, there.y, u), z: mix3(seat.z, there.z, u) })
const work = new Sink()
/** The round of a hat for whoever sits on it: that one has sunk in a little. */
const seatOn = (hat: Hat, f: Frame, ahead: V3): Dome | null => (hat.crown ? domeOn({ ...f, o: atIn(f, [0, -DEEP.guest * (hat.soft ?? 0), 0]) }, hat.tall, roundOf(hat.crown), ahead) : null)
/** All of them, from the bottom up. Gives the place on top of his head: that of the last hat, or of his helmet; and `frames.seat`, how round it is there. */
export function tower(m: Sink, s: State, lid: Frame, frames?: HeroFrames): V3 {
  const head = scale(lid, 1 / size), alp = s.map === 'alp'
  if (frames?.lid) frames.seat = domeOf(frames.lid)
  let o = head.o
  if (s.act?.kind === 'ears' && s.tick - s.act.tick >= 9) return o
  const move = moveOf(s)
  const flies = lastSaid(s, 'hat'), flying = flies && s.tick - flies.tick < landsIn(flies.what!) && s.hats.at(-1) === flies.what ? flies.what : undefined
  const n = s.hats.length - Number(!!flying), first = n ? hatOf(s.hats[0]) : null
  let trail = 0
  const r = s.ride, swims = !s.fall && !s.foot && r.kind === 'wheel' && ((r.ring ?? 0) > 0 || r.wet > 0.8)
  // On the alp it lies on the shell itself, wherever that is tipped to: gear.ts has whatever stands on his helmet stand upright, and as he raised his brows it slipped back under the hat by twenty degrees.
  const shell = alp && first && frames?.lid ? domeOf(frames.lid) : null, stands = leans(s, head, unit(shell ? shell.y : head.y), 0), down = first ? foot(s, first) + comesDown(s, first) : 0
  const lies = (f: Frame): Frame => (shell ? { ...f, o: add(touches(shell, unit(f.y)), unit(f.y), down) } : f)
  if (!shell && first) o = atIn(head, [0, down, 0])
  let next = lies(first ? cocked({ ...stands, o }, first) : { ...stands, o })
  let last: Frame | null = null
  o = next.o
  for (let i = 0; i < n; i++) {
    const hat = hatOf(s.hats[i]), guest = alp && !!s.load && i === n - 1
    const k = 1 / (1 + 0.052 * i), axis = next
    next = i < n - 1 || !alp ? leans(s, head, unit(axis.y), i + 1) : axis
    // What is soft bends to where the next one leans; the uppermost lags behind itself.
    const [vx, vz] = s.swayV[i] ?? [0, 0]
    const gives = (v: number) => clamp(v, -0.45, 0.45), bend = i < n - 1 ? [gives(dot(next.y, axis.x)), gives(dot(next.y, axis.z))] as const : [gives(-vx * 0.09), gives(-vz * 0.09)] as const
    const here = squashed(scale({ ...axis, o }, k), pressed(s, i, hat.soft ?? 0, move.thunk) + carries(s, hat.soft ?? 0, i, n, guest)), lies = s.fall ? loose(here, s, i, k) : here
    const up = unit([lies.x[1], lies.y[1], lies.z[1]])
    work.clear()
    hat.draw(work, s.tick / 60, { ...move, ...hat.knows?.(s), up, under: i < n - 1 || guest, bend: s.fall || swims ? undefined : bend, works: i === s.hats.length - 1 && s.top ? s.top.on : undefined })
    if (swims && r.kind === 'wheel') {
      const width = 1.42 * k
      stamp(m, work, swimming(s, r, i, k, hat.tall, trail + width / 2), k)
      trail += width
      continue
    }
    stamp(m, work, lies)
    // And what stands on felt has sunk into it.
    o = atIn(here, [0, step(s, hat, i < n - 1 ? hatOf(s.hats[i + 1]) : undefined), 0])
    if (i < n - 1) o = add(o, WORLD.y, hops(s, i + 1))
    last = here
    if (frames && !hat.ring) frames.seat = seatOn(hat, here, head.x) ?? frames.seat
  }
  const on = n ? hatOf(s.hats[n - 1]) : null
  if (alp && flying && s.load && frames?.seat) {
    const hat = hatOf(flying), y = unit(frames.seat.y), f: Frame = on && last ? { ...last, o: atIn(last, [0, step(s, on, hat), 0]) } : { ...head, o: add(touches(frames.seat, y), y, foot(s, hat)) }, there = (!hat.ring && seatOn(hat, f, head.x)) || frames.seat
    frames.seat = jumps(frames.seat, there, clamp((s.tick - flies!.tick) / landsIn(flying)))
  }
  return o
}
