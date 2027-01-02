import { add, cross, len, mix3, turned, unit } from '../../deadwatch/ending/mesh'
import { clamp, ease, mix, TAU } from '../../roll/math'
import { between, pair, standing, toward, type Pose } from '../../roll/pose'
import { CAP, PEELS, capOff, capOn, falls, headway, outOf } from '../ride/splat'
import { along } from '../ride/turns'
import type { Fall, Frame, Shot, State, V3 } from '../types'
import { chance, FACES, turnsInto } from './faces'
import { bearing } from './frame'
import { letsGo } from './hang'

// What a long way down makes of him (ride/splat.ts): how he falls, how he lies there, and how he gets out of that again; and his helmet, which has a mind of its own.

/** On top of his cheese he is a quarter larger than elsewhere (hero/mouse.ts). In a fall he stays so until he is on his feet, and is so again when he hops on: nobody sees it. */
export function grown(s: State): number {
  const f = s.fall
  if (!f || s.ride.kind !== 'wheel') return s.ride.kind === 'wheel' ? 1.25 : 1
  return 1 + 0.25 * Math.max(1 - ease((s.tick - f.up) / 12), ease((s.tick - f.on + 10) / 10))
}

/** On his back in the air, everything he has reaches for where he came from. `slipped`: for a moment he still holds on to what is not there any more, and looks at you; `d`, as on the alp: on which side of him that was (hero/hang.ts). */
export function dives(p: Pose, s: State, f: Fall, much: number, d = 0) {
  if (much <= 0) return
  const t = (s.tick - f.tick) / 60, a = s.tick * 0.52
  const hand = (i: 0 | 1): V3 => [0.72 + 0.3 * Math.sin(a + i * 2.4), 0.72 + 0.28 * Math.cos(a + i * 2.4), (i * 2 - 1) * (0.72 + 0.16 * Math.sin(a * 0.7 + i))]
  const foot = (i: 0 | 1): V3 => [0.42 + 0.3 * Math.sin(a + i * Math.PI), 0.02 + 0.2 * Math.cos(a + i * Math.PI), (i * 2 - 1) * 0.36]
  toward(p, much, { yaw: 0, hips: 0, turn: 0.1 * Math.sin(a * 0.4), nod: 0.12, cock: 0.1 * Math.sin(a * 0.3), roll: 0, side: 0, up: 0.62, fore: 0, coil: 0, shut: 0, wide: 1, dizzy: 0, mouth: 0.95, ears: 1,
    shell: 0.1 + 0.03 * Math.sin(a * 2), slip: 0.24, hands: [hand(0), hand(1)], feet: [foot(0), foot(1)], toes: [0.6, 0.6], arms: 1, curl: 0.1, lift: 0.9, wag: 1 })
  // Something bears him (isle/meets/): so that was it, and it was not so bad.
  toward(p, f.him.v[1] > -6 && t > 0.8 && !f.slipped ? much : 0, { hands: pair(0.05, 0.25, 1), mouth: 0.3, shut: 0.75, wide: 0, ears: -0.35, wag: 0.1, feet: pair(0.3, 0.02, 0.36) })
  if (d) p.spreads = [0, 0]
  const still = f.slipped ? 1 - ease((t - 0.34) / 0.22) : 0
  toward(p, still * much, { hands: [[0.5, 1.15, -0.62], [0.42, 1.3, 0.5]], feet: pair(0.12, -0.05, 0.27), ...(d && letsGo(d, 0.4 * Math.sin(s.tick * 1.3))), mouth: 0.1, ears: -0.5, turn: 0, nod: 0.22, cock: 0.16, wag: 0.2 })
}

/** How he is pressed, along his own front, height and width. */
export type Press = V3
interface Lies { foot: Frame; press: Press | null; gone?: boolean }

/** He is down, and out of it again, and has nothing to say for himself. */
export function lies(p: Pose, s: State, f: Fall, shot: Shot): Lies | null {
  const landed = down(p, s, f), out = s.tick - outOf(f)
  if (!landed || out < -4) return landed
  // There you are: he turns to you, all of him, and only his eyes leave before he does.
  const eye = bearing(landed.foot, shot), u = ease((out + 4) / 7), said = ease((out - 9) / 7), well = [FACES.sheepish, FACES.unsure, FACES.proud][Math.floor(chance(f.tick) * 3)]!
  toward(p, u, { ...turnsInto(FACES.alarm, well, said), yaw: eye, hips: eye, turn: 0, nod: 0.08, cock: 0.18 * said, roll: 0, up: 0.56, fore: 0, slip: 0, ears: 0.9 - 0.6 * said, dizzy: 0, you: 1, hands: pair(0.2, mix(-0.3, 0.28, between(out, 10, 26, 6)), mix(0.62, 0.98, said)),
    feet: pair(0.06, 0.08, 0.26), toes: [0, 0], wag: 0.1, lift: 0 })
  // On the alp by what became of him: is he round again? Both paws feel. And out of the shape he has left in the ground he comes as out of a cake.
  if (s.map === 'alp' && f.hit?.how === 'flat') toward(p, said, { hands: pair(0.5, -0.1 + 0.07 * Math.sin(out * 0.9), 0.3), nod: -0.2, you: ease((out - 15) / 3), gaze: [1, 0.3, 0] })
  if (s.map === 'alp' && f.hit?.how === 'shape') toward(p, said, { ...FACES.glad, hands: pair(0.1, 0.95, 1.18), arms: 1.15, splay: 1, feet: pair(0.06, 0.08, 0.4) })
  toward(p, ease((s.tick - f.up + 7) / 4), { you: 0, gaze: [5, 0.2, 0] })
  return landed
}

/** Null when it was only a puff. */
function down(p: Pose, s: State, f: Fall): Lies | null {
  const h = f.hit
  if (!h || h.how === 'puff' || s.tick >= f.up + 1) return null
  const t = s.tick - h.tick, left = outOf(f) - s.tick
  const n = h.n, side = unit(cross(n, along(headway(f)))), head = cross(side, n)
  // Lying (0) his front looks up; standing (1) it looks at whoever has watched him come down.
  const stands = (u: number, o: V3): Frame => {
    const [c, k] = [Math.cos((u * Math.PI) / 2), Math.sin((u * Math.PI) / 2)]
    const x = add([n[0] * c, n[1] * c, n[2] * c], head, -k), y = add([head[0] * c, head[1] * c, head[2] * c], n, k)
    return { o, x, y, z: cross(x, y) }
  }
  const soles = add(h.at, head, -0.72)
  if (h.how === 'flat') {
    Object.assign(p, { ...standing(), yaw: 0, hips: 0, turn: 0, up: 0.6, wide: 1, mouth: 0.18, ears: 0.1, shut: 0, slip: 0.2, hands: pair(0.02, 0.2 + 0.05 * Math.sin(t * 0.7) * ease(1 - left / PEELS.flat), 1.08), feet: pair(0.02, 0.04, 0.5), toes: [-1.2, -1.2], lift: 0.2, wag: 0 })
    // First his head comes off the floor, then all of him stands there like a card, and trembles; and then he is round again.
    const u = ease((PEELS.flat - left) / (PEELS.flat - 5)), pops = clamp((5 - left) / 5)
    const lands = Math.exp(-t / 3)
    const thin = mix(0.07, 1 + 0.35 * Math.sin(Math.PI * pops), ease(pops))
    const wave = u > 0 && u < 1 ? 0.08 * Math.sin(t * 1.5) : 0
    return { foot: stands(u + wave * (1 - pops), add(soles, n, 0.03)), press: [thin, 1 + 0.22 * lands + 0.1 * (1 - pops), 1 + 0.3 * lands + 0.16 * (1 - pops)] }
  }
  if (h.how === 'shape') {
    // He lies in it, looks up at where he was, and sits up out of it.
    const u = ease((13 - left) / 12)
    Object.assign(p, { ...standing(), yaw: 0, hips: 0, turn: 0.2 * Math.sin(t * 0.5), up: 0.6, wide: 0.4, mouth: 0.3, dizzy: 1 - u, ears: -0.3, slip: 0.25, hands: pair(0.1, 0.3, 1.02), feet: pair(0.25 + 0.2 * Math.sin(t * 0.9), 0.02, 0.45), toes: [0.5, 0.5], lift: 0.2, wag: 0.1 })
    toward(p, u, { up: 0.5, hands: pair(0.3, -0.1, 0.72), feet: pair(0.7, 0.2, 0.36), toes: [1.2, 1.2], dizzy: 0.4 })
    const k = 1 - 0.55 * Math.exp(-t / 2.6)
    return { foot: stands(u * 0.92, add(add(soles, n, mix(0.2, 0.02, u)), head, 0.5 * u)), press: k < 0.98 ? [k, 1.1, 1.18] : null }
  }
  // Gone. Then two ears, and two eyes that look whether anybody has seen it; and out he hops.
  const peeks = ease((PEELS.hole - left) / 6), out = clamp((9 - left) / 9)
  Object.assign(p, { ...standing(), yaw: 0, hips: 0, turn: 0.45 * Math.sin(ease((PEELS.hole - 6 - left) / 7) * Math.PI), nod: 0.82, up: 0.6, wide: 1, mouth: 0, ears: 0.6, slip: 0.42, hands: pair(0.5, 0.42, 0.7) })
  toward(p, Math.sin(Math.PI * out), { hands: pair(0.2, 1.1, 0.9), feet: pair(-0.3, 0.3, 0.34), mouth: 0.4 })
  // What is under the roof is not to be seen: out of the hole he grows, head first.
  const high = mix(0.5, 1, ease(out)) * ease(peeks * 1.4)
  return { foot: stands(1, add(h.at, n, 0.03 + 0.8 * Math.sin(Math.PI * out))), press: [1, Math.max(0.05, high), 1], gone: peeks <= 0 }
}

/** So high over his head it goes, in so many ticks. */
const UP = { high: 2.1, ticks: 30 }
const rises = (ticks: number): number => UP.high * (1 - (1 - clamp(ticks / UP.ticks)) ** 2)

/** It flies off. After a plain fall straight up, once over, and down on him where he sits, over his eyes (hero/fall.ts); else it comes down beside him on its round side, and rings and rocks
 * until he has fetched it. */
export function cap(s: State, f: Fall): ((lid: Frame) => Frame) | undefined {
  const gone = s.held ? -1 : s.tick - capOff(f), back = ease((s.tick - f.up + 5) / 13)
  if (gone < 0 || back >= 1 || s.tick >= capOn(f)) return undefined
  return falls(f) ? (lid) => above(lid, f, s.tick, back) : (lid) => beside(lid, f, gone, back)
}

function above(lid: Frame, f: Fall, tick: number, back: number): Frame {
  const k = len(lid.x), off = capOff(f), down = clamp((tick - f.still) / (capOn(f) - f.still))
  // Down as things fall, and turned over by then.
  const high = rises(Math.min(tick, f.still) - off) * (1 - down * down) * (1 - back), way = 0.5 * clamp((Math.min(tick, f.still) - off) / UP.ticks), over = TAU * mix(way, 1, down)
  const over_: V3 = [f.him.at[0], f.him.at[1] + 0.75, f.him.at[2]]
  const o = add(mix3(lid.o, over_, ease((tick - off) / 6) * (1 - ease(Math.max(down * 1.3 - 0.3, back)))), [0, 1, 0], high)
  const f1 = turned(o, Math.atan2(lid.z[0], lid.z[2]) + 0.5 * Math.sin(over), over * (1 - back), 0.35 * Math.sin(over) * (1 - back))
  return { o: f1.o, x: scaled(f1.x, k), y: scaled(f1.y, k), z: scaled(f1.z, k) }
}

function beside(lid: Frame, f: Fall, gone: number, back: number): Frame {
  const k = len(lid.x), u = clamp(gone / CAP), a = headway(f) + (f.hit && f.hit.how !== 'puff' ? 0.62 : 2.1)
  const floor = f.hit ? add(f.hit.at, [0, 1, 0], 0.36) : add(f.him.at, [0, 1, 0], -0.22)
  // From high up it is thrown on over his head: never across his face.
  const far = f.hit && f.hit.how !== 'puff' ? 2.1 : 1.3
  const rest: V3 = [floor[0] + Math.cos(a) * far, floor[1], floor[2] - Math.sin(a) * far]
  const off = (1 - (1 - Math.min(1, u * 1.1)) ** 2.4) * (1 - back)
  // Whoever had lost it on the way down already sees it come from up there.
  const late = f.hit && f.hit.how !== 'puff' && f.kind !== 'drop' ? rises(f.hit.tick - f.tick - 4) * (1 - ease(gone / 12)) : 0
  const o = add(mix3(lid.o, rest, off), [0, 1, 0], late + 1.7 * Math.sin(Math.PI * u) * (1 - back) + 0.9 * Math.sin(Math.PI * back))
  const rocks = u < 1 ? 0 : 0.62 * Math.exp(-(gone - CAP) / 16) * Math.sin((gone - CAP) * (0.55 + 0.012 * (gone - CAP)))
  const yaw = Math.atan2(lid.z[0], lid.z[2])
  const f1 = turned(o, yaw + (gone * 0.09) * (1 - back), Math.PI * off + (u < 1 ? TAU * u : 0) + rocks, rocks * 0.7)
  return { o: f1.o, x: scaled(f1.x, k), y: scaled(f1.y, k), z: scaled(f1.z, k) }
}
const scaled = (v: V3, k: number): V3 => [v[0] * k, v[1] * k, v[2] * k]
