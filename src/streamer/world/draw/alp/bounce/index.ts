// The light that comes back from everything, on the alp. The crew works it out (rust/): one of them lays what stands still into small blocks, all of them learn that, and then each has some bricks of points to ask what they see.
// Here is who tells them what to do next, near him first, and lays on the card what they have found. Where nothing is left to do they sleep.
import type { Crown } from '../../../alp/flora/leaves'
import { airAt } from '../../../alp/hours'
import { DARK, letsIn } from '../../../alp/places/yard/dark'
import { crew as hire, type Crew } from '../../../rust/crew'
import type { Look, State, V3, World } from '../../../types'
import type { GL, Pass } from '../../gpu'
import { shines, weather, type Sky } from '../../light'
import { keepsRough, roughOf } from '../../shapes'
import { spare } from '../../spare'
import { card, cubes, ROOMS, type Brick, type Cube } from './card'
import { eyes, feed, gaps, wishes } from './feed'
import { brightness, partOf, ROOM } from './glsl'

/** Milliseconds of a picture in which we lay on the card what has come; and as many as we like where nobody plays. What is to be said is said while the browser idles. */
const OURS = 0.22, WAITS = 400
/** Metres round him in which all of it is laid first and has light first; and in which all has to be there before one sees any. */
const NEAR = 44, SEEN = 20
/** Lots that wait at each hand, so that none of them ever waits for the page. */
const QUEUE = 3
/** How many rays right round him before one sees any, and how many at first elsewhere, as a part of all; and seconds in which it goes over from what was guessed. */
const AT_ONCE = 0.15, SOON = 0.3, OVER = 1.2
/** By so much two lights have to differ (`unlike`), or the old one will do; and so much older it may be where he is farther away than that: or nobody of the crew would ever sleep as the days go by. */
const OTHER = 0.05, OLDER = 0.25, AWAY = 70
/** How strong it is. What is there is lifted the more the less it is, as eyes get used to the dark: by that power of what part it is of the light in the open; so many stops more at the most where he is in the dark himself (`lens`);
 * and the least there is anywhere, as such a part. 0, 0, 0 is nature: there the cellar is black but for its strip of sun, and the balcony under the eaves but for what comes through its hearts. Half as much as now, and somebody who had
 * seen none of it took the old even light in seven pairs of twelve, for black is not deep (2027-01-01). */
const STRONG: V3 = [0.64, 1.5, 0.06]
/** The lens opens where there is less than such a part of the light in the open round him, and is as open as it gets at the second; and so many seconds it takes to open, and to close (the lead, 2027-01-01: "let the lens open slowly (half a second in, a second out)"). */
const DIM = 0.33, DARKEST = 0.06, OPENS = 0.5, CLOSES = 1

/** Twelve numbers that say what shines (rust/src/light.rs), divided by how bright all of it is (glsl.ts). */
type Light = Float32Array
/** The sea of clouds as one sees it from above, between its hollows and its crests, and half as bright as it is: all of it stood as a pale spot on the wall of the chapel, and nobody knew from where. `part`: so much of all that gets in. */
function lightOf(sky: Sky, hour: number, sun: V3 = sky.sun, part = 1): Light {
  const { glow, shade } = shines(sky), { hollow, crest } = airAt(hour), l = Math.hypot(...sun) || 1, below = hollow.map((v, i) => v * 0.35 + crest[i as 0] * 0.1), k = part / brightness(glow, shade)
  return Float32Array.of(...sun.map((v) => v / l), ...[...glow, ...shade, ...below].map((v) => v * k))
}
/** How far the sun has gone, and how much of all that shines is another colour, as a part of it. */
function unlike(a: Light, b: Light): number {
  if (a === b) return 0
  let [sun, light, all] = [0, 0, 1e-6]
  for (let i = 0; i < 12; i++) if (i < 3) sun += (a[i]! - b[i]!) ** 2
  else {
    light += Math.abs(a[i]! - b[i]!)
    all += Math.max(a[i]!, b[i]!)
  }
  return Math.sqrt(sun) + light / all
}

/** `inside`: it lies in the cellar, which has a light of its own. `hand`: who works on it: each has a sector round him, for what one has found out about a wall the others do not know. `light` and `fine` are what it has on the card. */
interface Lot extends Cube { inside: boolean; hand: number; light: Light | null; fine: number; busy: boolean }

/** For whoever compares or measures (`world.bounce` on the page). */
export const BOUNCE: {
  /** All is guessed as before (`&bounce=0`). */
  off: boolean
  strong: V3
  /** How far it is. */
  is(): { good: number }
  /** On with it without a picture; `plays`: in as small steps as in play. */
  on(plays?: boolean): void
  /** All of it from the beginning: only with `&bounce=again`, for then what has been handed over is kept. */
  again: (() => void) | null
} = { off: false, strong: STRONG, is: () => ({ good: 0 }), on() {}, again: null }
const asked = new URLSearchParams(globalThis.location?.search ?? '').get('bounce')
if (asked === '0') BOUNCE.off = true
// On the alp's own page there is no lever: with any `&bounce=` in its address `bounce.is()` in its console says how far it is.
if (asked !== null) Object.assign(globalThis, { bounce: BOUNCE })

export function bounce(gl: GL) {
  const on = card(gl)
  let world: World | null = null, crew: Crew | null = null, grown: () => Crown | null = () => null, at: V3 = [0, 0, 0]
  /** Counts the beginnings: an answer to an earlier one is of no use to anybody. */
  let turn = 0
  /** What is to be said, in pieces; what has come back; for each hand the lots that wait for it, the next one last, and where he was when that was settled. */
  let works: Generator<unknown>[] = [], arrived: { lot: Lot; light: Light; fine: number; bytes: Uint8Array }[] = [], next: Lot[][] = [], settled: { at: V3; day: Light | null; inside: Light | null } | null = null
  /** `learnt`: the crew knows the world, or what of it is round him; `whole`: all of it. */
  let lots: Lot[] = [], learnt = false, whole = false, flying: number[] = [], much = 0, last = 0, left = 0
  /** The light of the hour and that of the cellar, and for what hour and door they were asked last. */
  let day: Light | null = null, inside: Light | null = null, shone = { hour: NaN, door: NaN }
  /** What shines out of doors and in the cellar; how much there is round him, as a part of the light in the open; and how many stops the lens is open for it. */
  let shining = [OFF, OFF] as const, round = 1, open = 0
  const took = { from: 0, hired: 0, fed: 0, learnt: 0, near: 0, all: 0, good: 0, longest: 0, slowest: '', idle: 0, sum: 0, pictures: 0 }

  /** Nobody works on it any more. */
  const rest = (): void => {
    turn++
    crew?.leave()
    world = crew = settled = null
    works = []
    arrived = []
    next = []
    flying = []
    whole = learnt = false
    for (const l of lots) l.busy = false
  }
  const stop = (): void => {
    rest()
    lots = []
    much = left = 0
    on.empty()
  }
  const start = (w: World): void => {
    world = w
    Object.assign(took, { from: performance.now(), hired: 0, fed: 0, learnt: 0, near: 0, all: 0, good: 0, longest: 0, slowest: '', idle: 0, sum: 0, pictures: 0 })
    const mine = turn, still = (): boolean => mine === turn
    void hire().then((c) => {
      if (!still()) return c?.leave()
      took.hired = performance.now() - took.from
      crew = c
      flying = Array.from({ length: c?.hands ?? 0 }, () => 0)
      if (c) works.push(tells(w, c, still))
    })
  }
  /** All that has to be handed over, a piece at a time. The first of them lays it; what is near him he settles first, so that the others can begin. */
  function* tells(w: World, c: Crew, still: () => boolean): Generator<unknown> {
    // (Of a world that comes in two parts, as on the alp's own page, the props are asked for twice; and so they are by whoever measures, who begins again.)
    const twice = !!BOUNCE.again || w.map.places.some((p) => p.later), him = at, { land } = w, everybody = Array.from({ length: c.hands }, (_, i) => i), others = c.hands > 1 ? everybody.slice(1) : everybody
    const said = (e: Error): void => { if (still()) console.error(`the light that comes back: ${e.message}`) }
    const lay = (part: readonly [number, number, number, number]): void => void c.ask('land', { y: land.y, tint: land.tint, side: land.side, cell: land.cell, half: land.half, part }, [], [0]).catch(said)
    const seen = yield* eyes(w), wants = wishes()
    let planned: Generator<unknown> | null = null
    const settle = (last: boolean, from: Float32Array, who: readonly number[]): void => void c.ask('settle', { last, eyes: from }, [], [0])
      .then((all) => c.tell('learn', { room: ROOM, all, wishes: wants, eyes: seen }, who)).then(([plan]) => {
        if (!plan || !still()) return
        // An older one that nobody has looked at yet is of no use any more: looked at after this one it had left all of the alp but what is round him without light, for good, where the page was slow.
        works = [plans(plan.bricks, plan.whose, who, last), ...works.filter((w) => w !== planned)]
        planned = works[0]!
      }).catch(said)
    c.ask('begin', { room: ROOM, gaps: gaps(), eyes: seen }, [], [0]).catch(said)
    yield
    lay([him[0] - NEAR, him[2] - NEAR, him[0] + NEAR, him[2] + NEAR])
    yield
    const todo = yield* feed(w, him, roughOf, grown())
    // Where there is light round him already it is all of it at once.
    let near = !lots.length
    for (const { far, piece } of todo) {
      if (near && far > NEAR) {
        near = false
        took.fed = performance.now() - took.from
        settle(false, seen.filter((_, i) => { const k = i - (i % 3); return Math.hypot(seen[k]! - him[0], seen[k + 2]! - him[2]) < NEAR / 2 }), others)
        yield
        lay([-1e4, -1e4, 1e4, 1e4])
        yield
      }
      const p = piece()
      if (p) c.ask('lay', p, twice ? [] : [p.triangles, p.frames].flatMap((d) => (d ? [d.buffer as ArrayBuffer] : [])), [0]).catch(said)
      yield
    }
    if (!twice) keepsRough(null)
    settle(true, seen, everybody)
  }

  /** Somebody has found out where points are wanted: they are put together into lots. What has light keeps it. `last`: it is the whole alp, and not only what is round him. */
  function* plans(bricks: Uint32Array, whose: Uint16Array, who: readonly number[], last: boolean): Generator<unknown> {
    const had = new Map<Brick, Lot>(), all: Lot[] = []
    for (const l of lots) for (const b of l.bricks) had.set(b, l)
    yield
    for (const cube of yield* cubes(bricks)) {
      const lot: Lot = { ...cube, inside: inCellar(cube.mid), hand: 0, light: null, fine: 0, busy: false }, old = had.get(cube.bricks[0]!)
      // What had light before the rest of the world was there has nearly the right one.
      if (old?.light && cube.bricks.every((b) => had.get(b)?.light)) Object.assign(lot, { light: old.light, fine: SOON })
      if (last || far(lot) < NEAR - 8) all.push(lot)
      if (all.length % 100 === 99) yield
    }
    yield
    const round = all.map((l) => [Math.atan2(l.mid[2] - at[2], l.mid[0] - at[0]), l] as const).sort(([a], [b]) => a - b)
    yield
    for (const [i, [, l]] of round.entries()) l.hand = who[Math.floor((i * who.length) / round.length)]!
    yield
    const wanted = new Set(bricks)
    yield
    lots = all
    counts = (b, i) => bricks[whose[i]!] === b
    on.only(wanted)
    yield
    for (const [i, l] of all.entries()) {
      if (l.light) for (const b of l.bricks) on.shows(b, (k) => counts(b, k))
      if (i % 50 === 49) yield
    }
    settled = null
    learnt = true
    whole = last
    took.learnt ||= performance.now() - took.from
  }
  let counts: (b: Brick, square: number) => boolean = () => false
  const far = ({ mid, half }: Lot): number => Math.hypot(Math.max(0, Math.abs(mid[0] - at[0]) - half), Math.max(0, Math.abs(mid[1] - at[1]) - half), Math.max(0, Math.abs(mid[2] - at[2]) - half))
  const lit = (l: Lot): Light => (l.inside ? inside! : day!)
  const wants = (l: Lot): boolean => !l.light || l.fine < 1 || (l.light !== lit(l) && unlike(l.light, lit(l)) > (far(l) > AWAY ? OLDER : 0))

  /** Who comes next: first what has no light yet, then what has an old one, the sooner the older it is, and last what has had only few rays; of each the nearest to him. */
  function* ranks(): Generator<unknown> {
    // All that has the light he is in before all that has the other one: with another light a hand forgets what it knows of every wall.
    const all: [cost: number, lot: Lot][] = [], here = inCellar(at)
    settled = { at, day, inside }
    for (const [i, l] of lots.entries()) {
      if (wants(l) && !l.busy) all.push([far(l) + (l.inside === here ? 0 : 3000) + (!l.light ? 0 : l.light === lit(l) ? 500 : Math.max(0, 120 - unlike(l.light, lit(l)) * 400)), l])
      if (i % 600 === 599) yield
    }
    yield
    all.sort((a, b) => b[0] - a[0])
    yield
    const each = flying.map((): Lot[] => [])
    for (const [, l] of all) each[l.hand]!.push(l)
    next = each
  }
  /** One step of what comes first, as long as there is anything. */
  function* goes(): Generator<void> {
    for (let now = performance.now(); works.length; now = performance.now()) {
      const work = works[0]!
      if (work.next().done) works.splice(works.indexOf(work), 1)
      took.idle += lasted('said', now) - now
      yield
    }
  }
  const idle = spare(() => (works.length ? goes() : null))
  /** What took longest of all. */
  const lasted = (what: string, from: number): number => {
    const now = performance.now()
    if (now - from > took.longest) Object.assign(took, { longest: now - from, slowest: what })
    return now
  }
  function asks(many: number): void {
    for (const hand of flying.keys()) while (crew && next.length && flying[hand]! < many) {
      // Whoever has done with his own helps where there is most to do; but not before he has learnt the world (`whole`).
      let from = next[hand]!
      if (!from.length && whole) from = next.reduce((a, b) => (b.length > a.length ? b : a))
      const lot = from.pop()
      if (!lot) break
      if (lot.busy || !wants(lot)) continue
      const light = lit(lot), fine = lot.light ? 1 : took.near ? SOON : AT_ONCE, mine = turn
      lot.busy = true
      flying[hand]!++
      crew.ask('shine', { light, which: Uint32Array.from(lot.bricks), fine }, [], [hand]).then((bytes) => {
        if (mine === turn) arrived.push({ lot, light, fine, bytes })
      }, () => {
        // It is asked again when he has gone a little farther.
        lot.busy = false
      }).finally(() => { if (mine === turn) flying[hand]!-- })
    }
  }
  /** It opens as he comes into the dark. What counts is the light about him, so far as a wheel rolls in a second, and not what he looks at. */
  function lens(seconds: number): void {
    const some = AROUND.flatMap(([x, z]) => { const p: V3 = [at[0] + x, at[1] + 2, at[2] + z], m = on.mean(p), { glow, shade } = shining[+inCellar(p) as 0]; return m ? [partOf(m, glow, shade)] : [] })
    if (some.length) round = some.reduce((a, b) => a + b, 0) / some.length
    const to = BOUNCE.strong[1] * Math.min(1, Math.max(0, Math.log(DIM / Math.max(round, 1e-4)) / Math.log(DIM / DARKEST)))
    // (In that time it has gone all but a twentieth of the way.)
    open += (to - open) * (1 - Math.exp((-3 * seconds) / (to > open ? OPENS : CLOSES)))
  }
  /** One lot goes onto the card. */
  function lays({ lot, light, fine, bytes }: (typeof arrived)[number]): void {
    lot.busy = false
    if (!lots.includes(lot)) return
    left += on.lays(lot.bricks, bytes)
    const old = lot.light
    Object.assign(lot, { light, fine })
    if (!old) for (const b of lot.bricks) on.shows(b, (k) => counts(b, k))
    // It is among those that still want something.
    if (wants(lot) && old !== light) next[lot.hand]?.unshift(lot)
  }

  // When the card has forgotten everything there will be another one of these: the crew goes home, and its memory with it.
  gl.canvas.addEventListener('webglcontextlost', stop)
  if (asked === 'again') BOUNCE.again = stop
  BOUNCE.is = () => ({
    much, whole, round, open, lots: lots.length, lit: lots.filter((l) => l.light).length, fine: lots.filter((l) => !wants(l)).length, bricks: lots.reduce((n, l) => n + l.bricks.length, 0), rooms: ROOMS, left, flying: flying.reduce((a, b) => a + b, 0), hands: crew?.hands ?? 0, MB: on.megabytes, ...took, mean: took.sum / Math.max(1, took.pictures),
  })
  return {
    /** How much of it is to be seen in this picture, and how strong it is. */
    much: (): readonly [much: number, strong: V3] => [BOUNCE.off ? 0 : much, [BOUNCE.strong[0], 2 ** open, BOUNCE.strong[2]]],
    /** After each picture of the alp, the first whole one on. */
    follow(w: World, s: State, look: Look, crown: () => Crown | null): void {
      if (w.map.id !== 'alp') { if (world) stop(); return }
      const from = performance.now(), plays = !look.waits && !look.fine
      BOUNCE.on = (small) => this.follow(w, s, { ...look, waits: !small, fine: false }, crown)
      // More of the same alp has come (land/build.ts `grown`): all of it is handed over once more, and what has light keeps it until it has a better one.
      if (world && world !== w) { if (world.land === w.land) rest(); else stop() }
      grown = crown
      at = s.fall?.him.at ?? s.ride.at
      if (!world) start(w)
      const hour = look.hour?.at ?? 0, door = letsIn((s.cast['yard.door'] as { a: number } | undefined)?.a ?? Math.PI)
      if (!day || !inside || Math.abs(hour - shone.hour) > 0.002 || Math.abs(door - shone.door) > 0.02) {
        shone = { hour, door }
        const sky = weather(w, OUTSIDE, look, s.night), now = lightOf(sky, hour)
        if (!day || unlike(day, now) > OTHER) day = now
        // In the cellar it is always morning, and as bright as its door stands open: one sees the room get light as he pushes it.
        const in_ = lightOf({ ...sky, glow: DARK.glow! }, hour, DARK.sun, door)
        if (!inside || unlike(inside, in_) > OTHER) inside = in_
        shining = [shines(sky), shines({ ...sky, glow: DARK.glow! })]
      }
      if (learnt && (!settled || settled.day !== day || settled.inside !== inside || Math.hypot(at[0] - settled.at[0], at[2] - settled.at[2]) > 8)) {
        if (settled?.day !== day || settled.inside !== inside) took.good = 0
        settled = { at, day, inside }
        works.unshift(ranks())
      }
      if (plays) { if (works.length) idle.later() } else idle.now(WAITS)
      for (let now = from; now < from + (plays ? OURS : WAITS);) {
        if (arrived.length) lays(arrived.shift()!)
        else if (!on.told()) break
        now = lasted('on the card', now)
      }
      asks(plays ? QUEUE : 100)
      if (lots.length && !arrived.length) {
        const since = from - took.from
        if (took.near || lots.every((l) => l.light || far(l) > SEEN)) {
          took.near ||= since
          much = plays ? Math.min(1, much + Math.max(0, from - last) / 1000 / OVER) : 1
        }
        if (whole && !took.good && !works.length) {
          if (lots.every((l) => l.light)) took.all ||= since
          if (!flying.some((n) => n) && !next.some((l) => l.length) && !lots.some(wants)) took.good = since
        }
      }
      lens(plays ? (from - last) / 1000 : Infinity)
      last = from
      const mine = performance.now() - from
      took.sum += mine
      took.pictures++
    },
    bind: (p: Pass): void => on.bind(p),
    dispose(): void {
      gl.canvas.removeEventListener('webglcontextlost', stop)
      stop()
      on.dispose()
    },
  }
}
/** Where it is asked how bright it is round him. */
const AROUND = [[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]] as const
const OFF: ReturnType<typeof shines> = { glow: [0, 0, 0], shade: [0, 0, 0] }
/** Far from every place with a light of its own. */
const OUTSIDE: V3 = [330, 90, 180]
const inCellar = ([x, y, z]: V3): boolean => x > -22 && x < 42 && y > 18 && y < 44 && z > -44 && z < 47
