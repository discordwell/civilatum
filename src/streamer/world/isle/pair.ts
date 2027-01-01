import { add, clamp, cross, dot, mix3, Sink, smooth, sub, unit } from '../../deadwatch/ending/mesh'
import { moves, seen, stands, type Chunk } from '../film/coarse'
import { towerHigh } from '../ride/hats'
import { tips } from '../ride/level'
import { lastSeen, lentOf } from '../ride/lent'
import { past, sightOf } from '../ride/sight'
import { waterAt } from '../ride/water'
import { heightAt } from '../solid'
import type { Eye, State, V3, World } from '../types'
import { between } from './antics'
import { HALT, markOf, ONWARD, STAYS } from './halt'
import { justThere, meOf } from './lift'
import { nextOne, shoulder } from './next'
import { WELCOME } from './welcome'

// He who has brought somebody and that one, in one picture for as long as it lasts, their faces and nothing before them: "Grandma gets to her deck chair, and the picture looks through the legs of a bench" (a stranger,
// 2026-12-31). While he still pulls up (halt.ts) it looks for the place from which the two of them make the best picture: both large, on an upright phone too, where there is no room for two beside each other and one of them
// has to be nearer; her face; the round side of his cheese; and behind them where she wanted to be, and not a slope of grass.

/** Whoever is in it: from his foot to over his head, half as wide, and the part of that which is his face. */
export interface One { at: V3; high: number; half: number; face: readonly [low: number, top: number] }
/** The mouse on his cheese: to over his helmet. */
const HIM = { high: 4.2, half: 0.95, face: [2.1, 3.7] } as const
/** Of the height of the picture: so much is under their feet and over their heads, upright and wide. Over them stands what somebody says. */
const ROOM = { tall: { foot: 0.2, head: 0.2 }, wide: { foot: 0.1, head: 0.17 } } as const
/** Of its width: so much is kept clear at both sides. */
const SIDE = 0.05
/** No lens is narrower, and none is wider, in a wide window and upright. */
const LENS = [0.62, 1.2, 1.4] as const
/** By so much a tick it closes and opens at the most, in radians: two who watched a lens that went faster were queasy (2026-12-31). */
const CLOSES = 0.0048, OPENS = 0.011

/** Where each of them is in it: from -1 to 1, right and up. */
interface Box { left: number; right: number; low: number; top: number; far: number }
export interface Photo { eye: Eye; him: Box; her: Box; /** So wide a lens it takes to have both, though none opens as far. */ needs: number }
/** From one point the two of them, whatever shape the window has. */
export function photo(own: Eye, o: V3, him: One, her: One, shape: number): Photo {
  const room = shape < 1 ? ROOM.tall : ROOM.wide, mid = between(him.at, her.at)
  let yaw = Math.atan2(mid[2] - o[2], mid[0] - o[0]), pitch = Math.atan2(mid[1] + 1.6 - o[1], Math.hypot(mid[0] - o[0], mid[2] - o[2])), t = 1
  const box = ({ at, high, half }: One): Box => {
    const [c, s, q, r] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch)], [x, y, z] = sub(at, o), ahead = x * c + z * s, side = -x * s + z * c
    const on = (h: number): [number, number] => { const far = Math.max(0.4, ahead * q + (y + h) * r); return [((y + h) * q - ahead * r) / far, far] }
    const [low, near] = on(0), [top] = on(high), k = Math.max(0.4, Math.min(near, ahead * q + (y + high) * r))
    return { left: (side - half) / k, right: (side + half) / k, low, top, far: Math.max(0.4, ahead) }
  }
  let [a, b] = [box(him), box(her)]
  for (let i = 0; i < 5; i++) {
    const [left, right, low, top] = [Math.min(a.left, b.left), Math.max(a.right, b.right), Math.min(a.low, b.low), Math.max(a.top, b.top)]
    t = Math.max((top - low) / 2 / (1 - room.foot - room.head), (right - left) / 2 / shape / (1 - 2 * SIDE))
    if (i === 4) break
    yaw += Math.atan((left + right) / 2)
    pitch = clampTo(pitch + Math.atan(low + t * (1 - 2 * room.foot)), 1.1)
    ;[a, b] = [box(him), box(her)]
  }
  const needs = 2 * Math.atan(t), wide = clampIn(needs, LENS[0], shape < 1 ? LENS[2] : LENS[1]), k = Math.tan(wide / 2), l = Math.max(2, Math.hypot(...sub(mid, o)))
  const f: V3 = [Math.cos(yaw) * Math.cos(pitch), Math.sin(pitch), Math.sin(yaw) * Math.cos(pitch)], part = (q: Box): Box => ({ left: q.left / k / shape, right: q.right / k / shape, low: q.low / k, top: q.top / k, far: q.far })
  // Both of them are sharp: as with every other eye the nearer one had been, and he a cloud behind Grandma's shoulder.
  // What has to stay in sight begins before the nearer one: whoever is nearer than that and large is left out by the painter (draw/way.ts), and it had been Grandma herself.
  const [p, q] = [him, her].map(({ at }): V3 => [at[0] - o[0], at[1] + 1.5 - o[1], at[2] - o[2]]) as [V3, V3], d = Math.hypot(...p) < Math.hypot(...q) ? p : q, u = Math.max(0.3, 1 - 1.6 / (Math.hypot(...d) || 1))
  return { eye: { ...own, at: o, aim: add(o, f, l), up: [0, 1, 0], wide, soft: 0, on: [o[0] + d[0] * u, o[1] + d[1] * u, o[2] + d[2] * u], both: true }, him: part(a), her: part(b), needs }
}
const clampIn = (v: number, low: number, high: number): number => Math.max(low, Math.min(high, v)), clampTo = (v: number, most: number): number => clampIn(v, -most, most)
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))

/** Each of the two is at least so high in it, as a part of its height, and neither higher than that. */
const LARGE = 0.31, HUGE = 0.62
const share = (b: Box): number => (b.top - b.low) / 2
/** So much of one box lies in the other one, 0 to 1. */
const inside = (a: Box, b: Box): number => (Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.top, b.top) - Math.max(a.low, b.low))) / Math.max(1e-6, (a.right - a.left) * (a.top - a.low))
const faceOf = (b: Box, { high, face }: One): Box => ({ ...b, low: b.low + ((b.top - b.low) * face[0]) / high, top: b.low + ((b.top - b.low) * face[1]) / high, left: b.left * 0.75 + b.right * 0.25, right: b.left * 0.25 + b.right * 0.75 })
/** How little one likes a picture, by where the two of them are in it. `looks`: the way she looks; `yaw`: he. */
function dear({ eye, him, her, needs }: Photo, he: One, she: One, shape: number, yaw: number, looks: number | undefined): number {
  const [a, b] = [share(him), share(her)], small = (v: number): number => Math.max(0, 1 - v / LARGE), nearer = him.far < her.far
  // Whoever is nearer covers the other one: his face not at all, and of the rest of him not too much.
  const hid = nearer ? inside(faceOf(her, she), him) * 1.6 + inside(her, him) * 0.5 : inside(faceOf(him, he), her) * 1.6 + inside(him, her) * 0.5
  const to = (p: V3): number => Math.atan2(p[2] - eye.at[2], eye.at[0] - p[0]), over = needs - (shape < 1 ? LENS[2] : LENS[1])
  return (small(a) + small(b)) * 2.6 + Math.max(0, a - HUGE) * 2 + Math.max(0, b - HUGE) * 2 + hid + (looks === undefined ? 0 : 1.1 * Math.max(0, 0.55 - Math.cos(to(she.at) - looks)))
    + 0.35 * Math.abs(Math.cos(to(he.at) - yaw)) + Math.max(0, eye.wide - 1) * 0.35 + Math.max(0, over) * 4
}

/** Whoever is nearer than this to him, in metres, is in one picture with him. And so many metres before he stands it goes over there, so that it is there when she gets off: until then it rides along behind him, for he came past
 * right before it, or was not to be seen at all. */
const PAIR = 30, GOES = 3.4
/** Where it may stand: so far round her from the side away from him, in radians; so far from her, besides half of how wide she is, and so high over her foot, for
 * somebody who is a metre high and for each metre more. */
const ROUND = [0.25, 0.45, 0.7, 1, 1.35, 1.75, 2.2, 2.7], FAR = [0.7, 0.95, 1.25, 1.65, 2.2], UP = [0.28, 0.5, 0.85]
/** So many of the best of them it looks at, so many in a tick, once it knows what stands about there; what of a face may be behind something before it looks on for a better one; and what of a picture may be ground right before
 * the lens. */
const LOOKS = 44, LOOKS_A_TICK = 2, FREE = 0.06, GRASS = 0.34
/** Whoever gets off goes from here to there: right past an eye that stands beside that way. */
function goesPast(o: V3, from: V3, to: V3, tall: number): boolean {
  const d = sub(to, from), u = clamp(dot(sub(o, from), d) / (dot(d, d) || 1)), p = add(from, d, u)
  return Math.hypot(o[0] - p[0], o[1] - p[1] - tall / 2, o[2] - p[2]) < 2.2
}
/** What goes about by itself is open on one side only: from behind it one saw a carton and nobody in it (Lift.moves). `a`: from there to the eye, as an angle on the map. */
const shut = (a: number, faces: number | undefined): number => (faces === undefined || Math.cos(a + faces) > 0.45 ? 0 : 1.5)
/** Whoever waited there comes to meet the two: ticks after which it looks once more, and what may be before a face then; seconds in which it goes over to a better place. */
const AGAIN = [45, 100, 160], HIDDEN = 0.25, OVER = 0.7
/** Farther from there than this, in metres, she has gone on, and nobody looks for her. */
const LEFT = 5
/** Whoever is at home within so many metres of there belongs to it: the mother duck has crossed a road. */
const HERS = 12
interface Pair {
  who: string; tick: number; age: number
  /** What stands there, and what moves; and the world with nobody in it but those near by, and with nobody but whoever waited there: they do what they do for whoever looks, wherever that is (feasts.ts). */
  about: Chunk[]; moving: Chunk[]; near: World; hers: World
  /** Where he will stand, and the places it may stand in, the best first; null: they are not worked out yet. */
  he: V3; ways: { o: V3; dear: number }[] | null
  next: number; cost: number; best: V3 | null; again: number; stirred: boolean; /** So much of a face was hidden there from the beginning. */ hid: number; /** As far as the lens is open now. */ wide: number
  /** Where the eye is, where it came from, and since when; and how high he is with whoever still sits on him, a little later than that is so. */
  o: V3 | null; from: V3 | null; went: number; high: number
  /** Over which shoulder of his it looks at whoever is next, and how near behind him. */
  onward?: { side: number; k: number }
}
const pairs = new WeakMap<State, Pair>()
const room_ = new Sink()

/** Whether there is a hill in between: all else that is drawn it asks for itself. Not what is solid: her chair is that as soon as she sits in it, and the eye had gone round to the back of her sign because of it (2026-12-31). */
const under = (w: World, a: V3, b: V3): boolean => [0.15, 0.3, 0.45, 0.6, 0.75, 0.9].some((u) => { const p = mix3(a, b, u); return heightAt(w.land, p[0], p[2]) > p[1] })
/** How much of its lower half is ground that lies near: a picture of a lawn. */
function lawn(w: World, eye: Eye, shape: number): number {
  const f = unit(sub(eye.aim, eye.at)), r = unit(cross(f, [0, 1, 0])), u = cross(r, f), t = Math.tan(eye.wide / 2)
  let n = 0
  for (const x of [-0.8, 0, 0.8]) for (const y of [-0.85, -0.55, -0.25, 0.05]) {
    const d = unit(add(add(f, r, x * t * shape), u, y * t)), hit = w.solid.ray(eye.at, add(eye.at, d, 26))
    if (hit && hit.n[1] > 0.7) n++
  }
  return n / 24
}

/** Null when nobody has got off just now, or the two are too far apart, or there is no place from which one sees them. */
export function thereEye(w: World, s: State, own: Eye): Eye | null {
  const there = s.fall ? null : justThere(w, s, HALT)
  if (!there) return null
  const { at, yaw } = s.ride, shape = own.shape ?? 16 / 9, its = there.at, stop = there.mark ? markOf(there.mark) : at
  if (Math.hypot(its[0] - at[0], its[1] - at[1], its[2] - at[2]) > PAIR) return null
  const she: One = { at: its, high: there.tall, half: Math.max(0.55, there.wide), face: [there.tall * 0.4, there.tall] }
  const tall = HIM.high + towerHigh(s) + (there.mark ? (s.load?.tall ?? 0) * 0.5 : 0)
  let me = pairs.get(s)
  const age = there.mark ? -1 : s.tick - there.since
  if (me?.who !== there.id || s.tick - me.tick > 90 || s.tick < me.tick) {
    // All that stands there in one tick, and all that moves in the next: together they take as long as a picture. What is said there hangs before the lens, wherever that is, and is in nobody's way.
    const within = (from: number, to: number): World => ({ ...w, loose: from ? w.loose : [], actors: w.actors.filter((a) => { if (a.id === WELCOME) return false; const l = Math.hypot(a.at[0] - its[0], a.at[2] - its[2]); return l >= from && l < to }) })
    pairs.set(s, { who: there.id, tick: s.tick, age, about: stands(w, between(stop, its), Math.hypot(its[0] - stop[0], its[2] - stop[2]) * 0.6 + 9, new Map()), moving: [], near: within(HERS, PAIR), hers: within(0, HERS), he: stop, ways: null, next: 0, cost: Infinity, best: null, again: 0, stirred: false, hid: 0, wide: 0, o: null, from: null, went: 0, high: tall })
    return null
  }
  const gone = Math.max(1, s.tick - me.tick)
  me.tick = s.tick
  me.age = age
  // At leisure: as she hopped down the lens had closed by twenty-seven degrees in half a second.
  me.high += (tall - me.high) * (1 - Math.exp(-gone / 34))
  // He rolls on a little before he stands, if nobody has him pull up.
  const on = there.mark ? 0 : (s.ride.v * Math.abs(s.ride.v)) / 9.2, he: One = { ...HIM, at: there.mark ? stop : [at[0] + Math.cos(yaw) * on, at[1], at[2] - Math.sin(yaw) * on], high: HIM.high + towerHigh(s) }
  const his = there.mark ? wayOf(there.mark.way) : yaw, stirs = (from: Eye): void => void (me!.moving = moves(me!.near, null, s, from, room_, new Set()).map((c) => ({ ...c, data: c.data.slice(c.from, c.to), from: 0, to: c.to - c.from })))
  /** What one does not see of the two faces from there, 0 to 1; and what else is wrong with it: something large right before the lens, a hill in between, half of the picture grass. */
  const looks = (o: V3): { hid: number; more: number } => {
    const { eye } = photo(own, o, he, she, shape), all = [...me!.about, ...me!.moving, ...moves(me!.hers, null, s, eye, room_, new Set())]
    const face = ({ at: p, face: [low, top] }: One, half: number): ReturnType<typeof seen> => seen(eye, all, { foot: [p[0], p[1] + low, p[2]], top: [p[0], p[1] + top, p[2]], half, under: 0 }, shape)
    const [a, b] = [face(he, 0.7), face(she, Math.max(0.3, she.half * 0.5))]
    return { hid: Math.max(a.hid, b.hid), more: Math.max(0, b.near - 0.12) * 3 + (under(w, [he.at[0], he.at[1] + 2.3, he.at[2]], o) || under(w, [its[0], its[1] + there.tall * 0.7, its[2]], o) ? 1 : 0) + Math.max(0, lawn(w, eye, shape) - GRASS) * 1.2 }
  }
  // The jelly is off long before that: he stays in the picture alone, and looks after it.
  const hers = meOf(s, there.id)!.at, left = !there.mark && Math.hypot(hers[0] - its[0], hers[1] - its[1], hers[2] - its[2]) > LEFT
  if (me.o && !left && me.again < AGAIN.length && age > AGAIN[me.again]!) {
    me.again++
    // As it looks from there: what hangs before one's own eye had lain right across this one.
    stirs(photo(own, me.o, he, she, shape).eye)
    if (looks(me.o).hid > HIDDEN + me.hid) Object.assign(me, { ways: null, stirred: true, next: 0, cost: Infinity, best: null })
  }
  if (!me.ways) {
    // A tick for each of the two: together they take as long as a picture.
    if (!me.stirred) return stirs(own), me.stirred = true, me.o && kept()
    me.stirred = false
    const away = Math.atan2(its[2] - he.at[2], its[0] - he.at[0]), here = Math.atan2(own.at[2] - its[2], own.at[0] - its[0])
    me.ways = ROUND.flatMap((k) => [k, -k]).flatMap((k) => FAR.flatMap((far) => UP.map((up) => {
      const a = away + k, large = 1 + she.high, l = far * large + she.half, x = its[0] + Math.cos(a) * l, z = its[2] + Math.sin(a) * l
      // The frog sits in his pond up to his chin: so high over the water then, for from its bed one saw the skin of it from below, and a second frog in the sky (2027-01-01).
      const o: V3 = [x, Math.max(its[1], waterAt(w, x, z, its[1] + large) ?? -Infinity) + up * large * (there.lies ? 1.9 : 1), z]
      const it = photo(own, o, he, she, shape)
      return { o, dear: dear(it, he, she, shape, his, there.looks) + (w.map.level ? tips(it.eye) : 0) + shut(a, there.faces) + up * 0.15 + Math.abs(wrap(a - here)) * (w.map.level ? 0.9 : 0.07) }
    }))).sort((a, b) => a.dear - b.dear).slice(0, LOOKS)
    return me.o && kept()
  }
  const good = (): boolean => me!.best !== null && me!.cost <= (me!.ways![me!.next]?.dear ?? Infinity) + FREE
  if (me.next < me.ways.length && !good() && me.next >= 0) for (let n = LOOKS_A_TICK * Math.min(gone, 6); n > 0 && me.next < me.ways.length && !good(); n--) {
    const { o, dear: least } = me.ways[me.next++]!
    // Over the grass, and not in it.
    if ((w.solid.under(o[0], o[1] + 3, o[2])?.y ?? -99) > o[1] - 0.28 * (1 + she.high) || w.solid.touch(o, 0.55).length) continue
    const { hid, more } = looks(o), cost = least + (hid + more) * 1.4 + (goesPast(o, [he.at[0], he.at[1] + 3, he.at[2]], its, there.tall) ? 0.3 : 0)
    if (cost < me.cost) [me.cost, me.best, me.hid] = [cost, o, hid]
  }
  if (me.best && me.best !== me.o && (good() || me.next >= me.ways.length)) Object.assign(me, { from: me.o, o: me.best, went: s.tick, next: me.ways.length })
  return kept()

  function kept(): Eye | null {
    if (!me!.o || (there!.mark && there!.mark.long - there!.mark.gone > GOES)) return null
    const k = me!.from ? smooth((s.tick - me!.went) / 60 / OVER) : 1, walks = meOf(s, there!.id)?.at
    // Who has to go on foot is in it on the way as well.
    const far = !there!.mark && walks ? Math.hypot(walks[0] - its[0], walks[2] - its[2]) : 0, on: One = far > 1.2 && far < PAIR ? { ...she, at: mix3(its, walks!, 0.5), half: she.half + far / 2 } : she
    const { eye } = photo(own, k < 1 ? mix3(me!.from!, me!.o, k) : me!.o, { ...HIM, at, high: me!.high }, on, shape)
    // From another eye the game has just had it goes on from there (ride/lent.ts goes over only from his own).
    const was = me!.wide || (lentOf(s) === 'game' ? lastSeen(s)?.wide : 0)
    me!.wide = was ? clampIn(eye.wide, was - CLOSES * gone, was + OPENS * gone) : eye.wide
    return { ...eye, wide: me!.wide, also: its }
  }
}
/** Behind his shoulder: so wide a lens at least; and he has turned away from that one by more than so much, or is all but there, and has his own eye back. */
const OVER_HIM = { wide: 0.95, off: 0.75, near: 10 }
/**
 * And then whom he could take next: he from behind on the left, and on the right somebody who waves. Not softly but with a cut, for from before the two of them to there it is half round him: "after her nobody says why" (a stranger,
 * 2026-12-31), and with his own eye that one had stood behind his hat, or beside the picture for as long as it took to come round.
 */
export function onwardEye(w: World, s: State, own: Eye): Eye | null {
  const to = s.fall || s.held || s.rail ? null : nextOne(s), there = to && justThere(w, s, HALT + STAYS), age = there && !there.mark ? s.tick - there.since : 0
  if (!to || age < ONWARD) return null
  const { at, yaw } = s.ride, far = Math.hypot(to[0] - at[0], to[2] - at[2]), a = Math.atan2(at[2] - to[2], to[0] - at[0])
  if (age > HALT && (Math.abs(wrap(yaw - a)) > OVER_HIM.off || far < OVER_HIM.near)) return null
  const shape = own.shape ?? 16 / 9, he: One = { ...HIM, at, high: HIM.high + towerHigh(s) }, him: One = { at: to, high: 3, half: 1.6, face: [0, 1] }, me = pairs.get(s)
  const over = (side: number, k: number): Eye | null => {
    const [x, y, z] = shoulder(at, to, k, side), o: V3 = [x, Math.max(y, heightAt(w.land, x, z) + 1.4), z]
    if (past(sightOf(w, s), [at[0], at[1] + 2.4, at[2]], o) < 1 || w.solid.touch(o, 0.5).length) return null
    const { eye } = photo(own, o, he, him, shape)
    return { ...eye, wide: Math.max(eye.wide, OVER_HIM.wide), also: to }
  }
  /** How much of the two of them somebody covers who still stands there: a duck as large as a car had sat right before the lens. */
  const covered = (eye: Eye): number => {
    const all = me ? [...me.about, ...me.moving, ...moves(me.hers, null, s, eye, room_, new Set())] : []
    const see = (p: V3, low: number, top: number): ReturnType<typeof seen> => seen(eye, all, { foot: [p[0], p[1] + low, p[2]], top: [p[0], p[1] + top, p[2]], half: 0.7, under: 0 }, shape)
    const his = see(at, 0.6, 3.7)
    // Whoever is next, and what he thinks of over his head, count for more: they are what it is about.
    return his.hid + Math.max(0, his.near - 0.12) + see(to, 0.1, 1.2).hid * 1.5 + see(to, 1.4, 4.2).hid * 1.5
  }
  // Once, as it cuts there: as far behind him as there is room, and over that shoulder over which one sees both.
  const kept = me?.onward && over(me.onward.side, me.onward.k)
  if (kept) return kept
  let best: { eye: Eye; dear: number } | null = null
  for (const side of [1, -1]) for (const k of [1, 0.8, 0.62]) {
    const eye = over(side, k)
    if (!eye) continue
    const dear = covered(eye) + (side < 0 ? 0.12 : 0) + (1 - k) * 0.3
    if (!best || dear < best.dear) { best = { eye, dear }; if (me) me.onward = { side, k } }
    break
  }
  return best?.eye ?? null
}
/** The way he will look when he stands. */
const wayOf = (way: readonly V3[]): number => { const [a, b] = [way.at(-2)!, way.at(-1)!]; return Math.atan2(a[2] - b[2], b[0] - a[0]) }
