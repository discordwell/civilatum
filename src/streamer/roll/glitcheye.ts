import type { V3 } from '../deadwatch/ending/mesh'
import { COURSES, courseOf, floor, gapAt, nextGap } from './course'
import { clamp, ease, mix } from './math'
import { point, spotAt } from './model'
import { below } from './shape'
import { has } from './state'
import type { Look, Shot, State } from './types'

// What the bugs do to the eye: camera.ts asks `wished` where to look, and lens.ts asks `through` what becomes of the finished shot. The cheese that swells over the
// picture lies over it (over.tsx), and the night up there is the island's own.

const since = (s: State, tick: number) => (s.tick - tick) / 60

/** How far the picture is rolled over: a whip of half a second, a little too far and back. */
export function rolled(s: State, calm = false) {
  const { over } = s.odd
  if (!has(s, 'controlsFlip') || !over.tick) return 0
  const u = calm ? 1 : clamp(since(s, over.tick) / 0.6)
  const k = 1 + 2.5 * (u - 1) ** 3 + 1.5 * (u - 1) ** 2
  return Math.PI * (over.on ? k : 1 + k)
}
/** Upside down, your face lies over the opposite corner of what is drawn: the look as the eye has to lay it out. */
export function overhead(s: State, look: Look): Look {
  const { face } = look
  if (!face || !has(s, 'controlsFlip') || !s.odd.over.on) return look
  return { ...look, face: { ...face, x: 1 - face.x - face.w, y: 1 - face.y - face.h } }
}
/** How far the cheese has swollen over the picture, 0 to 1. */
export function inside(s: State, calm = false) {
  const o = s.odd.inside
  if (!has(s, 'cameraInside') || !o.tick) return 0
  const u = calm ? 1 : ease(since(s, o.tick) / 0.5)
  return o.on ? u : 1 - u
}
/** Up there the sky is black. */
const night = (s: State) => s.odd.moon ? ease((s.height - s.odd.from - 2) / 5) : 0

/** Where the eye would like to look, changed: up with him, and closer to a small cheese. */
export function wished<W extends { at: V3; turn: number; size: number }>(s: State, want: W): W {
  if (s.fall) return want
  const c = courseOf(s)
  let { at, size } = want
  // Upside down he jumps towards your face, and what a viewer asks stands over that: there the way goes from him, and he stays.
  const over = (1 - Math.cos(rolled(s))) / 2
  if (over) at = spotAt([want.turn, c.shape.rad(s.x) + s.z * 0.35, mix(floor(c, s.x), s.height, mix(0.54, 1, over))])
  if (s.odd.moon) {
    // All the way up with him, and out with him as he comes over the next turn.
    const k = ease(s.air / 0.8)
    at = spotAt([want.turn, c.shape.rad(s.x) + s.z * mix(0.35, 1, k), mix(floor(c, s.x), s.height, mix(0.54, 1, k))])
    size = mix(size, 17, ease((s.height - s.odd.from) / 8))
  }
  size *= mix(0.8, 1, s.radius)
  // The planks and the thin air lie where the gaps are.
  const plain = COURSES[s.course]
  if (c.gaps !== plain.gaps) {
    const g = nextGap(plain, s.x)
    if (gapAt(plain, s.x) || (g && (g.from - s.x) / Math.max(1.5, s.speed) < 1.5)) size = Math.max(size, 12)
  }
  return { ...want, at, size }
}

/** Come up a turn by a jump to the moon he is a hundred metres on at once: where he was, and how much of it the eye still has. */
export function cameFrom(s: State): [x: number, much: number] {
  if (!s.odd.twist) return [s.x, 0]
  const x = below(courseOf(s).shape, s.x)
  return [x, clamp(s.odd.twist / (x - s.x || 1))]
}

/** The shot as the bugs have it. */
export function through(s: State, shot: Shot, aspect: number, look: Look): Shot {
  if (!s.bugs.length) return shot
  const { vp } = shot
  // A cube comes down with a thud four times a turn, and a giant shakes the ground.
  if (!look.calm && !s.fall) {
    const thud = since(s, s.thud), came = since(s, s.landed)
    let j = 0
    if (has(s, 'cubeWheel') && thud < 0.4) j += 0.024 * Math.exp(-thud * 13) * Math.cos(thud * 38)
    if (has(s, 'mouseGiant')) j += 0.075 * Math.exp(-came * 5) * Math.cos(came * 42) + 0.005 * Math.abs(Math.sin(s.gait)) * clamp(s.speed / 3)
    vp[13] -= j
  }
  const p = point(courseOf(s), s.x, s.height + s.radius, s.z)
  const on = (row: number) => vp[row] * p[0] + vp[4 + row] * p[1] + vp[8 + row] * p[2] + vp[12 + row]
  const hub = [0.5 + on(0) / 2, 0.5 + on(1) / 2, s.angle] as const
  const roll = rolled(s, look.calm)
  if (roll) {
    const [k, n] = [Math.cos(roll), Math.sin(roll)]
    for (let i = 0; i < 16; i += 4) {
      const [u, v] = [vp[i] * aspect, vp[i + 1]]
      vp[i] = (u * k - v * n) / aspect
      vp[i + 1] = u * n + v * k
    }
  }
  return { ...shot, roll, inside: inside(s, look.calm), night: night(s), hub }
}
