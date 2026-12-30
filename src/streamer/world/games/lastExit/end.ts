// The end of the map. The car stops, everybody and everything hops out, they sit down before the TV, and it is a postcard. Then he,
// alone, at the boot, and the cheese that was for when they got there. The next game begins where this one goes black.
import { add, atIn, hex, mul, turned, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { clamp, ease, mix, wrap } from '../../../roll/math'
import { at, gold, lathe, orange, puff, red, tau } from '../../../roll/props/kit'
import { pair, standing, type Pose } from '../../../roll/pose'
import { dog, grandma, kid, mom } from '../../cast'
import { mouse } from '../../hero/mouse'
import { awake, type Who } from './folk'
import { good, setDown } from './goods'
import { say } from '../../ride'
import { frameOf } from '../../ride/cars'
import { doll } from '../../cast/doll'
import { MOM } from '../../cast/figures'
import { deckChair, tent } from '../../things'
import { STUFF, type Car, type Eye, type State } from '../../types'
import { goOf, setGo } from './drive'
import { sense } from './odd'
import { runt } from './home'
import type { Trip } from './state'
import { lasts } from './talk'
import { ROOF, wholeCheese } from './wagon'
import { at as wayAt, beside, GAP, LONG } from './way'

/** Here it stops; in seconds from then on: the doors, the last thing down, what they say, and when the last word has been read the postcard; then he at
 * the boot, until it is black. */
export const STOPS = LONG - 27
const SAYS = 3.3, CARD = SAYS + lasts('it') + 0.35, BOOT = CARD + 2.3
export const END = { doors: 0.15, cut: 0.95, out: 0.5, each: 0.14, sits: 3.3, says: SAYS, card: CARD, boot: BOOT, pulls: BOOT + 0.5, plop: BOOT + 1.6, rolls: BOOT + 2, paw: BOOT + 2.55, looks: BOOT + 3, you: BOOT + 3.9,
  opens: BOOT + 4.35, black: BOOT + 5, over: BOOT + 5.5 }

/** From the landing on nobody steers any more: it rolls out by itself. True once it stands. */
export function rollOut(r: Trip, s: State): boolean {
  const c = s.ride as Car, left = STOPS - r.way
  const want = Math.sqrt(Math.max(0, left) * 2 * 4.6)
  setGo(s, left < 0.15 ? 0 : Math.min(Math.max(goOf(s), 3.2), Math.max(1, want)))
  c.side *= 0.9
  const p = beside(r.way + 9, 0)
  c.yaw = wrap(c.yaw + clamp(wrap(Math.atan2(c.at[2] - p[2], p[0] - c.at[0]) + (sense(s) < 0 ? Math.PI : 0) - c.yaw), -0.03, 0.03) * clamp(goOf(s) / 6, 0.35, 1))
  // However it came here: after a while it stands.
  return left < 0.15 || s.tick - r.since > 60 * 8
}

/** Where each of them comes to stand or sit, in metres before a point 6 m before the car (a narrow window steps back as far) and to the
 * right; which way it looks. It is the postcard: the TV on
 * the left, lamp beside it, all of them in a row before it, and everything there is to be counted. */
const FORE = STOPS + 6
const PLACES: Record<string, readonly [fore: number, off: number, yaw: number]> = {
  tv: [15.6, -3.6, -0.4], lamp: [17.6, -5.6, 0], tent: [24.5, -6.2, -2.2], mattress: [20.4, 4.6, 0.2], suitcase: [12.4, 3.5, 1.9], snacks: [11.9, -0.3, 0.5], water: [12.4, 2, 0.3],
  toolbox: [11.7, 1, 1.4], tape: [12.6, -1.6, 0], dogcrate: [22.6, 1.4, -1.9], gascan: [19.5, 6.6, 0.4], gascan2: [20.6, 8.4, 2.4], piano: [22.4, 0.6, -tau / 4], clock: [21, -3.3, -tau / 4 - 0.2],
  armchair: [21.4, -2.4, -tau / 4 + 0.3], cake: [12, 0.2, 0],
}
const placeOf = (r: Trip, i: number): string => {
  const list = kept(r), id = list[i]!
  return list.indexOf(id) < i && `${id}2` in PLACES ? `${id}2` : id
}
/** How many of the things that were to come along have come along. */
export function arrived(r: Trip): number {
  const want = [...r.all]
  return kept(r).filter((id) => {
    const i = want.indexOf(id)
    if (i >= 0) want.splice(i, 1)
    return i >= 0
  }).length
}
/** Where that is; the cake stands before the bride. */
const spotOf = (r: Trip, i: number): readonly [number, number, number] => (kept(r)[i]!.startsWith('tier') ? [22.4, 5.1, 0] : (PLACES[placeOf(r, i)] ?? [12 + i, -6, 0]))
/** What is still there, from the top of the tower down to the bottom of the boot. */
export const kept = (r: Trip): string[] => [...r.tower.up.map((l) => l.id).reverse(), ...r.boot.packed.map((p) => p.id).reverse()]

// The road is straight here, and ends in the middle of the camp.
const stage = (fore: number, off: number, yaw: number, up = 0): Frame => {
  const { yaw: ahead } = wayAt(LONG)
  return turned(atIn(turned(beside(FORE, 0), ahead), [fore, up, off]), ahead + yaw)
}

/** The seats before the TV: Mom, the kid, Grandma, the dog, Dad; and how far each is turned to it. */
const ROW = { mom: [17.4, -1.5, 0.35], kid: [16.9, 0.2, 0.4], grandma: [17.5, 1.9, 0.45], dog: [17.6, 4.7, 0.5], dad: [16.8, 3.2, 0.45] } as const

export function stepEnd(r: Trip, s: State) {
  const t = (s.tick - r.stopped_) / 60, now = (x: number) => Math.round(x * 60) === s.tick - r.stopped_
  const here = s.ride.at
  if (now(END.doors)) say(s, 'doors', 2, here)
  kept(r).forEach((id, i) => { if (now(END.out + i * END.each + 0.55)) say(s, 'thud', 1, stage(...spotOf(r, i)).o, good(id).weight / 5, id) })
  if (now(END.says)) say(s, 'it', 1, here)
  if (now(END.card)) say(s, 'postcard', 5, here, arrived(r))
  if (now(END.pulls)) say(s, 'pulls', 1, here)
  if (now(END.plop)) say(s, 'plop', 4, here)
  if (now(END.paw)) say(s, 'paw', 1, here)
  if (now(END.opens)) say(s, 'mouth', 5, here)
  if (now(END.black)) say(s, 'black', 1, here)
  return t > END.over
}

/** The boot and the roof grow empty while everything hops down. */
export const stillIn = (r: Trip, t: number, i: number): boolean => t < END.out + i * END.each

/** Everything that has been set up. */
export function camp(s: Sink, r: Trip, st: State, roof: V3, t: number) {
  const list = kept(r), cake = r.all[0] === 'tier0'
  if (cake) wedding(s, st, t)
  let high = 0
  list.forEach((id, i) => {
    const u = clamp((t - END.out - i * END.each) / 0.55)
    if (u <= 0) return
    const tiered = id.startsWith('tier'), [fore, off, yaw] = spotOf(r, i)
    // The cake is put together again from below: the lowest tier comes first of all.
    if (tiered) high = r.tower.up.slice(0, r.tower.up.findIndex((l) => l.id === id)).reduce((sum, l) => sum + l.tall, 0)
    const g = stage(fore, off, yaw, tiered ? high : 0), hop = Math.sin(u * Math.PI) * 3.6 * Number(u < 1)
    const since = t - END.out - i * END.each - 0.55, squash = since > 0 && since < 0.3 ? 1 - 0.16 * Math.sin((since / 0.3) * Math.PI) : 1
    const o: V3 = [mix(roof[0], g.o[0], u), mix(roof[1], g.o[1], u * u) + hop, mix(roof[2], g.o[2], u)]
    if (id === 'tent') {
      const open = ease(clamp((t - END.out - i * END.each - 0.75) / 0.35))
      if (open > 0) {
        const f = at({ ...g, o }, [0, 0, 0], 0, 0.05, 0.1)
        return tent.pose(s, { ...f, y: mul(f.y, 0.2 + open * 0.8 + 0.12 * Math.sin(open * Math.PI)) })
      }
    }
    const f = at({ ...g, o }, [0, 0, 0], 0, (1 - u) * 3 * Math.sin(i * 3), (1 - u) * 2.4 * Math.cos(i))
    setDown(s, id, { ...f, y: mul(f.y, squash) }, t > END.sits - 0.4 ? 1 : 0)
    // The fire before the tent: a gas can makes it, and nobody asks.
    if (id === 'gascan' && list.indexOf('gascan') === i && u >= 1) fire(s, stage(19.8, -3.1, 0), st.tick)
  })
}
/** The wedding: four rows of chairs, the bride beside what is left of the cake, and at the back somebody in a bow tie. */
export function wedding(s: Sink, st: State, t: number) {
  const { tick } = st, up = ease((t - 0.6) / 0.8)
  for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) {
    const g = stage(17.6 + j * 2.6, -9.6 + i * 2.5 + (j % 2) * 0.5, Math.PI + Math.sin(i * 3 + j) * 0.12)
    deckChair.pose(s, { ...g, y: mul(g.y, 0.05 + 0.95 * up) })
  }
  const bride = stage(20, 7, Math.PI + 0.5), silk = hex(0xfffaf0)
  const { head } = doll(s, bride, { look: Math.sin(tick / 60) * 0.5, wave: 0.3, point: 0.42, live: awake(tick, 'bride') }, MOM, { plain: true, paints: [silk, undefined, hex(0xe9c46a)] })
  lathe(s, bride, [[0.02, 1.15], [0.5, 0.72], [0.8, 0.44]], silk, 14, STUFF.cloth, 'none')
  puff(s, at(head, [-0.5, -0.35, 0]), [0.24, 1, 0.62], silk, 9, STUFF.cloth)
  puff(s, at(head, [-0.1, 0.62, 0]), [0.4, 0.14, 0.5], silk, 8)
  // It was not invited, sits on four chairs, and is moved.
  const guest = stage(28, -3.4, Math.PI, 2.2)
  runt(s, guest, 0.053, { shut: Number(tick % 150 < 60), time: tick / 60 })
  const tie = at(guest, [2.25, 0.1, 0])
  for (const k of [-1, 1]) puff(s, at(tie, [0, 0, 0.5 * k], 0, 0.5 * k), [0.16, 0.36, 0.52], hex(0xef273a), 7, STUFF.cloud)
  puff(s, tie, [0.2, 0.2, 0.2], hex(0xb61c44), 7, STUFF.cloud)
}
function fire(s: Sink, f: Frame, tick: number) {
  for (let i = 0; i < 7; i++) {
    const u = ((tick / 60) * 1.3 + i / 7) % 1, w = 1 - u
    puff(s, at(f, [Math.sin(i * 2.4) * 0.3 * w, 0.15 + u * 1.5, Math.cos(i * 2.4) * 0.3 * w], i), [0.34 * w + 0.03, 0.46 * w + 0.03, 0.34 * w + 0.03], i % 3 ? orange : i % 2 ? gold : red, 7, 3)
  }
}

/** Where they come into the picture of the camp, at its edges, in the measure of `stage`. */
const WINGS = { mom: [10, -8.5], kid: [9, -8], grandma: [13.5, 9], dog: [14.5, 10], dad: [12.5, 9.5] } as const
/** Out of the car, number `i` of them, and running; the picture changes, and they come in from its edges: from the car they would run through whoever
 * looks on. Where he is and how far he has sat down; null: still in the car. */
function comes(c: Frame, who: keyof typeof ROW, i: number, t: number): { f: Frame; runs: boolean; sits: number } | null {
  const out = t - END.doors - 0.12 - i * 0.09, side = i % 2 ? 1 : -1
  if (t < END.cut) return out < 0 ? null : { f: { ...c, o: atIn(c, [(i < 1 || i > 3 ? 1.2 : -0.7) + out * 6, 0, 3 * side]) }, runs: true, sits: 0 }
  const after = t - END.cut - i * 0.12, u = ease(clamp(after / 1.6)), [fore, off, to] = ROW[who], [x, z] = WINGS[who]
  const g = stage(fore, off, Math.PI - to), from = stage(x, z, 0).o
  const o: V3 = [mix(from[0], g.o[0], u), mix(from[1], g.o[1], u), mix(from[2], g.o[2], u)], runs = u < 0.98
  return { f: runs ? turned(o, Math.atan2(from[2] - g.o[2], g.o[0] - from[0])) : { ...g, o }, runs, sits: ease(clamp((after - 1.5) / 0.35)) }
}
/** They hop out of the car and sit down in a row. Nobody says that the TV is not plugged in. */
export function row(s: Sink, r: Trip, st: State, t: number, talks: (who: string) => number) {
  const c = frameOf(st.ride as Car), { tick } = st
  const tv = kept(r).includes('tv')
  Object.entries({ mom, kid, grandma, dog } as const).forEach(([who, draw], i) => {
    const is = comes(c, who as keyof typeof ROW, i, t)
    if (!is) return
    // Mom looks at the kid, the kid at Mom, and then all at the TV.
    const look = t > END.says && t < END.says + 3 ? { mom: -0.7, kid: 0.6, grandma: 0.5, dog: 0.3 }[who]! * Math.max(0, Math.sin((t - END.says) * 1.4)) : Math.sin(tick / 60 + i) * 0.06
    // Nobody blinks on the postcard.
    draw(s, is.f, { run: is.runs ? 1 : 0, step: t * 2.9, sit: is.sits, look, talk: talks(who), wave: 0, point: 0, live: t > END.card - 0.1 ? undefined : awake(tick, who as Who), ...(who === 'kid' ? { spin: t * 0.6 } : null) } as never)
  })
  // Dad, a head shorter.
  const dad = t > END.boot ? null : comes(c, 'dad', 4, t)
  if (!dad) return
  const sits: Pose = { ...standing(), yaw: 0, hips: 0, turn: 0.1 * Math.sin(tick / 80), up: 0.42, coil: 0.15, feet: pair(0.55, 0.1, 0.24), toes: [0.9, 0.9], hands: pair(0.45, -0.1, 0.36), ears: tv ? 0.2 : -0.2, curl: 1, wag: 0.2 }
  const walks: Pose = { ...standing(), yaw: 0, hips: 0, feet: [[0.3 * Math.sin(t * 20), 0.12, -0.2], [-0.3 * Math.sin(t * 20), 0.12, 0.2]], ears: -0.4, curl: 0.6, wag: 0.8 }
  mouse(s, st, dad.runs ? { ...dad.f, o: add(dad.f.o, [0, 1, 0], Math.abs(Math.sin(t * 14)) * 0.18) } : dad.f, dad.runs ? walks : sits, 1)
}

/** He, alone, and the cheese: its radius, where it is, and what he does. */
export function alone(s: Sink, st: State, t: number) {
  const c = frameOf(st.ride as Car), { tick } = st
  if (t < END.boot - 0.05) return
  const pull = clamp((t - END.pulls) / (END.plop - END.pulls)), out = clamp((t - END.plop) / 0.28), rolled = ease(clamp((t - END.rolls) / 0.5))
  // In the boot it was small. Out here it is as big as he is.
  const strain = pull < 1 ? Math.sin(tick * 1.1) * 0.03 * pull : 0
  const size = mix(0.55, 1, ease(out)) * (1 + 0.14 * Math.sin(out * Math.PI))
  const at0 = atIn(c, [-3.35 - pull * 0.35 + strain, 2.2, -1.1]), at1 = atIn(c, [-6.35 - rolled * 0.55, 0, 0.3])
  const o: V3 = [mix(at0[0], at1[0], out), mix(at0[1], at1[1] + size, out * out) + Math.sin(out * Math.PI) * 1.2, mix(at0[2], at1[2], out)]
  const wheel = turned(o, Math.atan2(-c.x[2], c.x[0]) - (tau / 4) * (1 - out), 0, rolled * 0.55)
  wholeCheese(s, { o, x: mul(wheel.x, size), y: mul(wheel.y, size), z: mul(wheel.z, size) })
  // Feet on the bumper; on his bottom; up again, a paw on it; round, and at you.
  const yaw = Math.atan2(-c.x[2], c.x[0])
  const p: Pose = { ...standing(), yaw: 0, hips: 0, turn: 0, nod: 0.05 }
  let f = turned(atIn(c, [-5.05, 0.5, -1]), yaw)
  if (t < END.plop) Object.assign(p, { roll: 0.75 * pull + 0.1, up: 0.46, feet: pair(0.62, 0.35, 0.3), hands: pair(0.86, 0.5, 0.34), arms: 1.05, shut: pull * 0.9, mouth: 0.25 * pull, ears: -0.4, wag: 0.9, curl: 0.4 })
  else if (t < END.paw) {
    const up = ease(clamp((t - END.plop - 0.35) / 0.3))
    f = turned(atIn(c, [-8.75, 0, 0.3]), yaw)
    Object.assign(p, { up: 0.3 + 0.24 * up, feet: pair(0.5 - 0.4 * up, 0.12, 0.26), toes: [0.8 * (1 - up), 0.8 * (1 - up)], wide: 1, ears: 1, hands: pair(0.3, 0.2, 0.6) })
  } else {
    const look = t < END.looks ? 0 : t < END.you ? Math.sin(((t - END.looks) / (END.you - END.looks)) * tau) : 0
    const you = ease(clamp((t - END.you) / 0.18)), opens = ease(clamp((t - END.opens) / 0.4))
    f = turned(atIn(c, [-8.4 + opens * 0.2, 0, 0.32]), yaw)
    Object.assign(p, { turn: look * 1.25 + you * -1.35, nod: 0.05 + 0.1 * you, hands: [[0.5, 0.05, -0.45], [0.82, 0.42, 0.1]], wide: you * (1 - opens) * 0.6, mouth: opens, shut: opens * 0.55, ears: look ? 0.7 : 0.3, cheeks: opens })
    if (opens > 0) Object.assign(p, { turn: mix(-1.35, -0.3, opens), roll: 0.16 * opens, nod: 0.34 * opens, up: 0.54 + 0.12 * opens })
  }
  mouse(s, st, f, p, -1)
}

/** From where one sees it. */
export function endEye(st: State, t: number): Eye | null {
  const c = frameOf(st.ride as Car)
  if (t < END.cut) return null
  if (t < END.boot) {
    // It drifts to where the postcard is taken from, and stays there.
    const u = clamp((t - END.cut) / (END.card - END.cut - 0.5)), k = u * (2 - u)
    return { at: stage(mix(6.4, 5.8, k), mix(-3, 0.7, k), 0, mix(2.6, 3, k)).o, aim: stage(17, mix(-0.2, 1.7, k), 0, 2.1).o, up: [0, 1, 0], wide: 0.84 }
  }
  const near = ease(clamp((t - END.looks) / 1.3))
  return { at: atIn(c, [-11.4 + near * 2.4, 2.5 - near * 0.8, 7.4 - near * 1.4]), aim: atIn(c, [-5.5 - near * 1.3, 1.75 - near * 0.55, -0.4 + near * 0.7]), up: [0, 1, 0], wide: 0.74 - near * 0.16 }
}
/** The state as the postcard shows it: it is a photograph, and nothing in it moves. */
export const posed = (r: Trip, st: State): State => {
  const from = r.stopped_ + END.card * 60
  return !r.chase && r.stopped_ && st.tick > from && st.tick < r.stopped_ + END.boot * 60 ? { ...st, tick: from } : st
}
export const ends = (way: number): boolean => way > GAP.to + 34
export { add, ROOF }
