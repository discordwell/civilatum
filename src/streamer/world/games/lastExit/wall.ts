// The storm as one sees it: a wall of violet cloud from one edge of the map to the other, 90 m high, that rolls over itself, with a
// face in it that one does not notice at first; and the head it stretches out to the tail of the car.
import { atIn, FLOATS, hex, mix3, Sink, stamp, turned, type Frame, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { at, puff } from '../../../roll/props/kit'
import { clamp, ease, mix } from '../../../roll/math'
import { CLOUD, gullet, stormFace, type StormPose } from '../../places/exit/storm'
import { STUFF } from '../../types'
import type { Trip } from './state'

/** Behind the front come so many metres of grey, then so many in which the squares fall, and then the wall: close by, and as it is on the road. */
export const depth = (deep: number) => ({ grey: mix(7, 45, deep), drops: mix(8, 20, deep), wall: mix(27, 79, deep) })
const deep = hex(0x35245c), dark = hex(0x46307a)

const unit = (c: RGB, n = 9): Sink => {
  const s = new Sink()
  puff(s, turned([0, 0, 0], 0), [1, 1, 1], c, n, STUFF.cloud, 6)
  return s
}
const LAYERS = [deep, dark, CLOUD.base, mix3(CLOUD.base, CLOUD.light, 0.5), CLOUD.light].map((c, i) => unit(c, i < 2 ? 12 : 11))
/** From the front that has gone by to the top of the wall: each row of puffs lower and farther out than the one behind it. */
const ROWS = [
  { back: 26, y: 74, r: 24, apart: 30, c: 0, turn: 0.05 }, { back: 17, y: 54, r: 21, apart: 27, c: 1, turn: -0.07 }, { back: 9, y: 34, r: 18, apart: 23, c: 2, turn: 0.09 },
  { back: 3, y: 17, r: 14, apart: 18, c: 3, turn: -0.12 }, { back: -3, y: 4.5, r: 9.5, apart: 12.5, c: 4, turn: 0.16 },
] as const
const HALF = 300

/** `x`: where it stands; `z`: what it looks at. */
export function wall(s: Sink, x: number, z: number, tick: number, pose: StormPose, lift = 0) {
  const t = tick / 60
  for (const [j, row] of ROWS.entries()) {
    const n = Math.ceil((HALF * 2) / row.apart)
    for (let i = 0; i < n; i++) {
      const swell = Math.sin(t * (0.5 + j * 0.13) + i * 1.9 + j * 4)
      const slide = (((t * 14 * row.turn * (j + 1)) % row.apart) + row.apart) % row.apart
      const zz = -HALF + i * row.apart + slide + Math.sin(i * 5.3 + j) * row.apart * 0.2
      const big = row.r * (0.86 + 0.3 * Math.abs(Math.sin(i * 2.7 + j * 1.3))) * (1 + 0.05 * swell)
      // Its two ends come round one like arms.
      const off = Math.abs(zz - z), bow = off < 110 ? (off / 110) ** 2 * 9 : 9 - ((off - 110) / 60) ** 2 * 26
      stamp(s, LAYERS[row.c]!, at(turned([x - row.back - bow, row.y + swell * 1.6 + Math.sin(i * 3.1 + j) * row.r * 0.22, zz], 0), [0, 0, 0], i, t * row.turn), [big, big * 0.92, big])
    }
  }
  // The face is 72 m wide. Its mouth touches the ground.
  const k = 2.6, from = s.n
  const o: V3 = [x - 26, 1 + Math.sin(t * 1.1) * 1.4 + lift, z], f: Frame = { o, x: [k * 0.8, 0, 0], y: [0, k, 0], z: [0, 0, k] }
  stormFace(s, f, pose, tick)
  // Behind its lips it is dark, and goes on for a while.
  if (pose.mouth > 0.3) {
    const g: Frame = { ...f, y: [0, k * (0.25 + pose.mouth * 0.75), 0], z: [0, 0, k * (0.4 + 0.6 * pose.mouth)] }
    gullet(s, g)
    puff(s, { ...at(f, [15.6, 0.7 * pose.mouth, 0]) }, [1.6, 0.8, 2.6 * pose.mouth], hex(0xe0607a), 12, 0, 6)
  }
  asCloud(s, from)
}
/** Nothing of the storm is ever eaten by it. */
function asCloud(s: Sink, from: number) {
  for (let i = from + 9; i < s.n; i += FLOATS) if (s.data[i] !== STUFF.flat && s.data[i] !== STUFF.gloss) s.data[i] = STUFF.cloud
}

const LUMP = unit(CLOUD.light, 11)
/** Its head on a long neck, out of the wall to the tail of the car. `reach` 0: it is in the wall. */
export function head(s: Sink, wallAt: V3, tail: Frame, reach: number, pose: StormPose, tick: number) {
  if (reach < 0.02) return
  const u = ease(reach), k = 0.34
  const to = atIn(tail, [-6.2 - (1 - u) * 20, -0.2, 0])
  const from: V3 = [wallAt[0], 7, wallAt[2]]
  const n = 12
  for (let i = 0; i <= n; i++) {
    const v = i / n, w = Math.sin(v * Math.PI)
    const p: V3 = [mix(from[0], to[0], v * u), mix(from[1], to[1] + 2.4, v) + w * 3 + Math.sin(tick * 0.12 + i) * 0.5, mix(from[2], to[2], v) + Math.sin(tick * 0.08 + i * 0.9) * w * 2.2]
    const r = mix(6.5, 2.9, v) * (1 + 0.08 * Math.sin(tick * 0.2 + i * 2))
    stamp(s, LUMP, turned(p, i), [r, r * 0.9, r])
  }
  const start = s.n
  const g = at(tail, [-6.2 - (1 - u) * 20, -0.1, 0])
  const f = turned([to[0], to[1] - 0.1, to[2]], Math.atan2(-g.x[2], g.x[0]))
  const h = at(f, [-15.6 * k, 0, 0])
  // The back of the head.
  for (const [x, y, z, r] of [[2, 11, 0, 11], [3, 9, 7, 8.5], [3, 9, -7, 8.5], [6, 17, 0, 7.5]] as const) stamp(s, LUMP, at(h, [x * k, y * k, z * k]), [r * k, r * k, r * k])
  stormFace(s, { o: h.o, x: [h.x[0] * k, h.x[1] * k, h.x[2] * k], y: [0, k, 0], z: [h.z[0] * k, h.z[1] * k, h.z[2] * k] }, pose, tick)
  asCloud(s, start)
}

/** Beside what its face stands: it looks at them past the canopy, and else over their shoulders. */
export const faceAt = (r: Trip, me: V3): number => (r.phase === 'wait' ? me[2] + 27 : me[2] * 0.7)

/** What its face does, from what goes on. The wall's, and the head's. */
export function faces(r: Trip, tick: number): { far: StormPose; near: StormPose } {
  const { mood, since, hits } = r.storm, t = (tick - since) / 60
  const chew = 0.5 + 0.5 * Math.sin(tick * 0.16)
  if (r.jump || (r.sneezed && !r.landed)) {
    const sneeze = r.sneezed ? (tick - r.sneezed) / 60 : 9
    const pose: StormPose = sneeze < 0.8 ? { full: 1, open: [0, 0], look: [0, 0], mouth: sneeze < 0.5 ? 0.2 : 1, brow: 1, bubble: 0 } : { full: 0.8, open: [1, 1], look: [0, 0], mouth: 1, brow: -1, bubble: 0 }
    return { far: pose, near: pose }
  }
  const far: StormPose = { full: 0.3 + 0.3 * chew, open: [0.62, 0.62], look: [Math.sin(tick / 90) * 0.3, -0.35], mouth: 0.55 + 0.35 * chew, brow: -0.7, bubble: 0 }
  if (mood === 'bites') {
    // It remembers the handbag: the second time it looks at it first.
    const wary = hits ? clamp(1 - Math.abs(t - 0.5) / 0.5) : 0
    return { far: { ...far, open: [0, 0], mouth: 0.1 }, near: { full: 0.5, open: [1, 1], look: [wary ? -0.9 : 0, wary * 0.6], mouth: 1 - 0.7 * wary, brow: wary ? 1 : -1, bubble: 0 } }
  }
  if (mood === 'hit') return { far: { ...far, open: [0, 0], mouth: 0.15, brow: -1, full: 1 }, near: { full: 0, open: [0, 0], look: [0, 0], mouth: 0.05, brow: -1, bubble: 0 } }
  if (mood === 'pushes') return { far, near: { full: 0.2, open: [0.4, 0.4], look: [0, 0.2], mouth: 0, brow: 0.2, bubble: 0 } }
  if (mood === 'waits') return { far: { full: 0.2, open: [0.9, 0.9], look: [Math.sin(tick / 40) * 0.9, 0.9], mouth: 0.02, brow: 0.9, bubble: 0 }, near: far }
  if (mood === 'sleeps') return { far: { full: 0.5 + 0.5 * Math.sin(tick / 45), open: [0, 0], look: [0, 0], mouth: 0.25, brow: 0, bubble: 1 + Math.sin(tick / 45) }, near: far }
  return { far, near: far }
}
