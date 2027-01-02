import { add, atIn, dot, len, mix3, mul, sub, unit } from '../../deadwatch/ending/mesh'
import { clamp, ease, mix, wrap } from '../../roll/math'
import { bodyOf } from '../../roll/mouse'
import { toward, type Pose } from '../../roll/pose'
import type { Frame, Sink, State, V3 } from '../types'
import { headOn, relative } from './frame'
import { slowly } from './springs'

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

/** On the alp: so many radians at the least lie between an arm and the line from whoever looks; so much of a turn his shoulders have for it in a tick; and before they go round by the other way the eye has to be so far past that line. */
const SHOWS = { off: 0.95, turns: 0.07, past: 0.2 } as const
const goesBy = new WeakMap<Sink, number>()
/** An arm that points at whoever looks is a paw without an arm, and the one behind him is none at all: from the side one saw a ball with a head (two art directors, 2027-01-01). So both go round together as on one stick, the near one back and the far one ahead or the other way
 * about, until each comes out on its own side of him. `eye`: whoever looks, round from where he goes. What he holds before him or behind him stays there. */
export function shows(out: Sink, s: State, p: Pose, eye: number): void {
  // How far that stick is from the line of sight, either end of it.
  const off = wrap(2 * (eye - p.yaw + Math.PI / 2)) / 2, was = goesBy.get(out) ?? 0, way = Math.abs(off) < SHOWS.past && was ? was : Math.sign(off) || 1
  goesBy.set(out, way)
  const turn = slowly(out, s, 'shows', way * Math.max(0, SHOWS.off - way * off), SHOWS.turns)
  p.hands = [0, 1].map((i) => {
    const from = shoulder(i * 2 - 1), [x, y, z] = sub(p.hands[i]!, from), a = turn * Math.min(1, (Math.abs(z) / (Math.hypot(x, z) || 1)) ** 2), [c, n] = [Math.cos(a), Math.sin(a)]
    return add(from, [x * c - z * n, y, z * c + x * n])
  }) as [V3, V3]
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

/** From his shoulder: at his hip, behind his back, before his belly, and across it. */
const RESTS = [[-0.2, -0.62, 0.52], [-0.78, -0.4, 0.24], [0.5, -0.62, 0.1], [0.46, -0.5, -0.5]] as const
/** Whatever he does with them: an arm or a paw that would lie before eyes, nose or mouth goes out past them, from where whoever plays looks; and if there is no way out, to
 * where it rests. `goal`: where they are on their way to, and in nobody's way; then they are only further on. `foot` in his measure. */
export function clears(p: Pose, foot: Frame, at: V3, goal?: Pose['hands']) {
  const body = bodyOf(foot, p), head = headOn(foot, p), size = len(body.x), eye = relative(body, at), face = relative(body, atIn(head, FACE))
  const to = sub(face, eye), deep = len(to), along = mul(to, 1 / deep), seen = [head.x, head.z].map((v) => dot(v, sub(atIn(head, FACE), at)) / (len(v) * deep * size)) as [number, number]
  // Turned away there is nothing to hide.
  const much = ease((0.86 - seen[0]) / 0.34)
  if (much <= 0) return
  const l: Look = { eye, along, deep, room: mix(ROOM.front, ROOM.side, Math.abs(seen[1])) * mix(0.8, 1, much) }
  for (const i of [0, 1] as const) {
    const d = i * 2 - 1, from = shoulder(d)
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
    }
    // No way out: as far as it has to towards a place where it rests, whichever takes it out of the way soonest.
    let least = lies(l, d, p.arms, ...hand)
    if (least > 0.03) {
      const stuck = hand
      for (const rest of RESTS) for (let k = 1; k <= 6; k++) {
        const to = mix3(stuck, add(from, [rest[0], rest[1], d * rest[2]]), k / 6), most = lies(l, d, p.arms, ...to)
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
function beside([x, y, z]: V3, r: number): [number, V3] {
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
        press(ears[i]!, beside(relative(ears[i]!, world), r * 0.8), much)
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
