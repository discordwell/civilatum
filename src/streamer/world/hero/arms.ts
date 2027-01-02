import { add, atIn, cross, dot, len, mix3, mul, sub, unit, WORLD } from '../../deadwatch/ending/mesh'
import { clamp, ease, mix, wrap } from '../../roll/math'
import { bodyOf } from '../../roll/mouse'
import { toward, type Pose } from '../../roll/pose'
import type { Frame, Sink, State, V3 } from '../types'
import { headOn, relative } from './frame'
import { forgets, slowly } from './springs'

// His arms on top of the cheese: how they are held out, how they come after him, and that they never lie before his face.

/** Where an arm comes out of his chest (rig.ts). */
export const shoulder = (d: number): V3 => [0.075, 0.098, 0.31 * d]
/** How high each is held, in radians over the level; how long; how far behind his sides; and how far over to the right all of him is, for the arms are meant over the road. */
export interface Arms { left: number; right: number; far?: number; back?: number; tilt?: number }

/** Is this arm between his face and whoever looks at him? 1: it points that way, on the side he has turned his face to. */
function before(p: Pose, eye: number, d: number): number {
  const arm = p.yaw - (d * Math.PI) / 2, face = Math.sign(Math.sin(p.yaw + p.turn - eye)) || 1
  return clamp(Math.cos(arm - eye) * 3 + 0.3) * clamp(Math.sin(arm - eye) * face * 3 + 0.4)
}

/**
 * Both arms held out: how high each is, in radians over the level, seen from the road; he may have turned round. The one on the side he has turned his face to stays under his chin,
 * long, level and a little forward: up it would lie before his face, or grow out of his ear. The other one goes up for both.
 */
export function holds(p: Pose, u: number, eye: number, { left, right, far = 1.05, back = 0.22, tilt = 0 }: Arms) {
  if (u <= 0) return
  const turned = Math.cos(p.yaw), hand = (d: -1 | 1): V3 => {
    const wants = (left + right) / 2 + (d * turned * (right - left)) / 2, hides = before(p, eye, d)
    // The lower one with a bent elbow.
    const low = clamp((left + right) / 2 - wants), long = far * (1 + 0.12 * hides) * (1 - 0.24 * low * (1 - hides)), k = mix(back, -0.3, hides)
    const e = clamp(mix(wants, Math.min(wants, 0.2 * wants - 0.2), hides) + d * turned * tilt, -1.1, 1.35)
    return add(shoulder(d), [-Math.sin(k) * Math.cos(e) * long, Math.sin(e) * long, d * Math.cos(k) * Math.cos(e) * long])
  }
  toward(p, u, { hands: [hand(-1), hand(1)] })
}

/** On the alp: how far out past the middle of him a hand is, seen from whoever looks (his belly is 0.45 wide to each side), and how high up it at the least, where its arm comes out from before him; the far one so much farther, or one would see its hand without an arm; how long his arm is then, for his elbow stays bent; how quickly it goes there in a
 * tick; how far past the line of sight the eye has to be before the two change sides; and how much of its swing a hand that is led there keeps, or he is a scarecrow. */
const SHOWS = { out: 0.8, far: 0.1, high: 0.2, long: 0.87, goes: 0.07, past: 0.34, swings: 0.35 } as const
/** Between his belly and his feet there is no hand (`hero/paws.check.ts`): so near the middle of him, in the picture, it is over his chest, and so far out it may hang. */
const APART = { chest: 0.5, free: 0.74, over: 0.2, under: -0.75 } as const
const lowest = (off: number): number => mix(APART.over, APART.under, clamp((Math.abs(off) - APART.chest) / (APART.free - APART.chest)))
/** Who looks at him, seen from his chest: which way that is, and what is to the right and what is up in the picture, however he leans. */
function sight(p: Pose, foot: Frame, at: V3): { to: V3; right: V3; up: V3 } {
  const body = bodyOf(foot, p), to = unit(relative(body, at)), right = unit(cross(relative(body, add(body.o, WORLD.y)), to))
  return { to, right, up: cross(to, right) }
}
/** An arm no longer than that: what is too much is given back towards whoever looks or away from him, where nobody sees it, and only then sideways. */
function bent(from: V3, hand: V3, to: V3, long: number, much: number): V3 {
  const reach = sub(hand, from)
  if (len(reach) <= long) return hand
  const deep = dot(reach, to), rest = sub(reach, mul(to, deep)), has = Math.sqrt(Math.max(0, long ** 2 - dot(rest, rest)))
  return add(from, mix3(reach, add(mul(rest, Math.min(1, long / (len(rest) || 1))), to, clamp(deep, -has, has)), much))
}
/** Has whoever looks been somewhere else a moment ago, more than a fifth of a right angle and a little for each tick in between? A film has cut: then his arms are where they are seen from here, and do not come over from where they were for another lens. */
const CUT = { jumps: 0.32, goes: 0.05 } as const
const from = new WeakMap<Sink, { tick: number; way: number }>()
function cuts(out: Sink, s: State, foot: Frame, at: V3): void {
  const [x, , z] = relative(foot, at), way = Math.atan2(z, x), was = from.get(out)
  from.set(out, { tick: s.tick, way })
  if (!was || Math.abs(wrap(way - was.way)) < CUT.jumps + CUT.goes * clamp(s.tick - was.tick, 0, 10)) return
  forgets(out, 'arm ')
  for (const m of [goesBy, held, swings]) m.delete(out)
}
const goesBy = new WeakMap<Sink, 1 | -1>()
/** From beside him his near arm was lost in the fur of his belly, and what was left of it was a paw that hung between his belly and his feet, pink and by itself (two art directors, 2027-01-02). So each hand comes out past him on a side of its own, whoever looks from wherever: the near one behind him and the far
 * one before him or the other way about, its elbow bent, and its arm leaves him above half his height. What he holds out farther or higher than that stays there; and on its way from one side to the other a hand goes over his chest. */
export function shows(out: Sink, s: State, p: Pose, foot: Frame, at: V3): void {
  cuts(out, s, foot, at)
  // From before and from behind the right arm is on its own side anyhow: `beside` is how far he has turned from that.
  const { to, right, up } = sight(p, foot, at), own = right[2], was = goesBy.get(out), way = Math.abs(own) < Math.sin(SHOWS.past) && was ? was : own < 0 ? -1 : 1, beside = 1 - clamp(Math.abs(own) * 1.4), l = looked(p, foot, at)
  goesBy.set(out, way)
  p.aside = way
  p.hands = [0, 1].map((i) => {
    const d = i * 2 - 1, side = way * d, from = shoulder(d), hand = p.hands[i]!, is = dot(hand, right), high = dot(hand, up), far = SHOWS.far * beside * clamp(-3 * dot(from, to)), long = SHOWS.long + far
    const push = slowly(out, s, `arm out ${i}`, side * Math.max(0, SHOWS.out + far - side * is) * (1 - SHOWS.swings * clamp(side * is)), SHOWS.goes), least = Math.max(mix(APART.under, SHOWS.high + SHOWS.swings * (high + 0.1), beside), lowest(is + push))
    // As high as that, but not before his face: then lower, as far as it has to, for out there it may hang.
    const reaches = (to_: number): V3 => bent(from, add(add(hand, right, push), up, to_ - high), to, long, clamp((Math.abs(push) + Math.abs(to_ - high)) * 5))
    let goal = Math.max(high, least)
    while (l && goal > APART.under && lies(l, d, p.arms, ...reaches(goal)) > 0.01) goal -= 0.06
    return reaches(high + slowly(out, s, `arm up ${i}`, Math.max(goal, lowest(is + push)) - high, SHOWS.goes))
  }) as [V3, V3]
}
/** Out of there, wherever anything else has put it: aside, where it is on its own side of him, and only on its way from one to the other up. */
function led(hand: V3, side: number, { right, up }: { right: V3; up: V3 }): V3 {
  const off = dot(hand, right), high = dot(hand, up)
  if (side * off < 0.2) return add(hand, up, Math.max(0, lowest(off) - high))
  return add(hand, right, side * Math.max(0, mix(APART.free, APART.chest, clamp((high - APART.under) / (APART.over - APART.under))) - side * off))
}
export function apart(p: Pose, foot: Frame, at: V3): void {
  const see = sight(p, foot, at)
  p.hands = p.hands.map((hand, i) => led(hand, (p.aside ?? 0) * (i * 2 - 1), see)) as [V3, V3]
}
/** So far a hand goes in a tick at the most, seen from his chest: as fast as when he rows for his life. Where an arm had two ways past his face it had been here in one picture and there in the next, one measure and a half away. */
const QUICKEST = 0.24
const held = new WeakMap<Sink, { tick: number; map: string; hands: Pose['hands'] }>()
export function calmly(out: Sink, s: State, p: Pose): void {
  const was = held.get(out), gone = was && was.map === s.map ? s.tick - was.tick : -1
  if (was && gone >= 0 && gone <= 10) p.hands = [0, 1].map((i) => {
    const way = sub(p.hands[i]!, was.hands[i]!), far = len(way), most = QUICKEST * gone
    return far > most ? add(was.hands[i]!, way, most / far) : p.hands[i]!
  }) as [V3, V3]
  // (Whoever draws the same tick twice sees the same.)
  held.set(out, { tick: s.tick, map: s.map, hands: p.hands })
}

interface Swing { tick: number; map: string; x: [V3, V3]; v: [V3, V3] }
const swings = new WeakMap<Sink, Swing>()
/** How stiff they follow, and how much of their swing they keep from one tick to the next. */
const PULL = 0.2, KEEP = 0.64
/** Seen from his chest, but along the axes of what he stands on: it takes them along when it drops, and does not turn them when it turns. */
const fromChest = (foot: Frame, body: Frame, hand: V3): V3 => sub(relative(foot, atIn(body, hand)), relative(foot, body.o))
/** His hands come a moment after him and go past where they are going. Seen only: beside the state, like his ears (springs.ts). `foot` is what he stands on, `loose` how free they are. */
export function trails(out: Sink, s: State, foot: Frame, p: Pose, loose: number) {
  const body = bodyOf(foot, p), to = p.hands.map((h) => fromChest(foot, body, h)) as [V3, V3]
  const last = swings.get(out), gone = last ? s.tick - last.tick : 0
  if (!last || last.map !== s.map || gone < 0 || gone > 10 || loose <= 0) return void swings.set(out, { tick: s.tick, map: s.map, x: to, v: [[0, 0, 0], [0, 0, 0]] })
  for (let n = 0; n < gone; n++) for (const i of [0, 1] as const) {
    last.v[i] = mul(add(last.v[i], sub(to[i], last.x[i]), PULL), KEEP)
    last.x[i] = add(last.x[i], last.v[i])
  }
  last.tick = s.tick
  const middle = relative(foot, body.o)
  p.hands = [0, 1].map((i) => relative(body, atIn(foot, add(middle, mix3(to[i]!, last.x[i]!, loose))))) as [V3, V3]
}
/** They go on from where one has seen them, wherever `clears` has put them. */
export function seen(out: Sink, foot: Frame, p: Pose) {
  const last = swings.get(out), body = bodyOf(foot, p)
  if (last) last.x = p.hands.map((h) => fromChest(foot, body, h)) as [V3, V3]
}

/** Where his elbow is: a limb of this length from a to b, that bends this way. */
export function elbow(a: V3, b: V3, length: number, bend: V3): V3 {
  const way = sub(b, a), x = unit(way), hinge = sub(bend, mul(x, dot(x, bend)))
  const h = Math.sqrt(Math.max(0, length * length - dot(way, way))) * 0.46
  return add(mix3(a, b, 0.5), hinge, h / Math.max(len(hinge), 0.05))
}
/** Down, back and out (`lies` has the same numbers). */
export const ELBOW = (d: number): V3 => [-0.75, -1, d * 0.56]

/** The middle of his face, seen from his head, and how much room it wants round it; how thick an arm and a paw are. */
const FACE: V3 = [0.62, -0.1, 0], ROOM = { side: 0.39, front: 0.55, arm: 0.125, paw: 0.19 }
/** How far an arm is in the way, which way out is, and how much of his hand it takes: found by `lies`, in plain numbers, for it is asked a dozen times a picture. */
const way: { most: number; x: number; y: number; z: number; share: number } = { most: 0, x: 0, y: -1, z: 0, share: 1 }
/** What looks at him, seen from his chest: from where, along which way, how far off his face is, and how much room that wants. */
interface Look { eye: V3; along: V3; deep: number; room: number }

function near(l: Look, x: number, y: number, z: number, thick: number, share: number) {
  const { eye, along, deep, room } = l, a = x - eye[0], b = y - eye[1], c = z - eye[2], t = a * along[0] + b * along[1] + c * along[2]
  // Behind his face it hides nothing.
  if (t > deep + 0.12) return
  const u = a - along[0] * t, v = b - along[1] * t, w = c - along[2] * t, off = Math.sqrt(u * u + v * v + w * w), need = room + thick - off
  if (need <= way.most) return
  way.most = need
  way.share = share
  // Right before it: down, for up there is his helmet.
  if (off > 0.05) [way.x, way.y, way.z] = [u / off, v / off, w / off]
  else [way.x, way.y, way.z] = [0, -1, 0]
}
/** `elbow` and all, with his hand here. */
function lies(l: Look, d: number, arm: number, x: number, y: number, z: number): number {
  way.most = 0
  const fx = 0.075, fy = 0.098, fz = 0.31 * d, a = x - fx, b = y - fy, c = z - fz, far = a * a + b * b + c * c, long = Math.sqrt(far) || 1
  const [p, q, r] = [a / long, b / long, c / long], bz = 0.56 * d, t = -0.75 * p - q + bz * r
  const h = [-0.75 - p * t, -1 - q * t, bz - r * t] as const, k = (Math.sqrt(Math.max(0, arm * arm - far)) * 0.46) / Math.max(Math.hypot(...h), 0.05)
  const mx = (fx + x) / 2 + h[0] * k, my = (fy + y) / 2 + h[1] * k, mz = (fz + z) / 2 + h[2] * k
  near(l, (fx + mx) / 2, (fy + my) / 2, (fz + mz) / 2, ROOM.arm, 0.48)
  near(l, mx, my, mz, ROOM.arm, 0.6)
  near(l, mx + (x - mx) * 0.33, my + (y - my) * 0.33, mz + (z - mz) * 0.33, ROOM.arm, 0.73)
  near(l, mx + (x - mx) * 0.66, my + (y - my) * 0.66, mz + (z - mz) * 0.66, ROOM.arm, 0.86)
  near(l, x, y, z, ROOM.paw, 1)
  const e = 0.2 / (Math.hypot(x - mx, y - my, z - mz) || 1)
  near(l, x + (x - mx) * e, y + (y - my) * e, z + (z - mz) * e, ROOM.arm, 1)
  return way.most
}

/** Whoever looks at his face, seen from his chest; null where he has turned away, for there is nothing to hide. */
function looked(p: Pose, foot: Frame, at: V3): Look | null {
  const body = bodyOf(foot, p), head = headOn(foot, p), size = len(body.x), eye = relative(body, at), face = relative(body, atIn(head, FACE))
  const to = sub(face, eye), deep = len(to), along = mul(to, 1 / deep), seen = [head.x, head.z].map((v) => dot(v, sub(atIn(head, FACE), at)) / (len(v) * deep * size)) as [number, number]
  const much = ease((0.86 - seen[0]) / 0.34)
  return much > 0 ? { eye, along, deep, room: mix(ROOM.front, ROOM.side, Math.abs(seen[1])) * mix(0.8, 1, much) } : null
}

/** From his shoulder: at his hip, behind his back, before his belly, and across it. */
const RESTS = [[-0.2, -0.62, 0.52], [-0.78, -0.4, 0.24], [0.5, -0.62, 0.1], [0.46, -0.5, -0.5]] as const
/** On the alp: out beside him on its own side, level and hanging, in the picture. */
const beside = ({ right, up }: { right: V3; up: V3 }, side: number): V3[] => [[0.85, -0.2], [0.8, -0.45], [0.76, -0.7]].map(([out, high]) => add(mul(right, side * out!), up, high!))
/** Whatever he does with them: an arm or a paw that would lie before eyes, nose or mouth goes out past them, from where whoever plays looks; and if there is no way out, to
 * where it rests. `goal`: where they are on their way to, and in nobody's way; then they are only further on. `foot` in his measure. On the alp (`aside`) that is beside him and never before his belly, where it was a paw between his legs. */
export function clears(p: Pose, foot: Frame, at: V3, goal?: Pose['hands']) {
  const l = looked(p, foot, at), see = p.aside && sight(p, foot, at)
  if (!l) return
  for (const i of [0, 1] as const) {
    const d = i * 2 - 1, from = shoulder(d), side = (p.aside ?? 0) * d
    if (lies(l, d, p.arms, ...p.hands[i]) < 0.01) continue
    let hand = p.hands[i]
    if (goal) {
      let k = 1
      while (k <= 8 && lies(l, d, p.arms, ...mix3(hand, goal[i], k / 8)) >= 0.03) k++
      if (k <= 8) {
        p.hands[i] = mix3(hand, goal[i], k / 8)
        continue
      }
    }
    for (let n = 0; n < 10 && lies(l, d, p.arms, ...hand) >= 0.01; n++) {
      hand = add(hand, [way.x, way.y, way.z], (way.most / way.share) * 0.8)
      const reach = sub(hand, from), long = len(reach)
      if (long > 1.45) hand = add(from, reach, 1.45 / long)
      if (see) hand = led(hand, side, see)
    }
    // No way out: as far as it has to towards a place where it rests, whichever takes it out of the way soonest.
    let least = lies(l, d, p.arms, ...hand)
    if (least > 0.03) {
      const stuck = hand
      for (const rest of see ? beside(see, side) : RESTS.map(([x, y, z]) => add(from, [x, y, d * z]))) for (let k = 1; k <= 6; k++) {
        const to = mix3(stuck, rest, k / 6), most = lies(l, d, p.arms, ...to)
        if (most < least - 0.02) [hand, least] = [to, most]
        if (most < 0.03) break
      }
    }
    p.hands[i] = hand
  }
}

/** No longer than so many times its length is an arm, however fast he rises; and how thick a paw, a forearm and an elbow are for what they lie on. */
const STRETCH = 1.4, LIES = [[1, 0.12, 1], [0.5, 0.1, 0.75], [0, 0.1, 0.5]] as const
/** On the alp: no hand of his is in his cheese, and no arm goes through it. Deep in a bend it had come out of the cut again, a hand and half an arm by themselves (a stranger, 2027-01-01). It lies on the rind instead, or against the side of it,
 * whichever is nearer. `cheese`: its middle, z along its axle, and how large it is; null in the air. Over the gap it is round for a hand too. */
export function onRind(p: Pose, foot: Frame, cheese: { at: Frame; radius: number } | null) {
  const body = bodyOf(foot, p), k = len(body.x)
  for (const i of [0, 1] as const) {
    const d = i * 2 - 1, from = shoulder(d)
    let hand = p.hands[i]
    for (let n = 0; cheese && n < 8; n++) {
      const mid = elbow(from, hand, p.arms, ELBOW(d)), { at, radius } = cheese
      let [most, way]: [number, V3] = [0, [0, 0, 0]]
      for (const [u, thick, share] of LIES) {
        const [x, y, z] = relative(at, atIn(body, mix3(mid, hand, u))), far = Math.hypot(x, y) || 1, up = radius + thick * k - far, aside = 0.5 * radius + thick * k - Math.abs(z)
        if (up <= 0 || aside <= 0 || Math.min(up, aside) / share <= most) continue
        most = Math.min(up, aside) / share
        way = unit(up < aside ? add(mul(at.x, x / far), at.y, y / far) : mul(at.z, Math.sign(z)))
      }
      if (most < 0.004) break
      hand = add(hand, [dot(way, body.x) / (k * k), dot(way, body.y) / (k * k), dot(way, body.z) / (k * k)], most * 0.9)
    }
    const reach = sub(hand, from), long = len(reach), longest = STRETCH * p.arms
    p.hands[i] = long > longest ? add(from, reach, longest / long) : hand
  }
}

/** What an arm goes round: his head, the shell of his helmet and his ears, each as a ball of three radii about its own middle. */
const SKULL = { at: [0, -0.045, 0], r: [0.63, 0.53, 0.67] }, SHELL = { at: [0, 0, 0], r: [0.755, 0.61, 0.74] }, BRIM = 0.04, EAR = { thick: 0.09, high: 0.52, wide: 0.49 }
/** How deep a ball of that radius is in there, and which way out is, in the frame of what it is in. */
function pressed(v: V3, r: number, { at, r: [a, b, c] }: { at: readonly number[]; r: readonly number[] }): [number, V3] {
  const [x, y, z] = [v[0] - at[0]!, v[1] - at[1]!, v[2] - at[2]!], [p, q, s] = [a! + r, b! + r, c! + r], k = Math.hypot(x / p, y / q, z / s)
  return k >= 1 ? [0, v] : [(1 - k) * Math.min(p, q, s), unit([x / (p * p) + 1e-4, y / (q * q), z / (s * s)])]
}
/** Past an ear an arm goes in front of it, unless it is well behind it already. */
function alongEar([x, y, z]: V3, r: number): [number, V3] {
  const in_ = clamp((1 - Math.hypot(y / EAR.high, z / EAR.wide)) * 5), far = EAR.thick + r, front = x > -0.1
  return [in_ * Math.max(0, front ? far - x : far * 0.6 + x), [front ? 1 : -1, 0, 0]]
}
/** Where the helmet pushes an ear, as draw/fit.ts does it to each of its corners. */
function pushed(f: Frame, lid: Frame): Frame {
  const [x, y, z] = relative(lid, f.o), off = Math.sqrt(Math.max(0, 0.524 - x * x - (Math.max(0, y) * 1.17) ** 2)) + 0.05 - Math.abs(z), push = 0.5 * (off + Math.sqrt(Math.max(0, off * off + 0.004)))
  return { ...f, o: add(add(f.o, lid.z, Math.sign(z) * push), lid.x, 0.26 * push) }
}
/** Nothing of his arms is in his head, in his helmet or through an ear, whatever he does: the hand goes out until palm, fingers and forearm lie on it from outside. So a hand he puts up at the brim holds the brim. In every
 * pose there is, last of all; `hero/through.check.ts` counts what is left. */
export function outside(p: Pose, foot: Frame, head: Frame, lid: Frame, grown: readonly Frame[]) {
  const body = bodyOf(foot, p), size = len(body.x), worn = len(sub(lid.o, head.o)) < 0.6 * size
  const ears = worn ? grown.map((f) => pushed(f, lid)) : grown
  for (const i of [0, 1] as const) {
    const d = i * 2 - 1, from = shoulder(d)
    if (len(sub(atIn(body, p.hands[i]), head.o)) > 2.2 * size) continue
    let hand = p.hands[i]
    for (let n = 0; n < 14; n++) {
      const mid = elbow(from, hand, p.arms, ELBOW(d)), way = unit(sub(hand, mid))
      let [most, share, out]: [number, number, V3] = [0, 1, [0, 0, 0]]
      const press = (f: Frame, [deep, n]: [number, V3], much: number) => {
        if (deep <= most) return
        const w = add(add(mul(f.x, n[0]), f.y, n[1]), f.z, n[2])
        ;[most, share, out] = [deep, much, unit([dot(w, body.x), dot(w, body.y), dot(w, body.z)])]
      }
      // Where his head lies right over his shoulder the arm comes out from under his chin, and not out of his cheek.
      const [a, b, c] = relative(head, atIn(body, mix3(from, mid, 0.62))), k = Math.hypot(a / (SKULL.r[0]! + 0.08), (b - SKULL.at[1]!) / (SKULL.r[1]! + 0.08), c / (SKULL.r[2]! + 0.08))
      if (k < 1) press(body, [Math.max(0, b - SKULL.at[1]! + SKULL.r[1]!) * Math.min(1, (1 - k) * 5) * clamp((b + 0.36) * 5), [0, -1, 0]], 0.4)
      // The elbow, the forearm, the palm, the fingers.
      for (const [at, r, much] of [[mid, 0.12, 0.5], [mix3(mid, hand, 0.35), 0.12, 0.68], [mix3(mid, hand, 0.7), 0.12, 0.85], [hand, 0.14, 1], [add(hand, way, 0.12), 0.09, 1], [add(hand, way, 0.23), 0.05, 1]] as const) {
        const world = atIn(body, at)
        press(head, pressed(relative(head, world), r, SKULL), much)
        press(ears[i]!, alongEar(relative(ears[i]!, world), r * 0.8), much)
        if (!worn) continue
        const v = relative(lid, world)
        const [deep, way] = v[1] > 0 ? pressed(v, r, SHELL) : [0, v]
        // An arm comes from below: where the helmet has tilted down over his shoulder it goes back under the brim. Only a hand lies on the shell.
        if (deep) press(lid, much < 0.9 && v[1] + r + BRIM < deep * 2 ? [v[1] + r + BRIM, [0, -1, 0]] : [deep, way], much)
        // Its brim is a ring: past it, and outside.
        const a = Math.atan2(v[2] / SHELL.r[2]!, v[0] / SHELL.r[0]!), off = sub(v, [0.738 * Math.cos(a), 0, 0.72 * Math.sin(a)]), near = len(off)
        if (near < r + BRIM) press(lid, [r + BRIM - near, unit(add(off, [Math.cos(a), 0, Math.sin(a)], 0.12))], much)
      }
      if (most < 0.004) break
      hand = add(hand, out, (most / share) * 0.9)
      const reach = sub(hand, from), long = len(reach)
      if (long > 1.5) hand = add(from, reach, 1.5 / long)
    }
    p.hands[i] = hand
  }
}

/** The inside of his open mouth, seen from his head: how far back it goes and how far forward, half as wide as it is, its upper lip, the hinge of his jaw (draw/mien.ts: `HINGE`, `jaw`), and how thick an arm is in there. `goes`: the way out of it, back into his chest, down and to the arm's own side; `most`: so far a shoulder gives. */
const GULLET = { back: 0.4, front: 0.86, wide: 0.2, lip: -0.27, hinge: [0.02, -0.16], rest: 0.17, swings: 0.43, arm: 0.13, goes: [-0.5, -0.75, 0.43], most: 0.2 } as const
/** How far a point of an arm on that side has to go along `goes` until it is not in his mouth, which is open by `gape`, 0 to 1; 0: it is not in there. */
export function swallowed([x, y, z]: V3, d: number, gape: number): number {
  const { back, front, wide, lip, hinge, rest, swings, arm, goes } = GULLET, slope = Math.tan(rest + swings * gape), low = hinge[1] - (x - hinge[0]) * slope
  const [behind, under, aside] = [x - back + arm, y - low + arm, wide + arm - d * z]
  if (behind <= 0 || under <= 0 || aside <= 0 || x > front + arm || y > lip + arm || d * z < -wide - arm) return 0
  // (Down, the floor of his mouth falls away under it as it goes back.)
  return Math.min(behind / -goes[0], under / (-goes[1] - goes[0] * slope), aside / goes[2], (front + arm - x) * 4, (lip + arm - y) * 4)
}
/** No arm is in his mouth, in no pose: where his head lies low between his shoulders and he screams, one of them had come out of it, and its round end lay on his tongue (two art directors, 2027-01-02: the best joke of the day). Shoulder, elbow and hand, as they are drawn: whatever would be in there goes back, down and out to its own side. */
export function spat(body: Frame, head: Frame, d: number, gape: number, [a, mid, b]: readonly [V3, V3, V3]): [V3, V3, V3] {
  const out: [V3, V3, V3] = [a, mid, b]
  if (gape <= 0.02) return out
  const k = len(head.x), size = len(body.x), goes = add(add(mul(head.x, GULLET.goes[0] / k), head.y, GULLET.goes[1] / k), head.z, (GULLET.goes[2] * d) / k), way: V3 = [dot(goes, body.x) / size, dot(goes, body.y) / size, dot(goes, body.z) / size]
  for (let n = 0; n < 6; n++) {
    let [most, at] = [0, 0]
    for (let i = 0; i <= 12; i++) {
      const u = i / 6, deep = swallowed(relative(head, atIn(body, u < 1 ? mix3(out[0], out[1], u) : mix3(out[1], out[2], u - 1))), d, gape)
      if (deep > most) [most, at] = [deep, u]
    }
    if (most < 0.004) break
    const share = [clamp(1 - at), 1 - Math.abs(at - 1), clamp(at - 1)], all = share.reduce((sum, v) => sum + v * v, 0)
    for (const i of [0, 1, 2] as const) out[i] = add(out[i], way, (most * share[i]!) / all)
    const gone = sub(out[0], a), far = len(gone)
    if (far > GULLET.most) out[0] = add(a, gone, GULLET.most / far)
  }
  return out
}
