import { along, atIn, clamp, hex, mix3, mul, tube, type Sink } from '../../../deadwatch/ending/mesh'
import { tri } from '../../../roll/props/kit'
import { courseOf, slope } from '../../../roll/course'
import { place } from '../../../roll/model'
import type { Tells } from '../../../roll/tells'
import type { State as Climb } from '../../../roll/types'
import { hands } from '../../hands'
import { write } from '../../signs'
import { STUFF, type Frame, type RGB, type V3 } from '../../types'

// Where he has to jump in the climb a space bar lies on the way, as long as he has to hold it down. It goes down under his cheese, turns yellow behind him while Space is held, and where it ends, its lip bent
// up and green, he lets go: then it flies up on its springs. Until 2026-12-31 there was a glow on the road; five jumps before one of five saw it, and nobody knew that he springs when one lets go.

/** Half as wide as it is, how thick, and how high over the road its springs hold it; metres of its end that are bent up, and how far. */
const HALF = 0.98, THICK = 0.24, RISES = 0.2, LIP = 0.95, BENT = 0.34
/** Metres before him at which it is down, for his cheese reaches that far. */
const AHEAD = 0.75
const cream: RGB = [0.93, 0.88, 0.74], side = hex(0xa99c7d), ink = hex(0x302035), down = hex(0xffbd17), go: RGB = [0.1, 0.72, 0.3], steel = hex(0x8fa0b8)

/** Across it from the road on one side to that on the other: how far out, how high in shares of its thickness, and what it is painted. */
const RIM: readonly (readonly [z: number, y: number])[] = [[-1.09, -0.1], [-1.07, 0.34], [-1, 0.42], [-0.99, 0.86], [-0.93, 1], [0.93, 1], [0.99, 0.86], [1, 0.42], [1.07, 0.34], [1.09, -0.1]]

export function spacebar(m: Sink, c: Climb, { bar }: Tells, much: number): void {
  if (!bar || much <= 0) return
  const course = courseOf(c), { from, to, held, sprung } = bar, t = (sprung ?? 0) / 60
  // Down as his cheese comes onto it, and it stays down until he lets go.
  const under = sprung === null ? clamp((c.x + AHEAD - from) / 0.5) : Math.max(0, 1 - t * 14)
  const flies = sprung === null ? 0 : Math.abs(Math.sin(t * 13)) * Math.exp(-t * 4) * 0.95
  const gone = sprung === null ? 1 : clamp((45 - sprung) / 10)
  const base = RISES * (1 - under) + flies, k = much * gone
  const n = 12, long = to - from
  const at = (i: number): { f: Frame; x: number } => {
    // Its ends are cut off square, and rounded a little.
    const x = from + long * (i / n)
    return { f: place(course, x, 0, 0, slope(course, x)), x }
  }
  const lip = (x: number): number => clamp((x - (to - LIP)) / LIP) ** 2 * BENT * (1 - under * clamp(1 - (x - c.x - AHEAD) / 0.8))
  const wide = (i: number): number => HALF * (i === 0 || i === n ? 0.94 : 1) * k
  const point = (i: number, [z, y]: readonly [number, number]): V3 => {
    const { f, x } = at(i)
    return atIn(f, [0, 0.02 + (base + lip(x) + THICK * y) * k, z * wide(i)])
  }
  // Yellow from where he pressed it to where he is: so one sees whether that was early enough.
  const top = (x: number): RGB => (x > to - LIP ? go : held !== null && x > held && x < c.x ? down : cream)
  m.room(n * RIM.length * 6 + 40)
  for (let i = 0; i < n; i++) {
    const [a, b] = [at(i), at(i + 1)], mid = (a.x + b.x) / 2
    for (let j = 0; j < RIM.length - 1; j++) {
      const [p, q] = [RIM[j]!, RIM[j + 1]!], flat = j === 4, dark = j === 0 || j === 8 || j === 1 || j === 7
      const out: V3 = flat ? a.f.y : mul(a.f.z, p[0] < 0 ? -1 : 1)
      m.quad(point(i, q), point(i, p), point(i + 1, p), point(i + 1, q), out, flat ? top(mid) : dark ? ink : j === 3 || j === 5 ? mix3(top(mid), side, 0.35) : mix3(top(mid), side, 0.75), STUFF.screen)
    }
  }
  // Its two ends.
  for (const [i, way] of [[0, -1], [n, 1]] as const) for (let j = 1; j < RIM.length - 2; j++) {
    const { f } = at(i), foot = point(i, [0, -0.1])
    tri(m, foot, point(i, RIM[j]!), point(i, RIM[j + 1]!), mul(f.x, way), i ? mix3(go, side, 0.4) : side, STUFF.screen)
  }
  // The springs under it, where one sees them.
  if (base > 0.05) for (const u of [0.12, 0.88]) for (const z of [-0.6, 0.6]) {
    const { f } = at(Math.round(u * n)), high = base * k
    const coil = Array.from({ length: 19 }, (_, i) => atIn(f, [Math.cos(i * 1.05) * 0.16, 0.02 + (high * i) / 18, z + Math.sin(i * 1.05) * 0.16]))
    tube(m, along(coil, () => 0.032, f.y), { c: steel, segs: 5, stuff: STUFF.metal })
  }
  if (sprung !== null) return
  // What it says, for whoever looks at it from the side; and at its end, up.
  const on = (x: number): Frame => {
    const f = place(course, x, 0, 0, slope(course, x))
    return { o: atIn(f, [0, 0.03 + (base + lip(x) + THICK) * k, 0]), x: f.x, y: mul(f.z, -1), z: f.y }
  }
  const words = on(from + (long - LIP) * 0.5)
  if (hands() === 'keys') write(m, words, 'Space', { high: 0.62 * k, long: 1.75, colour: ink, seed: 2, wobble: 0.1, fat: 0.8, stuff: STUFF.screen })
  // In other hands it is the round button of `Cap` (hands.tsx).
  else for (const [r, c, up] of [[0.52, ink, 0.012], [0.36, cream, 0.02], [0.22, ink, 0.028]] as const) for (let i = 0; i < 16; i++) {
    const q = (a: number): V3 => atIn(words, [Math.cos((a * Math.PI) / 8) * r * k, Math.sin((a * Math.PI) / 8) * r * 1.5 * k, up])
    tri(m, atIn(words, [0, 0, up]), q(i), q(i + 1), words.z, c, STUFF.screen)
  }
  const e = on(to - LIP * 0.52), p = (x: number, y: number): V3 => atIn(e, [x * k, y * k, 0.012])
  tri(m, p(-0.4, -0.52), p(0.4, -0.52), p(0, 0.6), e.z, ink, STUFF.screen)
}
